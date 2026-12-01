// @ts-check
/* Accent Trainer: the page itself.
 *
 * One `state` object says what is on screen. Every click, key press and change goes through a
 * named action below, which updates the state and calls render(). The learning logic lives in
 * core/ (no page code there) and the markup in views/. Every word the code shows is in text.js, looked
 * up through the site's language module (/js/language.js).
 */
import { ACCENTS, CUE_KINDS } from '../data/accents.js';
import { DECKS, LEVELS } from '../data/decks.js';
import { CONTRASTS } from '../data/contrasts.js';
import { SPEAKERS } from '../data/speakers.js';
import { AUDIO } from '../data/audio.js';
import { clock, fill, pct } from './dom.js';
import { createStore } from './store.js';
import { createModel } from './model.js';
import { createPlayer } from './player.js';
import { seeded } from './core/rng.js';
import { ancestors, descendants } from './core/tree.js';
import { clipUrl, clipWindow } from './core/clips.js';
import { recordAnswer, recordTest, share } from './core/stats.js';
import { createScheduler } from './core/scheduler.js';
import { buildTest, scoreTest } from './core/quiz.js';
import { rail as railView, panel as panelView } from './views/chrome.js';
import { learnView } from './views/learn.js';
import { practiceView, testView } from './views/quiz.js';
import { progressView } from './views/progress.js';
import { confirmDialog, customDialog } from './views/dialogs.js';
import { EN, t, useLanguage } from './text.js';
import { layer as shellText, startShell } from '../shell/shell.js';

// (the tool's own words first: lang.file(0) is its file; then the words every tool shares, ../../shell/)
const lang = await SiteLanguage.open({ layers: [{ text: EN, files: new URL('../lang/', import.meta.url) }, shellText] });
useLanguage(lang);

const MODES = ['learn', 'practice', 'test', 'progress'];
const OPENING_SECONDS = 8; // Compare plays this much of each voice: the same opening lines
const TEST_ADVANCE_MS = 450; // pause after a test answer, so the choice is seen before the next clip
const FAILURES_BEFORE_GIVING_UP = 3;

// The course in the language in use, from the language file where it has it: the accents' names (accents), the sets'
// and levels' names and blurbs (decks, levels), the kinds of cue (kinds), each accent's summary and its cues' titles and
// descriptions (notes: id → [summary, [[title, description], …]], in the order of data/accents.js) and the tips for
// telling two accents apart (tips: "a|b" → tip). Anything a file lacks stays English; the English is kept to go back to.
// The words a cue lights up in the paragraph stay the paragraph's own (English) words.
const ENGLISH = new Map();
function localizeCourse() {
	const file = lang.file(0);
	const put = (obj, fields, words) => {
		if (!ENGLISH.has(obj)) ENGLISH.set(obj, fields.map((k) => obj[k]));
		const en = ENGLISH.get(obj);
		fields.forEach((k, i) => { obj[k] = (words && words[i]) || en[i]; });
	};
	for (const a of ACCENTS) {
		const notes = file.notes?.[a.id];
		put(a, ['name', 'summary'], [file.accents?.[a.id], notes?.[0]]);
		a.cues.forEach((c, i) => put(c, ['t', 'd'], notes?.[1]?.[i]));
	}
	put(CUE_KINDS, Object.keys(CUE_KINDS), Object.keys(CUE_KINDS).map((k) => file.kinds?.[k]));
	for (const c of CONTRASTS) put(c, ['tip'], [file.tips?.[`${c.a}|${c.b}`]]);
	for (const d of DECKS) put(d, ['name', 'blurb'], file.decks?.[d.id]);
	for (const l of LEVELS) put(l, ['name', 'blurb'], file.levels?.[l.level]);
}

