// @ts-check
/* Practice (feedback after every answer) and Test (a score at the end, on voices never practised with). */
import { h, pct, clock } from '../dom.js';
import { cuesFor } from '../core/tree.js';
import { findContrast } from '../core/compare.js';

import { setMastery, masteryLabel, share } from '../core/stats.js';
import { questionsPerAnswer } from '../core/quiz.js';
import { describeSpeaker } from '../model.js';
import { playButton, playPill, passage, cueList, cueId, meter, facts, listOf } from './parts.js';
import { t } from '../text.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/** The answer buttons. `shown`: after answering, { truth, guess } to colour them; `picked`: a test answer just given. */
function answers({ model, store }, options, { shown = null, picked = null, disabled = false } = {}) {
	return h('div', { class: 'answers', role: 'group', 'aria-label': t('answers_aria') }, options.map((id, i) => {
		const cls = ['answer'];
		if (shown && id === shown.truth) cls.push('is-right');
		else if (shown && id === shown.guess) cls.push('is-wrong');
		if (picked === id) cls.push('is-picked');
		return h('button', { class: cls.join(' '), type: 'button', 'data-act': 'answer', 'data-arg': id, disabled: disabled || Boolean(shown) },
			KEYS[i] ? h('kbd', null, KEYS[i]) : h('span'),
			h('b', null, model.name(id)),
			store.settings.hints && !shown ? h('small', null, model.accent(id).summary) : null,
		);
	}));
}

function clipNote(store) {
	return t('clip_note.' + store.settings.clip);
}

function unplayable(deck, model) {
	return h('section', { class: 'acard start' },
		h('h1', null, deck.name),
		h('p', null, deck.accents.length < 2 ? t('need_two') : t('need_voices', { min: model.MIN_VOICES })),
		h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', 'data-act': 'custom-open' }, t('pick_accents'))),
	);
}

/* ───────────── Practice ───────────── */

export function practiceView(ctx) {
	const { state, model, store } = ctx;
	const deck = model.deck(state.deckId);
	if (!deck.playable) return [unplayable(deck, model)];
	const p = state.practice;
	if (!p) return [practiceStart(ctx, deck)];
	if (p.broken) return [audioTrouble()];

	const q = p.q;
	if (q.guess !== null) return [answeredCard(ctx, deck, q), cuesAfter(ctx, q)];
	return [h('section', { class: 'acard' },
		h('div', { class: 'eyebrow' }, t('shell.mode_practice') + ' · ' + deck.name),
		h('h1', null, t('which_accent')),
		h('div', { class: 'listen' },
			playButton('q', { label: t('play_space') }),
			h('div', { class: 'listen-text' },
				h('div', { class: 'who' }, t('listen_choose')),
				h('div', { class: 'meta' }, [t('question_n', { n: p.n + 1 }), clipNote(store), q.again ? t('second_try') : null].filter(Boolean).join(' · ')),
			),
		),
		answers(ctx, deck.options),
	)];
}

function practiceStart({ model, store }, deck) {
	const stats = store.stats(deck.key);
	const mastery = setMastery(stats, deck.options);
	const voices = deck.options.reduce((n, id) => n + deck.pools.get(id).train.length, 0);
	return h('section', { class: 'acard start' },
		h('div', { class: 'eyebrow' }, t('shell.mode_practice') + ' · ' + levelOf(deck)),
		h('h1', null, deck.name),
		h('p', { class: 'lede' }, deck.blurb),
		h('p', null, t('practice_intro', { names: listOf(deck.options.map(model.name)) })),
		facts([[String(deck.options.length), t('fact.accents')], [String(voices), t('fact.practice_voices')], [stats.n ? pct(share(stats.recent)) : '–', t('fact.recent')], [masteryLabel(mastery), t('fact.level')]]),
		h('div', { class: 'row' },
			h('button', { class: 'btn primary big', type: 'button', 'data-act': 'practice-start' }, t(stats.n ? 'carry_on' : 'start_practising')),
			h('button', { class: 'btn big', type: 'button', 'data-act': 'mode', 'data-arg': 'learn' }, t('learn_first')),
		),
	);
}

const aOrAn = (name) => (/^[aeiou]/i.test(name) ? 'an' : 'a'); // for English's {a}
const levelOf = (deck) => (deck.level ? t('level_n', { n: deck.level }) : t('level_yours'));

