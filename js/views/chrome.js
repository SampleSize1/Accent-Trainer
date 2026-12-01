// @ts-check
/* The frame around the stage: the course on the left, settings and the current set on the right. */
import { h, pct, rich } from '../dom.js';
import { t } from '../text.js';
import { CLIP_LENGTHS } from '../core/clips.js';
import { accentMastery, setMastery, masteryLabel, share } from '../core/stats.js';
import { meter, listOf } from './parts.js';

export function rail({ state, model, store }) {
	const out = [h('button', { class: 'btn close-sheet', type: 'button', 'data-act': 'sheet', 'data-arg': '' }, t('done'))];
	const setButton = (deck) => {
		const mastery = setMastery(store.stats(deck.key), deck.options);
		return h('button', { class: 'set', type: 'button', 'data-act': 'deck', 'data-arg': deck.id, 'aria-pressed': String(state.deckId === deck.id), title: deck.blurb, disabled: !deck.playable },
			h('span', { class: 'top' }, h('span', null, deck.name), h('em', null, deck.playable ? String(deck.options.length) : '–')),
			meter(mastery, { done: mastery >= 0.9 }),
		);
	};
	for (const level of model.levels) {
		const decks = model.decks().filter((d) => d.level === level.level);
		out.push(h('div', { class: 'rail-level', title: level.blurb }, h('span', { class: 'label' }, level.name), h('em', null, t('level_n', { n: level.level }))));
		out.push(...decks.map(setButton));
	}
	out.push(h('div', { class: 'rail-level' }, h('span', { class: 'label' }, t('your_own'))));
	const custom = model.customDeck();
	if (custom.playable) out.push(setButton(custom));
	out.push(h('button', { class: 'btn quiet', type: 'button', 'data-act': 'custom-open', style: 'margin:4px 2px 2px' }, t(custom.playable ? 'change_set' : 'pick_yourself')));
	return out;
}

export function panel({ state, model, store }) {
	const deck = model.deck(state.deckId);
	const stats = store.stats(deck.key);
	const s = store.settings;
	const best = stats.best[s.clip];

	const dropped = deck.dropped.length
		? h('p', { class: 'hint' }, t('dropped', { n: deck.dropped.length, names: listOf(deck.dropped.map((d) => model.name(d.id))), min: model.MIN_VOICES, counts: deck.dropped.map((d) => d.voices).join(', ') }))
		: null;
	// a row's title, with its "i" (what the row does, in the shell's floating box: help() in app.js)
	const head = (title, help, ...more) => h('div', { class: 'sec-h' }, h('h3', null, title), help ? h('button', { class: 'help', type: 'button', 'data-help': help, 'aria-label': t('shell.help_aria') }, 'i') : null, ...more);
	// rows that don't apply in Explore (it plays whole readings, and has no answers) are greyed out, never taken away
	const off = state.mode === 'learn' ? ' is-off' : '';
	const known = deck.options.filter((id) => accentMastery(stats, id) >= 0.9).length;
	const onOff = (key) => h('div', { class: 'seg' }, ['on', 'off'].map((v) =>
		h('button', { type: 'button', 'data-act': 'set', 'data-arg': key + ':' + v, 'aria-pressed': String(!!s[key] === (v === 'on')) }, t('shell.' + v))));

	// (the Done button, the language picker and the Mode row above this, and the foot under it, are in the page's markup)
	return [
		h('section', { class: off.trim() || null },
			head(t('clip_length'), 'clip'),
			h('div', { class: 'seg' }, Object.keys(CLIP_LENGTHS).map((key) =>
				h('button', { type: 'button', 'data-act': 'clip', 'data-arg': key, 'aria-pressed': String(s.clip === key) }, t('clip.' + key)))),
		),
		h('section', { class: 'sw' + off }, head(t('hints_label'), 'hints', onOff('hints'))),
		h('section', null,
			head(t('this_set')),
			h('div', { class: 'accent-rows' }, deck.options.map((id) => {
				const m = accentMastery(stats, id);
				const tally = stats.by[id];
				return h('button', { class: 'accent-row', type: 'button', 'data-act': 'learn-accent', 'data-arg': id, title: t('open_in_learn', { name: model.name(id) }) },
					h('span', { class: 'top' }, h('span', null, model.name(id)), h('span', null, tally ? pct(share(tally.recent)) : masteryLabel(0))),
					meter(m, { done: m >= 0.9 }),
				);
			})),
			dropped,
		),
		h('section', null,
			h('div', { class: 'row' },
				h('button', { class: 'btn', type: 'button', 'data-act': 'clean' }, t('clean_view')),
			),
			h('div', { class: 'best' }, best ? t('best_at', { clips: t('clips.' + s.clip), score: best.score, total: best.total }) : t('no_best')),
			h('div', { class: 'know' }, t('shell.know', { n: known, m: deck.options.length })),
		),
	];
}
