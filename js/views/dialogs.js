// @ts-check
/* Overlays: confirming something that cannot be undone, and picking a set of one's own. */
import { h } from '../dom.js';
import { t } from '../text.js';

export function confirmDialog({ title, message, yes, no = t('cancel') }) {
	return h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dlgTitle' },
		h('h2', { id: 'dlgTitle' }, title),
		h('p', null, message),
		h('div', { class: 'row actions' },
			h('button', { class: 'btn danger', type: 'button', 'data-act': 'dialog-yes' }, yes),
			h('button', { class: 'btn primary', type: 'button', 'data-act': 'dialog-close' }, no),
		),
	);
}

/**
 * Pick accents for a set of one's own. An accent and its family cannot both be answers (a voice
 * would have two right answers), so choosing one clears the other.
 */
export function customDialog({ model }, picked) {
	const depth = (id) => model.path(id).split(' › ').filter(Boolean).length;
	return h('div', { class: 'dialog wide', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dlgTitle' },
		h('h2', { id: 'dlgTitle' }, t('your_own_set')),
		h('p', null, t('custom_intro', { min: model.MIN_VOICES })),
		h('div', { class: 'tree' }, model.tree.order.filter((id) => model.tree.byId.get(id).parent !== null).map((id) => {
			const voices = model.voiceCount(id);
			const ok = voices >= model.MIN_VOICES;
			return h('label', { class: ok ? '' : 'off', style: `padding-left:${6 + (depth(id) - 1) * 18}px` },
				h('input', { type: 'checkbox', 'data-act': 'custom-toggle', 'data-arg': id, checked: picked.has(id), disabled: !ok }),
				h('span', null, model.name(id)),
				h('em', null, String(voices)),
			);
		})),
		h('div', { class: 'row actions' },
			h('span', { class: 'hint', style: 'margin-right:auto' }, picked.size < 2 ? t('tick_two') : t('n_accents', { n: picked.size })),
			h('button', { class: 'btn', type: 'button', 'data-act': 'dialog-close' }, t('cancel')),
			h('button', { class: 'btn primary', type: 'button', 'data-act': 'custom-save', disabled: picked.size < 2 }, t('use_these')),
		),
	);
}
