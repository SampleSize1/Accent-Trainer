// @ts-check
/* Pieces several views share: the play button, the paragraph, the list of cues, meters. */
import { h, svg } from '../dom.js';
import { PASSAGE, wordKey } from '../../data/passage.js';
import { CUE_KINDS } from '../../data/accents.js';
import { t, language } from '../text.js';

const icon = (cls, d) => svg('svg', { class: cls, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d }));

const ringIcons = () => [
	icon('i-play', 'M8 5.5v13l11-6.5z'),
	icon('i-pause', 'M7 5h4v14H7zM13 5h4v14h-4z'),
	icon('i-load', 'M12 3a9 9 0 1 0 9 9h-2.2A6.8 6.8 0 1 1 12 5.2z'),
	icon('i-warn', 'M12 3 2 20h20zm-1 6h2v6h-2zm0 8h2v2h-2z'),
];

/**
 * A round play button whose ring fills as the clip plays. `key` names the clip; the app keeps
 * everything marked with the playing clip's key in step with the player.
 */
export function playButton(key, { label = t('play_recording') } = {}) {
	return h('button', { class: 'play', type: 'button', 'data-act': 'play', 'data-arg': key, 'data-play': key, 'data-status': 'idle', 'aria-label': label, title: label }, ringIcons());
}

/** A small labelled play button: [▶ Hear it again] */
export function playPill(key, text) {
	return h('button', { class: 'apill', type: 'button', 'data-act': 'play', 'data-arg': key },
		h('span', { class: 'play small', 'data-play': key, 'data-status': 'idle', 'aria-hidden': 'true' }, ringIcons()),
		text,
	);
}

/**
 * The paragraph every speaker reads, with some words lit.
 * @param {Iterable<string>} words  the words to light up (lower case)
 */
export function passage(words, { plain = false } = {}) {
	const lit = new Set(words);
	return h('div', { class: plain ? 'passage plain' : 'passage', 'aria-label': t('passage_aria') },
		PASSAGE.map((line) => h('div', null, line.split(' ').flatMap((token, i) => [
			i ? ' ' : null,
			h('span', { class: lit.has(wordKey(token)) ? 'w hit' : 'w' }, token),
		]))),
	);
}

export const cueId = (c) => `${c.from}/${c.t}`;

/**
 * What to listen for. Choosing a cue lights its words in the paragraph.
 * @param {object[]} cues  from cuesFor(): each has from (accent id) and own (true for the accent's own cues)
 * @param {{ active: string|null, nameOf: (id: string) => string }} opts
 */
export function cueList(cues, { active, nameOf }) {
	const items = [];
	let lastFrom = null;
	for (const c of cues) {
		if (!c.own && c.from !== lastFrom) items.push(h('li', { class: 'label cues-from' }, t('shared_by', { name: nameOf(c.from) })));
		lastFrom = c.from;
		items.push(h('li', null, cueButton(c, active)));
	}
	return h('ul', { class: 'cues' }, items);
}

export function cueButton(c, active) {
	return h('button', { class: c.own ? 'cue' : 'cue shared', type: 'button', 'data-act': 'cue', 'data-arg': cueId(c), 'aria-pressed': String(active === cueId(c)) },
		h('span', { class: 'kind' }, CUE_KINDS[c.k]),
		h('b', null, c.t),
		h('span', { class: 'd' }, c.d),
	);
}

/** A thin bar, 0 to 1. */
export function meter(value, { done = false } = {}) {
	return h('div', { class: done ? 'meter done' : 'meter', role: 'img', 'aria-label': `${Math.round(value * 100)}%` }, h('i', { style: `width:${Math.round(value * 100)}%` }));
}

export function facts(pairs) {
	return h('div', { class: 'facts' }, pairs.filter(Boolean).map(([value, label]) => h('div', null, h('b', null, value), h('small', null, label))));
}

/** 'A', 'A and B', 'A, B and C': a list in a sentence, the language's way */
export function listOf(names) {
	return language().join(names);
}