const params = new URLSearchParams(location.search);
const rng = seeded(params.has('seed') ? Number(params.get('seed')) : Date.now());
const store = createStore(window.SiteProgress.tool('accent-trainer'));
const model = createModel({ ACCENTS, DECKS, LEVELS, CONTRASTS, SPEAKERS, AUDIO }, store);
localizeCourse();
const player = createPlayer({ onChange: syncPlayButtons });

const el = {
	rail: document.getElementById('rail'),
	panel: document.getElementById('panelBody'), // the settings below the page's own Done button and language picker
	stage: document.getElementById('stage'),
	overlay: document.getElementById('overlay'),
	toast: document.getElementById('toast'),
	modeSeg: document.getElementById('modeSeg'),
	progressBtn: document.getElementById('progressBtn'),
	acc: document.getElementById('sAcc'),
	streak: document.getElementById('sStreak'),
	heard: document.getElementById('sHeard'),
};

/* ───────────── state ───────────── */

const state = {
	mode: 'practice',
	deckId: DECKS[0].id,
	learn: { accent: null, compare: '', voice: { a: 0, b: 0 } },
	/** @type {null | { scheduler: any, q: any, n: number, ok: number, streak: number, broken: boolean, stale: boolean, clipIsFull: boolean }} */
	practice: null,
	/** @type {null | { questions: any[], windows: any[], answers: (string|null)[], i: number, picked: string|null, startedAt: number, endedAt: number, clip: string, borrowed: number, result: any, isBest: boolean }} */
	test: null,
	focus: null, // the cue whose words are lit in the paragraph
	dialog: null,
};
const ctx = { state, model, store };
let screen = ''; // which screen is showing, to know when to scroll back to the top
let toastTimer = 0;
let advanceTimer = 0;
let ui = null; // the shell (../../shell/shell.js): the "i" explanations, Preferences, Keys, the first-visit card

function currentDeck() { return model.deck(state.deckId); }
/** On phones the course and the settings open as sheets (the settings' is the shell's, sheet-open); most actions put them away. */
function closeSheets() { document.body.classList.remove('sheet-rail', 'sheet-open'); }
function testRunning() { return Boolean(state.test && !state.test.result); }

/* ───────────── rendering ───────────── */

function render() {
	const deck = currentDeck();
	const view = { learn: learnView, practice: practiceView, test: testView, progress: progressView }[state.mode];

	// Keep the keyboard where it was, if that control is still there afterwards.
	const active = document.activeElement;
	const had = active && active.dataset && active.dataset.act ? `[data-act="${active.dataset.act}"][data-arg="${CSS.escape(active.dataset.arg || '')}"]` : null;

	fill(el.rail, railView(ctx));
	fill(el.panel, panelView(ctx));
	fill(el.stage, view(ctx));
	for (const b of el.modeSeg.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.arg === state.mode));
	el.progressBtn.setAttribute('aria-pressed', String(state.mode === 'progress'));
	// While a test's result shows, the score boxes at the top are off (on a phone they go), as in every tool; in Explore too
	document.body.classList.toggle('reviewing', state.mode === 'test' && Boolean(state.test && state.test.result));
	if (ui) { ui.statsOff(state.mode === 'learn'); ui.refresh(); }

	const p = state.practice;
	const recent = store.stats(deck.key).recent;
	el.acc.textContent = state.mode === 'practice' && p && p.n ? pct(p.ok / p.n) : pct(share(recent));
	el.streak.textContent = String(p ? p.streak : 0);
	el.heard.textContent = String(store.heardCount());

	renderDialog();
	syncPlayButtons(player.state);

	// A new screen starts at its top; the same screen stays where the reader was.
	const now = [state.mode, state.deckId, state.learn.accent, state.learn.compare, p && p.q ? `${p.n}:${p.q.guess !== null}` : '', state.test ? `${state.test.i}:${Boolean(state.test.result)}` : ''].join('|');
	if (now !== screen) {
		screen = now;
		el.stage.scrollTop = 0;
		focusMain();
	} else if (had) {
		const again = document.querySelector(had);
		if (again) again.focus({ preventScroll: true });
	}

	const hash = `#${state.mode}/${state.deckId}`;
	if (location.hash !== hash) history.replaceState(null, '', hash);
	store.setLast({ mode: state.mode, deckId: state.deckId, accent: state.learn.accent });
}