/** After an answer: the verdict, who was speaking, the answers marked, and how to tell the two apart. */
function answeredCard(ctx, deck, q) {
	const { model, state, store } = ctx;
	const right = q.guess === q.option;
	const tip = right ? null : findContrast(model.contrasts, model.tree, q.option, q.guess);
	return h('section', { class: right ? 'acard is-ok' : 'acard is-bad', 'aria-live': 'polite' },
		h('div', { class: 'eyebrow' }, t('shell.mode_practice') + ' · ' + deck.name),
		h('h1', { class: right ? 'verdict ok' : 'verdict bad' }, t(right ? 'right_name' : 'it_was', { name: model.name(q.option) })),
		h('div', { class: 'listen' },
			playButton('q', { label: t('hear_again') }),
			h('div', { class: 'listen-text' },
				h('div', { class: 'who' }, describeSpeaker(q.speaker)),
				h('div', { class: 'meta' }, [t('question_n', { n: state.practice.n }), clipNote(store), right ? null : t('you_chose', { name: model.name(q.guess) })].filter(Boolean).join(' · ')),
			),
		),
		answers(ctx, deck.options, { shown: { truth: q.option, guess: q.guess } }),
		tip ? h('p', { class: 'tip' }, h('span', { class: 'label' }, t('tell_apart')), tip.tip) : null,
		h('div', { class: 'row' },
			h('button', { class: 'btn primary big', type: 'button', 'data-act': 'next' }, t('next') + ' ', h('kbd', { class: 'on-primary' }, 'Enter')),
			state.practice.clipIsFull ? null : playPill('q-full', t('full_reading')),
			right ? null : playPill('ex', t('hear_voice', { a: aOrAn(model.name(q.guess)), name: model.name(q.guess) })),
			right ? null : h('button', { class: 'btn', type: 'button', 'data-act': 'compare', 'data-arg': `${q.option}|${q.guess}` }, t('compare_two')),
			h('select', { class: 'field flag', 'data-change': 'flag', 'aria-label': t('flag_aria'), title: t('flag_title') },
				h('option', { value: '' }, t('flag_pick')),
				// the value is the reason saved with the flag, and copied into the build's exclude list
				['unclear', 'mislabelled', 'bad audio'].map((reason) => h('option', { value: reason }, t('flag.' + reason))),
			),
		),
	);
}

function cuesAfter({ model, state }, q) {
	const cues = cuesFor(model.tree, q.option);
	const right = q.guess === q.option;
	const tip = right ? null : findContrast(model.contrasts, model.tree, q.option, q.guess);
	const chosen = cues.find((c) => cueId(c) === state.focus);
	const first = cues.find((c) => c.w.length);
	const words = chosen ? chosen.w : tip ? tip.w : first ? first.w : [];
	const active = chosen ? state.focus : tip ? null : first ? cueId(first) : null;
	return h('section', { class: 'acard' },
		h('h2', null, t('gives_away', { name: model.name(q.option) })),
		passage(words),
		cueList(cues, { active, nameOf: model.name }),
	);
}

function audioTrouble() {
	return h('section', { class: 'acard is-bad' },
		h('h1', null, t('trouble_title')),
		h('p', null, t('trouble_text')),
		h('div', { class: 'row' }, h('button', { class: 'btn primary big', type: 'button', 'data-act': 'practice-start' }, t('try_again'))),
	);
}

/* ───────────── Test ───────────── */

export function testView(ctx) {
	const { state, model } = ctx;
	const deck = model.deck(state.deckId);
	if (!deck.playable) return [unplayable(deck, model)];
	const run = state.test;
	if (!run) return [testStart(ctx, deck)];
	if (run.result) return testResult(ctx, deck, run);
	return [testQuestion(ctx, deck, run)];
}

function testStart({ model, store }, deck) {
	const stats = store.stats(deck.key);
	const best = stats.best[store.settings.clip];
	const fewest = Math.min(...deck.options.map((id) => deck.pools.get(id).test.length));
	const perAnswer = Math.max(4, Math.min(questionsPerAnswer(deck.options.length), fewest));
	return h('section', { class: 'acard start' },
		h('div', { class: 'eyebrow' }, t('shell.mode_test') + ' · ' + levelOf(deck)),
		h('h1', null, deck.name),
		h('p', { class: 'lede' }, t('test_lede')),
		h('p', null, t('test_intro', { names: listOf(deck.options.map(model.name)), n: perAnswer })),
		facts([[String(perAnswer * deck.options.length), t('fact.questions')], [t('clip.' + store.settings.clip), t('fact.clip_length')], [best ? `${best.score}/${best.total}` : '–', t('fact.best')], best ? [clock(best.ms), t('fact.best_time')] : null]),
		h('div', { class: 'row' }, h('button', { class: 'btn primary big', type: 'button', 'data-act': 'test-start' }, t('start_test'))),
	);
}

