// @ts-check
/* Plays one stretch of one recording at a time.
 *
 * The page asks for a clip (address, start, end) and is told how it is going through onChange.
 * A single <audio> element is reused, so starting a clip stops the one before.
 */

const LOAD_TIMEOUT_MS = 15000;

/**
 * @typedef {{ key: string, url: string, start?: number, end?: number|null, rate?: number }} Clip
 *   key: a name for this clip, so the page can tell which play button it belongs to
 * @typedef {{ key: string|null, status: 'idle'|'loading'|'playing'|'paused'|'ended'|'blocked'|'error', progress: number }} PlayerState
 */

/** @param {{ onChange: (state: PlayerState) => void, audio?: HTMLAudioElement }} opts */
export function createPlayer({ onChange, audio = new Audio() }) {
	audio.preload = 'auto';
	/** @type {Clip|null} */
	let clip = null;
	/** @type {PlayerState} */
	let state = { key: null, status: 'idle', progress: 0 };
	let ticket = 0; // goes up with every request, so a slow answer to an old request is ignored
	let frame = 0;
	let timer = 0;
	let settle = null;

	function set(status, progress = state.progress) {
		state = { key: clip ? clip.key : null, status, progress };
		onChange(state);
	}

	function finish(result) {
		cancelAnimationFrame(frame);
		clearTimeout(timer);
		const done = settle;
		settle = null;
		if (done) done(result);
	}

	function tick() {
		if (!clip || state.status !== 'playing') return;
		const start = clip.start || 0;
		const end = clip.end ?? audio.duration;
		const length = Math.max(0.1, (Number.isFinite(end) ? end : audio.currentTime + 1) - start);
		const progress = Math.min(1, Math.max(0, (audio.currentTime - start) / length));
		if (clip.end != null && audio.currentTime >= clip.end) {
			audio.pause();
			set('ended', 1);
			finish('ended');
			return;
		}
		set('playing', progress);
		frame = requestAnimationFrame(tick);
	}

	audio.addEventListener('ended', () => {
		if (!clip) return;
		set('ended', 1);
		finish('ended');
	});
	audio.addEventListener('error', () => {
		if (!clip) return;
		set('error', 0);
		finish('error');
	});

	/**
	 * Play a clip from its start. Resolves when it ends, is stopped, or fails.
	 * @param {Clip} next
	 * @returns {Promise<'ended'|'stopped'|'error'|'blocked'>}
	 */
	function play(next) {
		finish('stopped');
		const mine = ++ticket;
		clip = next;
		set('loading', 0);

		return new Promise((resolve) => {
			settle = resolve;
			timer = setTimeout(() => {
				if (mine !== ticket || state.status !== 'loading') return;
				audio.pause();
				set('error', 0);
				finish('error');
			}, LOAD_TIMEOUT_MS);

			const begin = () => {
				if (mine !== ticket) return;
				try { audio.currentTime = next.start || 0; } catch { /* not seekable yet: plays from the start */ }
				audio.playbackRate = next.rate || 1;
				audio.play().then(
					() => {
						if (mine !== ticket) return;
						clearTimeout(timer);
						set('playing', 0);
						frame = requestAnimationFrame(tick);
					},
					(err) => {
						if (mine !== ticket) return;
						// The browser refuses to start sound before the first click or key press.
						const blocked = err && err.name === 'NotAllowedError';
						set(blocked ? 'blocked' : 'error', 0);
						finish(blocked ? 'blocked' : 'error');
					},
				);
			};

			if (audio.dataset.url === next.url && audio.readyState >= 1) begin();
			else {
				audio.dataset.url = next.url;
				audio.src = next.url;
				audio.addEventListener('loadedmetadata', begin, { once: true });
				audio.load();
			}
		});
	}

	function stop() {
		ticket++;
		audio.pause();
		if (clip) set('idle', 0);
		finish('stopped');
	}

	/** Pause a playing clip, or carry on with a paused one. */
	function pauseOrResume() {
		if (state.status === 'playing') {
			audio.pause();
			cancelAnimationFrame(frame);
			set('paused');
		} else if (state.status === 'paused') {
			audio.play().then(() => { set('playing'); frame = requestAnimationFrame(tick); }, () => set('error', 0));
		}
	}

	return {
		play,
		stop,
		pauseOrResume,
		get state() { return state; },
	};
}