/** Put the keyboard on the control the learner needs next: Next after an answer, otherwise Play. */
function focusMain() {
	if (state.dialog) return;
	const target = el.stage.querySelector('[data-act="next"]') || el.stage.querySelector('.acard .btn.primary') || el.stage.querySelector('.play[data-act="play"]');
	if (target) target.focus({ preventScroll: true });
}

function renderDialog() {
	const d = state.dialog;
	el.overlay.hidden = !d;
	if (!d) { el.overlay.replaceChildren(); return; }
	fill(el.overlay, d.type === 'custom' ? customDialog(ctx, d.picked) : confirmDialog(d));
	const first = el.overlay.querySelector('.btn.primary, input');
	if (first && !el.overlay.contains(document.activeElement)) first.focus();
}

/** Keep every play button in step with the player: only the playing clip's button shows progress. */
function syncPlayButtons(ps) {
	for (const b of document.querySelectorAll('[data-play]')) {
		const mine = b.dataset.play === ps.key;
		b.dataset.status = mine ? ps.status : 'idle';
		b.style.setProperty('--p', mine ? String(ps.progress) : '0');
	}
}

function toast(message, tone = '') {
	el.toast.textContent = message;
	el.toast.className = `toast show ${tone}`;
	clearTimeout(toastTimer);
	toastTimer = setTimeout(() => { el.toast.className = 'toast'; }, 3200);
}

/* ───────────── playing clips ───────────── */

/** The clip a play button stands for, or null if there is none right now. */
function clipFor(key) {
	const full = { start: 0, end: null };
	const of = (speaker, window) => ({ key, url: clipUrl(model.audio, speaker.id), ...window });
	const p = state.practice;
	const t = state.test;

	if (key === 'q' || key === 'q-full') {
		if (state.mode === 'test' && t && !t.result) return of(t.questions[t.i].speaker, t.windows[t.i]);
		if (p && p.q) return of(p.q.speaker, key === 'q' ? p.q.window : full);
		return null;
	}
	if (key === 'ex' && p && p.q && p.q.guess) {
		// A voice of the accent the learner chose, to hear against the one it really was.
		if (!p.q.example) p.q.example = p.scheduler.example(p.q.guess, p.q.speaker.id);
		return of(p.q.example, store.settings.clip === 'full' ? full : { start: 0, end: OPENING_SECONDS });
	}
	if (key.startsWith('learn-')) {
		const [, side, whole] = key.split('-');
		const id = side === 'a' ? state.learn.accent : state.learn.compare;
		const voices = id ? model.voices(id) : [];
		if (!voices.length) return null;
		const speaker = voices[state.learn.voice[side] % voices.length];
		return of(speaker, state.learn.compare && !whole ? { start: 0, end: OPENING_SECONDS } : full);
	}
	if (key.startsWith('miss-') && t && t.result) {
		const i = Number(key.slice(5));
		return t.questions[i] ? of(t.questions[i].speaker, t.windows[i]) : null;
	}
	return null;
}

async function play(key) {
	const ps = player.state;
	if (ps.key === key && (ps.status === 'playing' || ps.status === 'paused')) { player.pauseOrResume(); return; }
	const clip = clipFor(key);
	if (!clip) return;
	const result = await player.play(clip);
	if (result === 'error') onClipFailed(key);
}

