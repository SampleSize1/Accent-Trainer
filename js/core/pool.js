// @ts-check
/* Which voices can be used for which answer, and which of them are held back for tests.
 *
 * Practice and Test never share voices: a test asks whether you can recognise an accent in someone
 * you have not heard before, which is the skill that matters. One voice in four is held back.
 */
import { hashString } from './rng.js';
import { optionFor } from './tree.js';

/** An accent needs at least this many voices before it is offered as an answer. With fewer, a
 *  learner ends up recognising the people instead of the accent. */
export const MIN_VOICES = 6;
/** One voice in this many is kept for tests. */
export const TEST_SHARE = 4;
/** Every answer has at least this many test voices (moved over from practice if need be). */
export const MIN_TEST_VOICES = 2;

/**
 * @typedef {{ id: string, accent: string, sex: string, age: number|null, onset: number|null, birthplace: string, l1: string }} Speaker
 * @typedef {{ train: Speaker[], test: Speaker[] }} Pool
 */

/** Rows of data/speakers.js -> speaker objects. */
export function toSpeakers(rows) {
	return rows.map(([id, accent, sex, age, onset, birthplace, l1]) => ({ id, accent, sex, age, onset, birthplace, l1 }));
}

/** True for the voices held back for tests. Depends only on the speaker, so it is the same in every set. */
export function isTestVoice(speakerId) {
	return hashString(speakerId) % TEST_SHARE === 0;
}

/**
 * Sort the usable voices under each offered answer.
 * @param {import('./tree.js').Tree} tree
 * @param {Speaker[]} speakers
 * @param {string[]} options  accent ids offered as answers
 * @param {{ skip?: (id: string) => boolean }} [opts]  skip: voices to leave out (flagged, or with no audio file)
 * @returns {Map<string, Pool>}
 */
export function buildPools(tree, speakers, options, opts = {}) {
	const pools = new Map(options.map((id) => [id, { train: [], test: [] }]));
	for (const sp of speakers) {
		if (opts.skip && opts.skip(sp.id)) continue;
		const option = optionFor(tree, sp.accent, options);
		if (!option) continue;
		pools.get(option)[isTestVoice(sp.id) ? 'test' : 'train'].push(sp);
	}
	for (const pool of pools.values()) {
		const byHash = (a, b) => hashString(a.id) - hashString(b.id) || a.id.localeCompare(b.id);
		pool.train.sort(byHash);
		pool.test.sort(byHash);
		// A small accent can end up with too few test voices by chance: move some across.
		while (pool.test.length < MIN_TEST_VOICES && pool.train.length > MIN_VOICES - MIN_TEST_VOICES) {
			pool.test.push(pool.train.shift());
		}
	}
	return pools;
}

export function poolSize(pool) {
	return pool ? pool.train.length + pool.test.length : 0;
}

/**
 * The answers of a set that have enough voices, and the ones that do not.
 * @returns {{ options: string[], dropped: { id: string, voices: number }[], pools: Map<string, Pool> }}
 */
export function usableOptions(tree, speakers, accentIds, opts = {}) {
	const known = accentIds.filter((id) => tree.byId.has(id));
	const all = buildPools(tree, speakers, known, opts);
	const options = known.filter((id) => poolSize(all.get(id)) >= MIN_VOICES);
	const dropped = known.filter((id) => !options.includes(id)).map((id) => ({ id, voices: poolSize(all.get(id)) }));
	// Rebuild with only the kept answers, so a voice of a dropped variety can still count for a kept parent.
	const pools = options.length === known.length ? all : buildPools(tree, speakers, options, opts);
	return { options, dropped, pools };
}

/** How many voices an accent has, counting its varieties. */
export function countVoices(tree, speakers, accentId, opts = {}) {
	return poolSize(buildPools(tree, speakers, [accentId], opts).get(accentId));
}
