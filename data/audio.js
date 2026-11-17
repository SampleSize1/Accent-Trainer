/* Where the recordings come from.
 *
 *   mode      'remote': stream from the archive. 'local': use the files in audio/
 *   base, ext address of a recording = base + archive id + ext
 *   ids       local only: the speakers that have a file (others are left out of the tool)
 *   segments  local only: for each speaker, [start, end] in seconds of each phrase of the reading
 *
 * Written by tools-src/accent-trainer/build/process_audio.mjs ("node tools-src/accent-trainer/build/process_audio.mjs" for the
 * tool's own files, "node tools-src/accent-trainer/build/process_audio.mjs --remote" to stream from the Speech Accent Archive instead).
 */
export const AUDIO = {
	"mode": "remote",
	"base": "https://accent.gmu.edu/audio/",
	"ext": ".mp3",
	"ids": null,
	"segments": null
};