/** A recording that will not load is swapped for another voice of the same accent. */
function onClipFailed(key) {
	const p = state.practice;
	const run = state.test;
	if (key === 'q' && state.mode === 'practice' && p && p.q && p.q.guess === null) {
		p.q.failed.push(p.q.speaker.id);
		if (p.q.failed.length >= FAILURES_BEFORE_GIVING_UP) { p.broken = true; render(); return; }
		const failed = p.q.failed;
		p.q = prepare(p.scheduler.replacement(p.q, failed));
		p.q.failed = failed;
		toast(t('toast_replaced'), 'bad');
		render();
		play('q');
	} else if (key === 'q' && testRunning()) {
		run.questions.splice(run.i, 1);
		run.windows.splice(run.i, 1);
		toast(t('toast_dropped'), 'bad');
		if (run.i >= run.questions.length) finishTest();
		else { render(); play('q'); }
	} else {
		toast(t('toast_failed'), 'bad');
	}
}

/* ───────────── practice ───────────── */

/** Give a question the stretch of its recording to play. */
function prepare(q) {
	return { ...q, window: clipWindow(model.audio, q.speaker.id, store.settings.clip, rng), guess: null, failed: [], example: null };
}

function newScheduler(deck) {
	return createScheduler({ options: deck.options, pools: deck.pools, getStats: () => store.stats(deck.key), heard: store.heard, rng });
}

function startPractice() {
	const deck = currentDeck();
	if (!deck.playable) return;
	const before = state.practice;
	state.practice = { scheduler: newScheduler(deck), q: null, n: before ? before.n : 0, ok: before ? before.ok : 0, streak: before ? before.streak : 0, broken: false, stale: false, clipIsFull: store.settings.clip === 'full' };
	nextQuestion();
}

function nextQuestion() {
	const p = state.practice;
	const deck = currentDeck();
	if (!deck.playable) { state.practice = null; render(); return; }
	if (p.stale) { p.scheduler = newScheduler(deck); p.stale = false; }
	p.q = prepare(p.scheduler.next());
	p.clipIsFull = store.settings.clip === 'full';
	state.focus = null;
	player.stop();
	render();
	if (store.settings.autoplay) play('q');
}

function answerPractice(guess) {
	const p = state.practice;
	const deck = currentDeck();
	if (!p || !p.q || p.q.guess !== null || !deck.options.includes(guess)) return;
	const correct = guess === p.q.option;
	p.q.guess = guess;
	p.n++;
	p.ok += correct ? 1 : 0;
	p.streak = correct ? p.streak + 1 : 0;
	store.setStats(deck.key, recordAnswer(store.stats(deck.key), { truth: p.q.option, guess }));
	store.markHeard(p.q.speaker.id);
	p.scheduler.report(p.q, correct);
	render();
}

/* ───────────── test ───────────── */

function startTest() {
	const deck = currentDeck();
	if (!deck.playable) return;
	const { questions, borrowed } = buildTest({ options: deck.options, pools: deck.pools, rng, heard: store.heard });
	state.test = {
		questions, borrowed,
		windows: questions.map((q) => clipWindow(model.audio, q.speaker.id, store.settings.clip, rng)),
		answers: [], i: 0, picked: null, startedAt: Date.now(), endedAt: 0, clip: store.settings.clip, result: null, isBest: false,
	};
	player.stop();
	render();
	if (store.settings.autoplay) play('q');
}

function answerTest(guess) {
	const t = state.test;
	if (!testRunning() || t.picked !== null || !currentDeck().options.includes(guess)) return;
	t.answers[t.i] = guess;
	t.picked = guess;
	store.markHeard(t.questions[t.i].speaker.id);
	render();
	advanceTimer = setTimeout(() => {
		if (state.test !== t) return;
		t.i++;
		t.picked = null;
		player.stop();
		if (t.i >= t.questions.length) finishTest();
		else { render(); if (store.settings.autoplay) play('q'); }
	}, TEST_ADVANCE_MS);
}