function testQuestion(ctx, deck, run) {
	return h('section', { class: 'acard' },
		h('div', { class: 'eyebrow' }, t('shell.mode_test') + ' · ' + deck.name),
		h('h1', null, t('which_accent')),
		h('div', { class: 'listen' },
			playButton('q', { label: t('play_space') }),
			h('div', { class: 'listen-text' },
				h('div', { class: 'who' }, t('question_of', { i: run.i + 1, n: run.questions.length })),
				h('div', { class: 'meta' }, h('span', { id: 'testClock' }, clock(Date.now() - run.startedAt)), ` · ${clipNote(ctx.store)}`),
			),
		),
		h('div', { class: 'meter' }, h('i', { style: `width:${(run.i / run.questions.length) * 100}%` })),
		answers(ctx, deck.options, { picked: run.picked, disabled: run.picked !== null }),
		h('div', { class: 'row', style: 'justify-content:flex-end' }, h('button', { class: 'btn quiet', type: 'button', 'data-act': 'test-quit' }, t('end_test'))),
	);
}

function testResult({ model, store }, deck, run) {
	const r = run.result;
	// The result as every tool shows one (../shell/: the score, big; Time, Accuracy and Streak beside it; a New best pill;
	// Go again; the key to the colours), then what is this tool's own: the clip length, the table, the misses to hear.
	let streak = 0, longest = 0;
	run.questions.forEach((q, i) => { streak = run.answers[i] === q.option ? streak + 1 : 0; longest = Math.max(longest, streak); });
	const tile = (value, label) => h('div', null, h('b', null, value), h('span', null, label));
	const key = (cls, n, word) => h('span', { class: 'key ' + cls }, h('i'), h('b', null, String(n)), ' ', h('span', null, word));
	const summary = h('section', { class: 'acard result', 'aria-live': 'polite' },
		h('div', { class: 'eyebrow' }, t('result_eyebrow', { set: deck.name })),
		run.isBest ? h('span', { class: 'pill' }, t('shell.new_best')) : null,
		h('div', { class: 'review' },
			h('div', { class: 'res-main' },
				h('div', { class: 'res-score' }, h('b', null, String(r.score)), h('span', null, '/ ' + r.total)),
				h('div', { class: 'res-tiles' },
					tile(clock(run.endedAt - run.startedAt), t('shell.time')),
					tile(pct(r.total ? r.score / r.total : 0), t('shell.acc')),
					tile(String(longest), t('shell.streak')),
				),
			),
			h('div', { class: 'res-actions' },
				h('button', { class: 'btn primary', type: 'button', 'data-act': 'test-start' }, t('shell.go_again')),
				h('button', { class: 'btn', type: 'button', 'data-act': 'mode', 'data-arg': 'practice' }, t('practise_set')),
			),
			h('div', { class: 'res-foot' },
				key('ok', r.score, t('shell.correct', { n: r.score })),
				key('bad', r.total - r.score, t('shell.missed', { n: r.total - r.score })),
			),
		),
		facts([[t('clip.' + run.clip), t('fact.clip_length')], [`${Math.round(100 / deck.options.length)}%`, t('fact.guessing')]]),
		run.borrowed ? h('p', { class: 'hint' }, t('borrowed', { n: run.borrowed })) : null,
		h('div', { class: 'table' },
			h('div', { class: 'trow head' }, h('span', { class: 'label' }, t('th_accent')), h('span'), h('span', { class: 'label num' }, t('th_right')), h('span')),
			deck.options.map((id) => {
				const tally = r.byOption[id] || { n: 0, ok: 0 };
				return h('div', { class: 'trow' },
					h('button', { class: 'link', type: 'button', 'data-act': 'learn-accent', 'data-arg': id }, model.name(id)),
					meter(tally.n ? tally.ok / tally.n : 0, { done: tally.n > 0 && tally.ok === tally.n }),
					h('span', { class: 'num' }, `${tally.ok}/${tally.n}`),
					h('span'),
				);
			}),
		),
	);
	if (!r.misses.length) return [summary];
	const review = h('section', { class: 'acard' },
		h('h2', null, t('missed', { n: r.misses.length })),
		h('ul', { class: 'misses' }, r.misses.map((m) => {
			const sp = run.questions[m.index].speaker;
			return h('li', null,
				playPill(`miss-${m.index}`, t('play')),
				h('div', null,
					h('b', null, model.name(m.truth)),
					h('span', { class: 'said' }, `${m.guess ? t('chose', { name: model.name(m.guess) }) : t('not_answered')} · ${describeSpeaker(sp)}`),
				),
				m.guess ? h('button', { class: 'btn quiet', type: 'button', 'data-act': 'compare', 'data-arg': `${m.truth}|${m.guess}` }, t('compare')) : null,
			);
		})),
	);
	return [summary, review];
}
