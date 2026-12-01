// @ts-check
/* The accent tree: who is whose parent, and which answer a speaker counts for.
 * Pure functions over the list in data/accents.js; no page or storage here.
 */

/**
 * @typedef {{ id: string, name: string, kind: string, parent: string|null, summary: string, cues: object[], match?: object }} Accent
 * @typedef {{ byId: Map<string, Accent>, children: Map<string|null, string[]>, order: string[] }} Tree
 */

/** @param {Accent[]} accents @returns {Tree} */
export function indexTree(accents) {
	const byId = new Map();
	const children = new Map([[null, []]]);
	for (const a of accents) {
		if (byId.has(a.id)) throw new Error(`Accent "${a.id}" is listed twice`);
		byId.set(a.id, a);
		children.set(a.id, []);
	}
	for (const a of accents) {
		if (a.parent !== null && !byId.has(a.parent)) throw new Error(`Accent "${a.id}" has an unknown parent "${a.parent}"`);
		children.get(a.parent).push(a.id);
	}
	return { byId, children, order: accents.map((a) => a.id) };
}

/** The accent's parents, nearest first. */
export function ancestors(tree, id) {
	const out = [];
	let cur = tree.byId.get(id);
	while (cur && cur.parent !== null) {
		out.push(cur.parent);
		cur = tree.byId.get(cur.parent);
	}
	return out;
}

/** The accent itself, then its parents, nearest first. */
export function lineage(tree, id) {
	return tree.byId.has(id) ? [id, ...ancestors(tree, id)] : [];
}

/** True when `id` is `ancestorId` or sits somewhere beneath it. */
export function isWithin(tree, id, ancestorId) {
	return lineage(tree, id).includes(ancestorId);
}

/** Every accent beneath `id` (not including it), in list order. */
export function descendants(tree, id) {
	const out = [];
	const walk = (cur) => {
		for (const child of tree.children.get(cur) || []) {
			out.push(child);
			walk(child);
		}
	};
	walk(id);
	return out;
}

/**
 * Which of the offered answers a speaker's accent counts for: the accent itself if offered,
 * otherwise its nearest parent that is. Null when none applies.
 * @param {Tree} tree @param {string} accentId @param {string[]} options
 */
export function optionFor(tree, accentId, options) {
	const offered = new Set(options);
	for (const id of lineage(tree, accentId)) if (offered.has(id)) return id;
	return null;
}

/**
 * Cues to show for an accent: its own first, then its parents', so a variety such as
 * "Gulf Arabic" also shows what all Arabic speakers share. Each cue is tagged with where it comes from.
 */
export function cuesFor(tree, id) {
	return lineage(tree, id).flatMap((aid) => {
		const a = tree.byId.get(aid);
		return a.cues.map((c) => ({ ...c, from: aid, own: aid === id }));
	});
}