function finishTest() {
	const t = state.test;
	const deck = currentDeck();
	t.endedAt = Date.now();
	t.result = scoreTest(t.questions, t.answers);
	const saved = recordTest(store.stats(deck.key), t.clip, { score: t.result.score, total: t.result.total, ms: t.endedAt - t.startedAt, date: new Date().toISOString().slice(0, 10) });
	store.setStats(deck.key, saved.stats);
	t.isBest = saved.isBest && t.result.total > 0;
	player.stop();
	render();
}

setInterval(() => {
	const clockEl = document.getElementById('testClock');
	if (clockEl && testRunning()) clockEl.textContent = clock(Date.now() - state.test.startedAt);
}, 1000);

/* ───────────── moving around ───────────── */

/** Leaving a test part-way throws it away, so ask first. */
function leavingTest(then) {
	if (!testRunning()) { then(); return; }
	state.dialog = {
		type: 'confirm', title: t('end_title'), yes: t('end_yes'), no: t('end_no'),
		message: t('end_message', { n: state.test.answers.filter(Boolean).length, total: state.test.questions.length }),
		onYes: () => { clearTimeout(advanceTimer); state.test = null; then(); },
	};
	render();
}

function firstAccentOf(deck) {
	return deck.accents.find((id) => model.voiceCount(id) > 0) || deck.accents[0] || ACCENTS[0].id;
}

function setMode(mode) {
	if (!MODES.includes(mode) || mode === state.mode) return;
	leavingTest(() => {
		player.stop();
		state.mode = mode;
		state.focus = null;
		if (mode !== 'test') state.test = null;
		render();
	});
}

/** @param {string} id @param {{ mode?: string }} [opts] */
function setDeck(id, { mode } = {}) {
	leavingTest(() => {
		player.stop();
		const deck = model.deck(id);
		state.deckId = deck.id;
		state.practice = null;
		state.test = null;
		state.focus = null;
		state.learn = { accent: firstAccentOf(deck), compare: '', voice: { a: 0, b: 0 } };
		if (mode) state.mode = mode;
		else if (state.mode === 'progress') state.mode = 'practice';
		closeSheets();
		render();
	});
}

function showInLearn(accentId, compareId = '') {
	leavingTest(() => {
		player.stop();
		state.mode = 'learn';
		state.learn = { accent: accentId, compare: compareId === accentId ? '' : compareId, voice: { a: 0, b: 0 } };
		state.focus = null;
		closeSheets();
		render();
	});
}

/** What the "i" beside a settings row says (the words that used to stand under it). */
function help(what) {
	if (what === 'mode') return [['learn', 'study', t('help.learn')], ['practice', 'practice', t('help.practice')], ['test', 'test', t('test_lede')]]
		.map(([m, word, text]) => [t('shell.mode_' + word), text, state.mode === m]);
	if (what === 'clip') return t(model.audio.segments ? 'length_hint_phrase' : 'length_hint_start');
	if (what === 'hints') return t('hints_title');
	return [];
}

/* ───────────── actions: every control on the page ───────────── */

