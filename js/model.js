// @ts-check
/* The tool's content, joined up: the accent tree, the voices, and the sets that can be played.
 * Views ask this for what they need; nothing here touches the page.
 */
import { indexTree, isWithin, lineage } from './core/tree.js';
import { toSpeakers, usableOptions, countVoices, MIN_VOICES } from './core/pool.js';
import { hashString } from './core/rng.js';
import { t } from './text.js';

/** Languages in the archive that have no accent entry of their own are listed for listening under this prefix. */
const LANGUAGE = 'language:';
const titleCase = (s) => s.replace(/(^|[\s-])(\p{L})/gu, (m, pre, ch) => pre + ch.toUpperCase());

/**
 * @param {{ ACCENTS: object[], DECKS: object[], LEVELS: object[], CONTRASTS: object[], SPEAKERS: any[][], AUDIO: object }} data
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function createModel(data, store) {
	const tree = indexTree(data.ACCENTS);
	const hasAudio = data.AUDIO.ids ? new Set(data.AUDIO.ids) : null;
	const speakers = toSpeakers(data.SPEAKERS).filter((s) => !hasAudio || hasAudio.has(s.id));
	const skip = (id) => Boolean(store.flags[id]);
	const cache = new Map();

	function resolve(deckLike) {
		const { options, dropped, pools } = usableOptions(tree, speakers, deckLike.accents, { skip });
		return { ...deckLike, options, dropped, pools, playable: options.length >= 2 };
	}

	const model = {
		tree,
		speakers,
		audio: data.AUDIO,
		levels: data.LEVELS,
		contrasts: data.CONTRASTS,
		MIN_VOICES,

		/** Forget what was worked out (after a recording is flagged or the learner's own set changes). */
		refresh() { cache.clear(); },

		/** Every set of the course, plus the learner's own if they made one. */
		decks() {
			if (!cache.has('decks')) {
				const list = data.DECKS.map((d) => resolve({ ...d, key: d.id }));
				cache.set('decks', list);
			}
			return cache.get('decks');
		},

		customDeck() {
			if (!cache.has('custom')) {
				const ids = store.custom.filter((id) => tree.byId.has(id));
				const names = ids.map((id) => tree.byId.get(id).name);
				cache.set('custom', resolve({
					id: 'custom',
					key: `custom:${ids.slice().sort().join('+')}`,
					level: 0,
					name: ids.length === 2 ? t('pair_name', { a: names[0], b: names[1] }) : t('your_own_set'),
					blurb: t('custom_blurb'),
					accents: ids,
				}));
			}
			return cache.get('custom');
		},

		deck(id) {
			if (id === 'custom') return model.customDeck();
			return model.decks().find((d) => d.id === id) || model.decks()[0];
		},

		/** A name for any accent id, including the plain-language entries. */
		name(id) {
			if (id.startsWith(LANGUAGE)) return titleCase(id.slice(LANGUAGE.length));
			const a = tree.byId.get(id);
			return a ? a.name : id;
		},

		accent(id) { return tree.byId.get(id) || null; },
		isLanguage(id) { return id.startsWith(LANGUAGE); },

		/** All voices of an accent (its varieties included), in a fixed shuffled order, for listening in Learn. */
		voices(id) {
			const key = `voices:${id}`;
			if (!cache.has(key)) {
				const list = id.startsWith(LANGUAGE)
					? speakers.filter((s) => s.l1 === id.slice(LANGUAGE.length))
					: speakers.filter((s) => isWithin(tree, s.accent, id));
				const order = (s) => hashString(`${id}/${s.id}`);
				cache.set(key, list.filter((s) => !skip(s.id)).sort((a, b) => order(a) - order(b)));
			}
			return cache.get(key);
		},

		voiceCount(id) { return countVoices(tree, speakers, id, { skip }); },

		/** Accents that have enough voices to be quizzed on, for building a set of one's own. */
		quizzable(id) { return model.voiceCount(id) >= MIN_VOICES; },

		/** First languages in the archive without an accent entry, for listening only: [{ id, name, voices }]. */
		languages() {
			if (!cache.has('languages')) {
				const count = new Map();
				for (const s of speakers) {
					const a = tree.byId.get(s.accent);
					if (a && a.kind === 'family') count.set(s.l1, (count.get(s.l1) || 0) + 1);
				}
				const list = [...count].filter(([l1]) => l1 !== 'english').map(([l1, voices]) => ({ id: LANGUAGE + l1, name: titleCase(l1), voices }));
				cache.set('languages', list.sort((a, b) => a.name.localeCompare(b.name)));
			}
			return cache.get('languages');
		},

		/** 'South Asian › Hindi & Urdu' */
		path(id) {
			if (id.startsWith(LANGUAGE)) return t('l2_english');
			return lineage(tree, id).slice(1).reverse().map((x) => tree.byId.get(x).name).join(' › ');
		},
	};
	return model;
}

/** 'Female, 34, born in Glasgow, Scotland, UK. First language Hindi, English from age 5.' */
export function describeSpeaker(sp) {
	const who = [sp.sex === 'f' ? t('sex_f') : sp.sex === 'm' ? t('sex_m') : null, sp.age ? String(Math.round(sp.age)) : null].filter(Boolean).join(', ');
	const born = sp.birthplace ? t('born_in', { place: sp.birthplace }) : '';
	const first = [who, born].filter(Boolean).join(', ');
	if (sp.l1 === 'english') return t('speaker_native', { who: first });
	const onset = sp.onset === null ? '' : sp.onset < 1 ? t('onset_birth') : t('onset_age', { n: Math.round(sp.onset) });
	return t('speaker_l2', { who: first, l1: titleCase(sp.l1), onset });
}
