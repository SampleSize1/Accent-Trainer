// @ts-check
/* Chooses the next practice question.
 *
 * Three ideas from the research on training the ear for speech sounds:
 *   many voices   never the same speaker twice in a row, and the least-heard voices first, so the
 *                 learner picks up the accent and not one person's way of talking
 *   weak spots    accents missed recently come up more often
 *   second chance a missed recording returns a few questions later
 */
import { pick, weightedPick } from './rng.js';
import { missRate } from './stats.js';
import { BACK_SOON } from '../../shell/spacing.js';

const AVOID_RECENT_VOICES = 12; // a voice is not reused within this many questions, when the pool allows
const REPEAT_AFTER = [BACK_SOON, BACK_SOON + 2]; // a missed recording comes back this many questions later (min, max; from the gaps every tool keeps, shell/spacing.js)

/**
 * @param {{
 *   options: string[],
 *   pools: Map<string, import('./pool.js').Pool>,
 *   getStats: () => import('./stats.js').SetStats,
 *   heard: (speakerId: string) => number,
 *   rng: () => number,
 * }} deps  heard: how often a voice has been played before (across sessions)
 */
export function createScheduler({ options, pools, getStats, heard, rng }) {
	let turn = 0;
	const lastOptions = [];
	const recentVoices = [];
	/** @type {{ option: string, speaker: import('./pool.js').Speaker, due: number }[]} */
	const repeats = [];
	const sessionHeard = new Map();
	const timesHeard = (id) => heard(id) + (sessionHeard.get(id) || 0);

	function chooseOption() {
		const stats = getStats();
		const twiceRunning = lastOptions.length >= 2 && lastOptions[lastOptions.length - 1] === lastOptions[lastOptions.length - 2];
		const weights = options.map((id) => {
			if (options.length > 1 && twiceRunning && id === lastOptions[lastOptions.length - 1]) return 0;
			return 0.5 + 3 * missRate(stats, id);
		});
		return weightedPick(rng, options, weights);
	}

	function chooseVoice(option, avoid = []) {
		const voices = pools.get(option).train;
		const blocked = new Set([...recentVoices, ...avoid]);
		let fresh = voices.filter((v) => !blocked.has(v.id));
		if (!fresh.length) fresh = voices.filter((v) => !avoid.includes(v.id));
		if (!fresh.length) fresh = voices;
		const least = Math.min(...fresh.map((v) => timesHeard(v.id)));
		return pick(rng, fresh.filter((v) => timesHeard(v.id) === least));
	}

	return {
		/** @returns {{ option: string, speaker: import('./pool.js').Speaker, again: boolean }} */
		next() {
			turn++;
			const dueAt = repeats.findIndex((r) => r.due <= turn);
			let q;
			if (dueAt >= 0) {
				const [r] = repeats.splice(dueAt, 1);
				q = { option: r.option, speaker: r.speaker, again: true };
			} else {
				const option = chooseOption();
				q = { option, speaker: chooseVoice(option), again: false };
			}
			lastOptions.push(q.option);
			if (lastOptions.length > 2) lastOptions.shift();
			recentVoices.push(q.speaker.id);
			if (recentVoices.length > AVOID_RECENT_VOICES) recentVoices.shift();
			sessionHeard.set(q.speaker.id, (sessionHeard.get(q.speaker.id) || 0) + 1);
			return q;
		},

		/** Tell the scheduler how the last question went. A first-time miss is queued to come back. */
		report(question, correct) {
			if (correct || question.again) return;
			const [min, max] = REPEAT_AFTER;
			repeats.push({ option: question.option, speaker: question.speaker, due: turn + min + Math.floor(rng() * (max - min + 1)) });
		},

		/** Another voice of the same accent, for when a recording fails to load. */
		replacement(question, failed = []) {
			return { option: question.option, speaker: chooseVoice(question.option, failed), again: false };
		},

		/** A voice of the given accent that is not the one just played (to compare a wrong guess against). */
		example(option, notId) {
			return chooseVoice(option, notId ? [notId] : []);
		},

		get pending() { return repeats.length; },
	};
}