const actions = {
	mode: (m) => { closeSheets(); setMode(m); },
	deck: (id) => setDeck(id),
	play,

	'practice-start': startPractice,
	next: () => { if (state.practice && state.practice.q && state.practice.q.guess !== null) nextQuestion(); },
	answer: (id) => (state.mode === 'test' ? answerTest(id) : answerPractice(id)),
	flag(reason) {
		const p = state.practice;
		if (!reason || !p || !p.q) return;
		store.flag(p.q.speaker.id, reason);
		model.refresh();
		p.stale = true;
		toast(t('toast_flagged'), 'ok');
		nextQuestion();
	},

	'test-start': startTest,
	'test-quit': () => leavingTest(() => render()),

	'learn-accent': (id) => { if (id) showInLearn(id, state.learn.compare); },
	'learn-compare': (id) => { state.learn.compare = id === state.learn.accent ? '' : id; state.learn.voice.b = 0; state.focus = null; player.stop(); render(); },
	'learn-voice'(arg) {
		const [side, step] = arg.split(':');
		const id = side === 'a' ? state.learn.accent : state.learn.compare;
		const count = model.voices(id).length;
		if (!count) return;
		state.learn.voice[side] = (state.learn.voice[side] + Number(step) + count) % count;
		render();
		play(`learn-${side}`);
	},
	compare: (pair) => { const [a, b] = pair.split('|'); showInLearn(a, b); },
	cue: (id) => { state.focus = state.focus === id ? null : id; render(); },

	clip(key) {
		if (testRunning()) { toast(t('toast_clip_locked')); return; }
		store.setSetting('clip', key);
		const p = state.practice;
		if (p && p.q && p.q.guess === null) { player.stop(); p.q.window = clipWindow(model.audio, p.q.speaker.id, key, rng); }
		render();
	},
	toggle: (key, input) => { store.setSetting(key, input ? input.checked : !store.settings[key]); render(); },
	set: (arg) => { const [key, v] = arg.split(':'); store.setSetting(key, v === 'on'); render(); },
	clean: () => { document.body.classList.toggle('clean'); closeSheets(); },
	sheet: (name) => {
		const cls = name === 'panel' ? 'sheet-open' : `sheet-${name}`;
		const open = name && !document.body.classList.contains(cls);
		closeSheets();
		if (open) document.body.classList.add(cls);
	},

	'custom-open': () => { state.dialog = { type: 'custom', picked: new Set(store.custom.filter((id) => model.quizzable(id))) }; render(); },
	'custom-toggle'(id, input) {
		const picked = state.dialog.picked;
		if (input.checked) {
			// An accent and its family cannot both be answers.
			for (const other of [...ancestors(model.tree, id), ...descendants(model.tree, id)]) picked.delete(other);
			picked.add(id);
		} else picked.delete(id);
		renderDialog();
	},
	'custom-save'() {
		const picked = state.dialog.picked;
		if (picked.size < 2) return;
		store.setCustom(model.tree.order.filter((id) => picked.has(id)));
		model.refresh();
		state.dialog = null;
		setDeck('custom', { mode: state.mode === 'progress' ? 'practice' : state.mode });
	},
	drill(pair) {
		store.setCustom(pair.split('|'));
		model.refresh();
		setDeck('custom', { mode: 'practice' });
	},

	unflag: (id) => { store.unflag(id); model.refresh(); render(); },
	'copy-flags'() {
		const text = JSON.stringify(store.flags, null, 2);
		const done = () => toast(t('toast_copied'), 'ok');
		if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => toast(t('toast_copy_failed'), 'bad'));
		else toast(t('toast_no_copy'), 'bad');
	},
	'reset-ask'() {
		state.dialog = {
			type: 'confirm', title: t('reset_title'), yes: t('reset_yes'), no: t('reset_no'),
			message: t('reset_message'),
			onYes: () => { store.reset(); state.practice = null; state.test = null; render(); },
		};
		render();
	},
	'dialog-yes': () => { const d = state.dialog; state.dialog = null; if (d && d.onYes) d.onYes(); else render(); },
	'dialog-close': () => { state.dialog = null; render(); },
};

/* ───────────── wiring ───────────── */

document.addEventListener('click', (e) => {
	if (e.target === el.overlay && state.dialog) { actions['dialog-close'](); return; }
	const target = e.target.closest('[data-act]');
	if (!target || target.disabled || target.tagName === 'INPUT') return;
	const act = actions[target.dataset.act];
	if (act) act(target.dataset.arg, target, e);
});

document.addEventListener('change', (e) => {
	const t = e.target;
	if (t.dataset.change && actions[t.dataset.change]) actions[t.dataset.change](t.value, t);
	else if (t.tagName === 'INPUT' && t.dataset.act && actions[t.dataset.act]) actions[t.dataset.act](t.dataset.arg, t);
});

