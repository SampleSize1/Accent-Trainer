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

	const lengthHint = t(model.audio.segments ? 'length_hint_phrase' : 'length_hint_start');

	const toggle = (key, label, hint) => h('label', { class: 'switch', title: hint },
		h('span', null, label),
		h('input', { type: 'checkbox', 'data-act': 'toggle', 'data-arg': key, checked: s[key] }),
	);

	const dropped = deck.dropped.length
		? h('p', { class: 'hint' }, t('dropped', { n: deck.dropped.length, names: listOf(deck.dropped.map((d) => model.name(d.id))), min: model.MIN_VOICES, counts: deck.dropped.map((d) => d.voices).join(', ') }))
		: null;

	// (the Done button and the language picker above this are in the page's markup)
	return [
		h('section', null,
			h('h3', { class: 'label' }, t('clip_length')),
			h('div', { class: 'seg' }, Object.keys(CLIP_LENGTHS).map((key) =>
				h('button', { type: 'button', 'data-act': 'clip', 'data-arg': key, 'aria-pressed': String(s.clip === key) }, t('clip.' + key)))),
			h('p', { class: 'hint' }, lengthHint),
		),
		h('section', null,
			toggle('hints', t('hints_label'), t('hints_title')),
			toggle('autoplay', t('autoplay_label'), t('autoplay_title')),
		),
		h('section', null,
			h('h3', { class: 'label' }, t('this_set')),
			h('div', { class: 'accent-rows' }, deck.options.map((id) => {
				const m = accentMastery(stats, id);
				const tally = stats.by[id];
				return h('button', { class: 'accent-row', type: 'button', 'data-act': 'learn-accent', 'data-arg': id, title: t('open_in_learn', { name: model.name(id) }) },
					h('span', { class: 'top' }, h('span', null, model.name(id)), h('span', null, tally ? pct(share(tally.recent)) : masteryLabel(0))),
					meter(m, { done: m >= 0.9 }),
				);
			})),
			dropped,
			h('p', { class: 'hint mono' }, best ? t('best_at', { clips: t('clips.' + s.clip), score: best.score, total: best.total }) : t('no_best')),
		),
		h('section', null,
			h('div', { class: 'row' },
				h('button', { class: 'btn', type: 'button', 'data-act': 'clean' }, t('clean_view')),
			),
			rich('p', { class: 'hint' }, t('keys_hint')),
		),
		rich('p', { class: 'credit' }, t('credit', {
			archive: '<a href="https://accent.gmu.edu/" target="_blank" rel="noopener">Speech Accent Archive</a>',
			licence: '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>',
		})),
	];
}
