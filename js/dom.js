// @ts-check
/* A small helper for building page elements, so views read like the markup they produce. */

/**
 * h('button', { class: 'btn', 'data-act': 'next' }, 'Next')
 * Attributes: `class`, `style` and data-/aria- names as written; `hidden`, `disabled` and similar
 * as booleans. Children: text, elements, lists of them; null and false are skipped.
 */
export function h(tag, attrs, ...children) {
	const el = document.createElement(tag);
	for (const [name, value] of Object.entries(attrs || {})) {
		if (value === null || value === undefined || value === false) continue;
		if (value === true) el.setAttribute(name, '');
		else el.setAttribute(name, String(value));
	}
	append(el, children);
	return el;
}

function append(el, children) {
	for (const child of children) {
		if (child === null || child === undefined || child === false) continue;
		if (Array.isArray(child)) append(el, child);
		else el.append(child.nodeType ? child : document.createTextNode(String(child)));
	}
}

/** An element holding a bit of markup: one of the tool's own texts with <kbd> or <a> in it (js/text.js), never visitor input. */
export function rich(tag, attrs, markup) {
	const el = h(tag, attrs);
	el.innerHTML = markup;
	return el;
}

/** Replace everything inside `el`. */
export function fill(el, ...children) {
	el.replaceChildren();
	append(el, children);
	return el;
}

/** SVG elements need their own namespace. */
export function svg(tag, attrs, ...children) {
	const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
	for (const [name, value] of Object.entries(attrs || {})) if (value !== null && value !== undefined && value !== false) el.setAttribute(name, String(value));
	for (const child of children) if (child) el.append(child);
	return el;
}

/** 0.874 -> '87%' ; null -> '–' */
export function pct(value) {
	return value === null || value === undefined || Number.isNaN(value) ? '–' : `${Math.round(value * 100)}%`;
}

/** 83000 -> '1:23' */
export function clock(ms) {
	const s = Math.max(0, Math.round(ms / 1000));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
