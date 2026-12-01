// @ts-check
/* Telling two accents apart: the written tip for the pair, and their cues lined up by kind. */
import { cuesFor, lineage } from './tree.js';

/**
 * The tip for a pair of accents. If the pair itself has none, the nearest parents are tried, so
 * "Gulf Arabic vs Persian" falls back to "Arabic vs Persian".
 * @param {{ a: string, b: string, tip: string, w: string[] }[]} contrasts
 * @returns {{ a: string, b: string, tip: string, w: string[] }|null}
 */
export function findContrast(contrasts, tree, first, second) {
	if (first === second) return null;
	const up1 = lineage(tree, first);
	const up2 = lineage(tree, second);
	let best = null;
	for (let i = 0; i < up1.length; i++) {
		for (let j = 0; j < up2.length; j++) {
			if (up1[i] === up2[j]) continue;
			const hit = contrasts.find((c) => (c.a === up1[i] && c.b === up2[j]) || (c.a === up2[j] && c.b === up1[i]));
			if (hit && (!best || i + j < best.distance)) best = { hit, distance: i + j };
		}
	}
	return best ? best.hit : null;
}

/**
 * The two accents' cues side by side, one row per kind of cue. Rows where both have something to
 * say come first, since those are the direct comparisons.
 * @returns {{ kind: string, first: object[], second: object[] }[]}
 */
export function alignCues(tree, first, second, kindOrder) {
	const group = (id) => {
		const map = new Map();
		for (const c of cuesFor(tree, id)) {
			if (!map.has(c.k)) map.set(c.k, []);
			map.get(c.k).push(c);
		}
		return map;
	};
	const one = group(first);
	const two = group(second);
	const kinds = kindOrder.filter((k) => one.has(k) || two.has(k));
	const rows = kinds.map((kind) => ({ kind, first: one.get(kind) || [], second: two.get(kind) || [] }));
	const both = (r) => (r.first.length && r.second.length ? 0 : 1);
	return rows.sort((x, y) => both(x) - both(y));
}
