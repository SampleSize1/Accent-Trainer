// @ts-check
/* Which part of a recording a question plays.
 *
 * With the tool's own audio files the build step records where each phrase of the reading starts
 * and ends, so a short clip can be any phrase. When recordings are streamed from the archive there
 * are no such marks, and a clip is the first few seconds of the reading.
 */

/** Clip lengths on offer. A shorter clip gives fewer cues, so it is harder. (In words: 'clip.<key>' in ../text.js.) */
export const CLIP_LENGTHS = {
	short: { seconds: 6, minSeconds: 3 },
	medium: { seconds: 12, minSeconds: 8 },
	full: { seconds: null, minSeconds: null },
};

const PAD = 0.12; // seconds of room left around a phrase, so no word is clipped
const LONGEST = 1.5; // a clip may run this many times its nominal length to finish a phrase, no more

/**
 * @typedef {{ mode: 'remote'|'local', base: string, ext: string, ids?: string[]|null, segments?: Record<string, number[][]>|null }} AudioConfig
 * @param {AudioConfig} audio
 */
export function clipUrl(audio, speakerId) {
	return audio.base + encodeURIComponent(speakerId) + audio.ext;
}

/**
 * The stretch of a recording to play.
 * @param {AudioConfig} audio
 * @param {string} speakerId
 * @param {'short'|'medium'|'full'} length
 * @param {() => number} rng
 * @returns {{ start: number, end: number|null }}  end null = play to the end
 */
export function clipWindow(audio, speakerId, length, rng) {
	const spec = CLIP_LENGTHS[length] || CLIP_LENGTHS.full;
	if (spec.seconds === null) return { start: 0, end: null };

	const phrases = audio.segments && audio.segments[speakerId];
	if (!phrases || !phrases.length) return { start: 0, end: spec.seconds };

	// Start at a random phrase and add phrases until the clip is long enough.
	const first = Math.floor(rng() * phrases.length);
	let last = first;
	const span = () => phrases[last][1] - phrases[first][0];
	while (span() < spec.minSeconds && last < phrases.length - 1) last++;
	// Ran out at the end of the reading: grow backwards instead.
	let from = first;
	while (phrases[last][1] - phrases[from][0] < spec.minSeconds && from > 0) from--;
	// A reader who never pauses gives one very long "phrase": cut it off rather than play it all.
	const start = Math.max(0, phrases[from][0] - PAD);
	return { start, end: Math.min(phrases[last][1] + PAD, start + spec.seconds * LONGEST) };
}
