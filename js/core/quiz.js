// @ts-check
/* Tests: a fixed list of questions on voices never used in practice, and the scoring of it. */
import { shuffle } from './rng.js';

export const TEST_TARGET = 20; // questions aimed for in a test
const PER_ANSWER_MIN = 4;
const PER_ANSWER_MAX = 10;

/** How many questions each answer gets, so every accent is asked equally often. */
export function questionsPerAnswer(optionCount) {
	return Math.min(PER_ANSWER_MAX, Math.max(PER_ANSWER_MIN, Math.ceil(TEST_TARGET / Math.max(1, optionCount))));
}

/**
 * Build a test.
 * @param {{ options: string[], pools: Map<string, import('./pool.js').Pool>, rng: () => number, heard: (id: string) => number }} deps
 * @returns {{ questions: { option: string, speaker: import('./pool.js').Speaker }[], borrowed: number }}
 *   borrowed: questions that had to use a practice voice because an accent has few test voices
 */
export function buildTest({ options, pools, rng, heard }) {
	// Every accent is asked the same number of times: as many as the accent with the fewest test
	// voices allows, but never fewer than PER_ANSWER_MIN.
	const fewest = Math.min(...options.map((id) => pools.get(id).test.length));
	const perAnswer = Math.max(PER_ANSWER_MIN, Math.min(questionsPerAnswer(options.length), fewest));
	const questions = [];
	let borrowed = 0;
	for (const option of options) {
		const pool = pools.get(option);
		const held = shuffle(rng, pool.test).slice(0, perAnswer);
		// Short of test voices: fill up with the practice voices heard least.
		const extra = shuffle(rng, pool.train)
			.sort((a, b) => heard(a.id) - heard(b.id))
			.slice(0, perAnswer - held.length);
		borrowed += extra.length;
		for (const speaker of [...held, ...extra]) questions.push({ option, speaker });
	}
	return { questions: spread(shuffle(rng, questions)), borrowed };
}

/** Reorder so the same answer does not come three times running, where that can be avoided. */
function spread(questions) {
	const out = questions.slice();
	for (let i = 2; i < out.length; i++) {
		if (out[i].option === out[i - 1].option && out[i].option === out[i - 2].option) {
			const j = out.findIndex((q, k) => k > i && q.option !== out[i].option);
			if (j > 0) [out[i], out[j]] = [out[j], out[i]];
		}
	}
	return out;
}

/**
 * Score a finished (or abandoned) test.
 * @param {{ option: string }[]} questions
 * @param {(string|null)[]} answers  the accent chosen for each question; null = not answered
 * @returns {{ total: number, score: number, byOption: Record<string, { n: number, ok: number }>,
 *            misses: { index: number, truth: string, guess: string|null }[] }}
 */
export function scoreTest(questions, answers) {
	/** @type {Record<string, { n: number, ok: number }>} */
	const byOption = {};
	const misses = [];
	let score = 0;
	questions.forEach((q, index) => {
		const tally = (byOption[q.option] = byOption[q.option] || { n: 0, ok: 0 });
		tally.n++;
		const guess = answers[index] ?? null;
		if (guess === q.option) { tally.ok++; score++; }
		else misses.push({ index, truth: q.option, guess });
	});
	return { total: questions.length, score, byOption, misses };
}
