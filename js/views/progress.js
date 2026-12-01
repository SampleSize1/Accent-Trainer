// @ts-check
/* Progress: how each set is going, the accents most often mixed up, and flagged recordings. */
import { h, pct } from '../dom.js';
import { isWithin } from '../core/tree.js';
import { setMastery, masteryLabel, share, topConfusions, mergeStats } from '../core/stats.js';
import { meter, facts } from './parts.js';
import { t } from '../text.js';

export function progressView({ model, store }) {
	const decks = [...model.decks(), ...(model.customDeck().playable ? [model.customDeck()] : [])];
	const started = decks.filter((d) => store.stats(d.key).n > 0 || Object.keys(store.stats(d.key).best).length);
	const all = mergeStats(Object.values(store.allStats()));

	const totals = h('section', { class: 'acard' },
		h('div', { class: 'eyebrow' }, t('mode.progress')),
		h('h1', null, t(all.n ? 'how_doing' : 'nothing_yet')),
		all.n ? null : h('p', null, t('nothing_text')),
		facts([[String(all.n), t('fact.answers')], [all.n ? pct(all.ok / all.n) : '–', t('fact.right')], [t('heard_of', { n: store.heardCount(), total: model.speakers.length }), t('fact.heard')], [String(started.length), t('fact.sets')]]),
	);

	const sets = h('section', { class: 'acard' },
		h('h2', null, t('sets')),
		h('div', { class: 'table' },
			h('div', { class: 'trow head' }, h('span', { class: 'label' }, t('th_set')), h('span', { class: 'label' }, t('th_mastery')), h('span', { class: 'label num' }, t('th_recent')), h('span', { class: 'label num' }, t('th_best'))),
			decks.filter((d) => d.playable).map((d) => {
				const s = store.stats(d.key);
				const m = setMastery(s, d.options);
				const bests = Object.values(s.best);
				const best = bests.length ? bests.reduce((a, b) => (b.score / b.total > a.score / a.total ? b : a)) : null;
				return h('div', { class: 'trow' },
					h('button', { class: 'link', type: 'button', 'data-act': 'deck', 'data-arg': d.id }, d.name),
					h('div', { title: masteryLabel(m) }, meter(m, { done: m >= 0.9 })),
					h('span', { class: 'num' }, s.n ? pct(share(s.recent)) : '–'),
					h('span', { class: 'num' }, best ? `${best.score}/${best.total}` : '–'),
				);
			}),
		),
	);

	const mixes = topConfusions(all, 8);
	const mixups = mixes.length ? h('section', { class: 'acard' },
		h('h2', null, t('mixups')),
		h('p', null, t('mixups_text')),
		h('div', null, mixes.map((x) => {
			const drillable = model.quizzable(x.truth) && model.quizzable(x.guess) && !isWithin(model.tree, x.truth, x.guess) && !isWithin(model.tree, x.guess, x.truth);
			return h('div', { class: 'mix' },
				h('div', null,
					h('b', null, t('heard_as', { truth: model.name(x.truth), guess: model.name(x.guess) })),
					h('small', null, t('mix_count', { n: x.n, pct: pct(x.rate), name: model.name(x.truth) })),
				),
				h('div', { class: 'row' },
					h('button', { class: 'btn quiet', type: 'button', 'data-act': 'compare', 'data-arg': `${x.truth}|${x.guess}` }, t('compare')),
					drillable ? h('button', { class: 'btn', type: 'button', 'data-act': 'drill', 'data-arg': `${x.truth}|${x.guess}` }, t('drill_pair')) : null,
				),
			);
		})),
	) : null;

	const flagged = Object.entries(store.flags);
	const flags = flagged.length ? h('section', { class: 'acard' },
		h('h2', null, t('flagged')),
		h('p', null, t('flagged_text')),
		h('ul', { class: 'misses' }, flagged.map(([id, reason]) => h('li', null,
			h('div', null, h('b', { class: 'mono' }, id), h('span', { class: 'said' }, reason)),
			h('button', { class: 'btn quiet', type: 'button', 'data-act': 'unflag', 'data-arg': id }, t('put_back')),
		))),
		h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', 'data-act': 'copy-flags' }, t('copy_list'))),
	) : null;

	const reset = all.n || store.heardCount() ? h('section', { class: 'acard' },
		h('h2', null, t('start_over')),
		h('p', null, t('start_over_text')),
		h('div', { class: 'row' }, h('button', { class: 'btn danger', type: 'button', 'data-act': 'reset-ask' }, t('clear_mine'))),
	) : null;

	return [totals, sets, mixups, flags, reset];
}
