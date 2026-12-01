// @ts-check
/* What the learner has got right and wrong, per set of accents.
 *
 * Plain data in, plain data out: every function returns a new object and leaves its input alone,
 * so the page can save the result as it is.
 */
import { t } from '../text.js';

const RECENT_SET = 40; // answers remembered for a set's recent accuracy
const RECENT_ACCENT = 12; // answers remembered per accent
/** Answers on an accent before its recent accuracy counts in full toward mastery. */
export const SETTLED_AFTER = 8;

/**
 * @typedef {{ n: number, ok: number, recent: number[] }} Tally
 * @typedef {{ score: number, total: number, ms: number, date: string }} Best
 * @typedef {{ n: number, ok: number, recent: number[], by: Record<string, Tally>,
 *            conf: Record<string, Record<string, number>>, best: Record<string, Best> }} SetStats
 */

/** @returns {SetStats} */
export function emptyStats() {
	return { n: 0, ok: 0, recent: [], by: {}, conf: {}, best: {} };
}

/**
 * Record one practice answer.
 * @param {SetStats} stats
 * @param {{ truth: string, guess: string }} answer  the accent it was, and the one chosen
 * @returns {SetStats}
 */
export function recordAnswer(stats, { truth, guess }) {
	const hit = truth === guess ? 1 : 0;
	const before = stats.by[truth] || { n: 0, ok: 0, recent: [] };
	const next = {
		...stats,
		n: stats.n + 1,
		ok: stats.ok + hit,
		recent: [...stats.recent, hit].slice(-RECENT_SET),
		by: { ...stats.by, [truth]: { n: before.n + 1, ok: before.ok + hit, recent: [...before.recent, hit].slice(-RECENT_ACCENT) } },
	};
	if (!hit) {
		const row = stats.conf[truth] || {};
		next.conf = { ...stats.conf, [truth]: { ...row, [guess]: (row[guess] || 0) + 1 } };
	}
	return next;
}

/** Share of 1s in a list of 0s and 1s, or null for an empty list. */
export function share(list) {
	return list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
}

/**
 * How likely the learner is to miss this accent next time, from their recent answers on it.
 * Smoothed so one answer does not swing it: an accent never heard counts as a coin flip.
 */
export function missRate(stats, accentId) {
	const recent = (stats.by[accentId] || { recent: [] }).recent;
	const wrong = recent.length - recent.reduce((a, b) => a + b, 0);
	return (wrong + 1) / (recent.length + 2);
}

/**
 * How well an accent is known, 0 to 1: recent accuracy on it, scaled down until enough answers
 * are in. Used for the bars beside each accent.
 */
export function accentMastery(stats, accentId) {
	const tally = stats.by[accentId];
	if (!tally || !tally.recent.length) return 0;
	return share(tally.recent) * Math.min(1, tally.recent.length / SETTLED_AFTER);
}

/** How well a whole set is known, 0 to 1: the average over its accents, so one strong accent cannot hide a weak one. */
export function setMastery(stats, options) {
	if (!options.length) return 0;
	return options.reduce((sum, id) => sum + accentMastery(stats, id), 0) / options.length;
}

/** A word for a mastery value. */
export function masteryLabel(value) {
	return t('mastery.' + (value >= 0.9 ? 'mastered' : value >= 0.7 ? 'strong' : value >= 0.4 ? 'learning' : value > 0 ? 'started' : 'new'));
}

/**
 * The mix-ups made most often, worst first.
 * @returns {{ truth: string, guess: string, n: number, rate: number }[]}  rate: share of that accent's answers that went to this wrong guess
 */
export function topConfusions(stats, limit = 5) {
	const out = [];
	for (const [truth, row] of Object.entries(stats.conf)) {
		const heard = (stats.by[truth] || { n: 0 }).n || 1;
		for (const [guess, n] of Object.entries(row)) out.push({ truth, guess, n, rate: n / heard });
	}
	return out.sort((a, b) => b.n - a.n || b.rate - a.rate).slice(0, limit);
}

/**
 * Keep a test result if it beats the saved one for that clip length (more right; then faster).
 * @param {SetStats} stats @param {string} key  e.g. the clip length @param {Best} result
 * @returns {{ stats: SetStats, isBest: boolean }}
 */
export function recordTest(stats, key, result) {
	const old = stats.best[key];
	const oldShare = old ? old.score / old.total : -1;
	const newShare = result.total ? result.score / result.total : 0;
	const isBest = !old || newShare > oldShare || (newShare === oldShare && result.ms < old.ms);
	return { stats: isBest ? { ...stats, best: { ...stats.best, [key]: result } } : stats, isBest };
}

/** Add up the mix-ups of several sets (for the overview of everything practised). */
export function mergeStats(list) {
	const out = emptyStats();
	for (const s of list) {
		out.n += s.n;
		out.ok += s.ok;
		for (const [id, t] of Object.entries(s.by)) {
			const cur = out.by[id] || { n: 0, ok: 0, recent: [] };
			out.by[id] = { n: cur.n + t.n, ok: cur.ok + t.ok, recent: cur.recent };
		}
		for (const [truth, row] of Object.entries(s.conf)) {
			out.conf[truth] = out.conf[truth] || {};
			for (const [guess, n] of Object.entries(row)) out.conf[truth][guess] = (out.conf[truth][guess] || 0) + n;
		}
	}
	return out;
}
