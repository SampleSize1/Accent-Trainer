// @ts-check
/* What the tool remembers between visits. Everything stays in this browser (see progress.js). */
import { emptyStats } from './core/stats.js';

export const DEFAULT_SETTINGS = {
	clip: 'medium', // 'short' | 'medium' | 'full'
	hints: false, // show each accent's one-line description on the answer buttons
	autoplay: true, // play each recording as soon as its question appears
};

/**
 * @param {{ get: (key: string, fallback: any) => any, set: (key: string, value: any) => void }} saved
 *   a drawer from SiteProgress.tool('accent-trainer')
 */
export function createStore(saved) {
	const settings = { ...DEFAULT_SETTINGS, ...saved.get('settings', {}) };
	const sets = saved.get('sets', {});
	const heard = saved.get('heard', {});
	const flags = saved.get('flags', {});
	let custom = saved.get('custom', []);
	let last = saved.get('last', {});

	return {
		settings,
		setSetting(key, value) { settings[key] = value; saved.set('settings', settings); },

		/** Progress on one set of accents. */
		stats(setKey) { return sets[setKey] || emptyStats(); },
		setStats(setKey, stats) { sets[setKey] = stats; saved.set('sets', sets); },
		allStats() { return sets; },

		/** How often each voice has been played, so practice can favour the ones heard least. */
		heard(speakerId) { return heard[speakerId] || 0; },
		markHeard(speakerId) { heard[speakerId] = (heard[speakerId] || 0) + 1; saved.set('heard', heard); },
		heardCount() { return Object.keys(heard).length; },

		/** Recordings the learner marked as unclear, mislabelled or bad. They are left out from then on. */
		flags,
		flag(speakerId, reason) { flags[speakerId] = reason; saved.set('flags', flags); },
		unflag(speakerId) { delete flags[speakerId]; saved.set('flags', flags); },

		/** The learner's own set of accents. */
		get custom() { return custom; },
		setCustom(ids) { custom = ids; saved.set('custom', custom); },

		/** Where the learner left off. */
		get last() { return last; },
		setLast(value) { last = value; saved.set('last', last); },

		reset() {
			for (const key of Object.keys(sets)) delete sets[key];
			for (const key of Object.keys(heard)) delete heard[key];
			saved.set('sets', sets);
			saved.set('heard', heard);
		},
	};
}
