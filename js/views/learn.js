// @ts-check
/* Learn: one accent at a time (what it sounds like, and many voices of it), or two side by side. */
import { h, rich } from '../dom.js';
import { t, language } from '../text.js';
import { cuesFor, descendants } from '../core/tree.js';
import { alignCues, findContrast } from '../core/compare.js';
import { CUE_KINDS } from '../../data/accents.js';
import { describeSpeaker } from '../model.js';
import { playButton, playPill, passage, cueList, cueButton, cueId } from './parts.js';

/** Every accent as an <option>, indented under its family, then the listen-only languages. */
function accentOptions(model, selected, { none = null } = {}) {
	const depth = (id) => model.path(id).split(' › ').filter(Boolean).length;
	const out = [];
	if (none) out.push(h('option', { value: '', selected: !selected }, none));
	out.push(h('optgroup', { label: t('accents_group') }, model.tree.order.map((id) => {
		const voices = model.voiceCount(id);
		return h('option', { value: id, selected: id === selected, disabled: voices === 0 }, `${'  '.repeat(depth(id))}${model.name(id)} (${voices})`);
	})));
	out.push(h('optgroup', { label: t('languages_group') }, model.languages().map((l) =>
		h('option', { value: l.id, selected: l.id === selected }, `${l.name} (${l.voices})`))));
	return out;
}

function voiceBlock(ctx, side, accentId, { heading, opening }) {
	const { model, state } = ctx;
	const voices = model.voices(accentId);
	if (!voices.length) return h('div', { class: 'voice' }, heading ? h('h3', null, heading) : null, h('p', { class: 'hint' }, t('no_recordings')));
	const index = state.learn.voice[side] % voices.length;
	const sp = voices[index];
	const key = `learn-${side}`;
	return h('div', { class: 'voice' },
		heading ? h('h3', null, heading) : null,
		h('div', { class: 'listen' },
			playButton(key, { label: t(opening ? 'play_opening' : 'play_voice', { name: model.name(accentId) }) }),
			h('div', { class: 'listen-text' },
				h('div', { class: 'who' }, describeSpeaker(sp)),
				h('div', { class: 'meta' }, t('voice_n', { i: index + 1, n: voices.length })),
			),
			h('div', { class: 'listen-actions' },
				h('button', { class: 'btn', type: 'button', 'data-act': 'learn-voice', 'data-arg': `${side}:1` }, t('next_voice')),
				voices.length > 2 ? h('button', { class: 'btn quiet', type: 'button', 'data-act': 'learn-voice', 'data-arg': `${side}:-1` }, t('previous')) : null,
				opening ? playPill(`${key}-full`, t('full_reading')) : null,
			),
		),
	);
}

/** The words to light: the chosen cue's, or a default so the paragraph is never blank. */
function litWords(state, cues, fallback) {
	const chosen = cues.find((c) => cueId(c) === state.focus);
	if (chosen) return { words: chosen.w, active: state.focus };
	if (fallback) return { words: fallback, active: null };
	const first = cues.find((c) => c.w.length);
	return first ? { words: first.w, active: cueId(first) } : { words: [], active: null };
}

export function learnView(ctx) {
	const { state, model } = ctx;
	const deck = model.deck(state.deckId);
	const accentId = state.learn.accent;
	const compareId = state.learn.compare;
	const accent = model.accent(accentId);

	// The set's accents as quick picks, with any varieties of the chosen one beneath.
	const varieties = accent ? descendants(model.tree, accentId).filter((id) => model.voiceCount(id) > 0 && model.tree.byId.get(id).parent === accentId) : [];
	const chooser = h('section', { class: 'acard' },
		h('div', { class: 'eyebrow' }, t('shell.mode_study') + ' · ' + deck.name),
		h('div', { class: 'chips' }, deck.accents.filter((id) => model.voiceCount(id) > 0).map((id) =>
			h('button', { class: 'chip', type: 'button', 'data-act': 'learn-accent', 'data-arg': id, 'aria-pressed': String(id === accentId) }, model.name(id)))),
		varieties.length ? h('div', { class: 'chips' }, h('span', { class: 'label', style: 'align-self:center' }, t('varieties')), varieties.map((id) =>
			h('button', { class: 'chip sub', type: 'button', 'data-act': 'learn-accent', 'data-arg': id }, model.name(id)))) : null,
		h('div', { class: 'picker' },
			h('label', { class: 'label', for: 'pickAccent' }, t('any_accent')),
			h('select', { id: 'pickAccent', 'data-change': 'learn-accent' }, accentOptions(model, accentId)),
			h('label', { class: 'label', for: 'pickCompare' }, t('compare_with')),
			h('select', { id: 'pickCompare', 'data-change': 'learn-compare' }, accentOptions(model, compareId, { none: t('nothing') })),
		),
	);

	return [chooser, compareId ? compareCard(ctx, accentId, compareId) : accentCard(ctx, accentId, accent)];
}

/** One accent: who is speaking, the paragraph with the chosen cue's words lit, and the cues. */
function accentCard(ctx, accentId, accent) {
	const { state, model } = ctx;
	const notes = !model.isLanguage(accentId);
	const cues = notes ? cuesFor(model.tree, accentId) : [];
	const { words, active } = litWords(state, cues, null);
	return h('section', { class: 'acard' },
		model.path(accentId) ? h('div', { class: 'crumbs' }, model.path(accentId)) : null,
		h('h1', null, model.name(accentId)),
		accent ? h('p', { class: 'lede' }, accent.summary) : null,
		h('div', { class: 'voices' }, voiceBlock(ctx, 'a', accentId, { heading: null, opening: false })),
		passage(words, { plain: !notes }),
		notes ? h('h2', null, t('listen_for')) : h('p', null, t('no_notes_language')),
		notes ? cueList(cues, { active, nameOf: model.name }) : null,
		rich('p', { class: 'hint' }, (notes ? t('cue_hint') + ' ' : '') + t('keys_learn')),
	);
}

function compareCard(ctx, first, second) {
	const { state, model } = ctx;
	const notes = !model.isLanguage(first) && !model.isLanguage(second);
	const tip = notes ? findContrast(model.contrasts, model.tree, first, second) : null;
	const rows = notes ? alignCues(model.tree, first, second, Object.keys(CUE_KINDS)) : [];
	const all = rows.flatMap((r) => [...r.first, ...r.second]);
	const { words, active } = litWords(state, all, tip ? tip.w : null);
	const cell = (list) => (list.length ? h('div', null, list.map((c) => cueButton(c, active))) : h('div', { class: 'none' }, '–'));
	return h('section', { class: 'acard' },
		h('h1', null, language().join([model.name(first), model.name(second)])),
		h('div', { class: 'voices two' },
			voiceBlock(ctx, 'a', first, { heading: model.name(first), opening: true }),
			voiceBlock(ctx, 'b', second, { heading: model.name(second), opening: true })),
		rich('p', { class: 'hint' }, t('compare_hint')),
		tip ? h('p', { class: 'tip' }, h('span', { class: 'label' }, t('quickest_test')), tip.tip) : null,
		passage(words, { plain: !notes }),
		notes ? h('h2', null, t('side_by_side')) : h('p', null, t('no_notes_pair')),
		notes ? h('div', { class: 'duo' },
			h('div', { class: 'head kind' }), h('div', { class: 'head' }, model.name(first)), h('div', { class: 'head' }, model.name(second)),
			rows.flatMap((r) => [h('div', { class: 'kind' }, CUE_KINDS[r.kind]), cell(r.first), cell(r.second)]),
		) : null,
	);
}