document.addEventListener('keydown', (e) => {
	if (e.metaKey || e.ctrlKey || e.altKey) return;
	const tag = e.target.tagName;
	// the shell first: Esc closes an explanation or its windows, ? opens Keys, and its windows hold the tool's keys
	if (!state.dialog && ui.key(e)) return;
	// then Esc one step at a time: a dialog, a phone's sheet, then clean view
	if (e.key === 'Escape') {
		if (state.dialog) actions['dialog-close']();
		else if (document.body.classList.contains('sheet-rail') || document.body.classList.contains('sheet-open')) actions.sheet('');
		else if (document.body.classList.contains('clean')) actions.clean();
		return;
	}
	if (state.dialog || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
	// A focused button already answers to Space and Enter by itself.
	if ((e.key === ' ' || e.key === 'Enter') && (tag === 'BUTTON' || tag === 'A')) return;

	const key = e.key.toLowerCase();
	const quiz = state.mode === 'practice' || state.mode === 'test';
	const p = state.practice;
	const awaitingAnswer = (state.mode === 'practice' && p && p.q && p.q.guess === null) || testRunning();

	if (key === ' ' || key === 'r') {
		e.preventDefault();
		if (quiz) play('q'); else if (state.mode === 'learn') play('learn-a');
	} else if (/^[0-9]$/.test(key) && awaitingAnswer) {
		const option = currentDeck().options[key === '0' ? 9 : Number(key) - 1];
		if (option) actions.answer(option);
	} else if (key === 'enter' || key === 'arrowright' || key === 'n') {
		if (state.mode === 'learn') {
			if (key === 'arrowright' && state.learn.compare) play('learn-b');
			else if (key === 'n') actions['learn-voice']('a:1');
		} else if (state.mode === 'practice') {
			if (!p) startPractice(); else actions.next();
		} else if (state.mode === 'test' && key === 'enter' && !state.test) startTest();
	} else if (key === 'arrowleft' && state.mode === 'learn') {
		play('learn-a');
	} else if (key === 'h') {
		actions.toggle('hints');
	} else if (key === 'c') {
		actions.clean();
	}
});

/* ───────────── start ───────────── */

(function start() {
	const fromHash = location.hash.slice(1).split('/');
	const last = store.last || {};
	const firstVisit = !store.last.mode && !MODES.includes(fromHash[0]);
	const mode = MODES.includes(fromHash[0]) ? fromHash[0] : MODES.includes(last.mode) ? last.mode : 'practice';
	const wanted = fromHash[1] || last.deckId;
	const deck = wanted === 'custom' ? model.customDeck() : model.decks().find((d) => d.id === wanted);
	state.deckId = deck && deck.playable ? deck.id : DECKS[0].id;
	state.mode = mode;
	const accent = last.accent && state.deckId === last.deckId && (model.accent(last.accent) || model.isLanguage(last.accent)) ? last.accent : firstAccentOf(currentDeck());
	state.learn.accent = accent;
	ui = startShell({
		lang, store: window.SiteProgress.tool('accent-trainer'), sound: false, help, toast,
		keys: () => [t('keys_hint')],
		prefs: [{ title: () => t('autoplay_label'), get: () => !!store.settings.autoplay, set: (on) => store.setSetting('autoplay', on) }],
	});
	render();
	// A first visit opens on the three modes (Explore, Learn, Test: the course's learn, practice and test)
	if (firstVisit) ui.start({
		name: SiteLanguage.bootText('tool_name') || 'Accent Trainer',
		lines: () => ({ study: t('help.learn'), practice: t('help.practice'), test: t('test_lede') }),
		pick: (m) => setMode(m === 'study' ? 'learn' : m),
	});
	// Another language: the custom set's name is worked out again, then everything is drawn in it
	lang.onChange(() => { localizeCourse(); model.refresh(); render(); });
	// For tests and for anyone curious in the console.
	window.accentTrainer = { state, model, store, player };
})();
