/* The elicitation paragraph of the Speech Accent Archive (Weinberger, George Mason University).
 * Every speaker in the archive reads these same words, so the words stay fixed and only the
 * accent changes. It was written to contain nearly every sound of English.
 *
 * The paragraph is split into the phrases readers naturally pause at. A cue in accents.js points
 * at words in it (lower-case, no punctuation), and tests check that every such word exists here.
 */

export const PASSAGE = [
	'Please call Stella.',
	'Ask her to bring these things with her from the store:',
	'Six spoons of fresh snow peas, five thick slabs of blue cheese, and maybe a snack for her brother Bob.',
	'We also need a small plastic snake and a big toy frog for the kids.',
	'She can scoop these things into three red bags, and we will go meet her Wednesday at the train station.',
];

/** 'Stella.' -> 'stella' */
export function wordKey(token) {
	return token.toLowerCase().replace(/[^a-z]/g, '');
}

/** Every distinct word of the paragraph, as cues refer to them. */
export const PASSAGE_WORDS = new Set(
	PASSAGE.flatMap((line) => line.split(/\s+/).map(wordKey)).filter(Boolean),
);
