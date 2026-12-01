// @ts-check
/* Random numbers that can be seeded, so a quiz can be replayed exactly in tests. */

/** A small, fast generator (mulberry32). Returns a function giving numbers in [0, 1). */
export function seeded(seed) {
	let a = seed >>> 0;
	return function next() {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** A stable 32-bit number for a string (FNV-1a). The same id always gives the same number. */
export function hashString(text) {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

export function pick(rng, list) {
	return list[Math.floor(rng() * list.length)];
}

/** A shuffled copy (Fisher-Yates). */
export function shuffle(rng, list) {
	const out = list.slice();
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Pick one item, each with the chance its weight gives it. Items with weight 0 are never picked. */
export function weightedPick(rng, items, weights) {
	const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
	if (total <= 0) return pick(rng, items);
	let r = rng() * total;
	for (let i = 0; i < items.length; i++) {
		r -= Math.max(0, weights[i]);
		if (r < 0) return items[i];
	}
	return items[items.length - 1];
}
