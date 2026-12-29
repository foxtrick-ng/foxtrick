/**
 * flag-collection.js
 * Utilities on the flag collection page
 * @author LA-maczek
 */

'use strict';

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
/* eslint-enable */

if (!Foxtrick.Pages)
	Foxtrick.Pages = {};

Foxtrick.Pages.FlagCollection = {};

/**
 * @typedef FlagGroup
 * @prop {HTMLParagraphElement} intro paragraph introducing the group
 * @prop {HTMLAnchorElement[]}  flags
 */

/**
 * Get flag groups in a container.
 *
 * HT lists flags as siblings of an introducing paragraph:
 * a group runs from <p> up to the next <p>, div.flagCount or the end of the parent.
 * Other elements between flags (e.g. Foxtrick's ft-flag-* headers) are skipped.
 * Groups without flags are omitted.
 *
 * @param  {ParentNode}  container
 * @return {FlagGroup[]}
 */
Foxtrick.Pages.FlagCollection.getFlagGroups = function(container) {
	/** @type {FlagGroup[]} */
	let groups = [];

	/** @type {NodeListOf<HTMLParagraphElement>} */
	let intros = container.querySelectorAll('p');
	for (let intro of intros) {
		/** @type {HTMLAnchorElement[]} */
		let flags = [];

		let el = intro.nextElementSibling;
		while (el && !el.matches('p, .flagCount')) {
			if (el.matches('a.flag'))
				flags.push(/** @type {HTMLAnchorElement} */ (el));

			el = el.nextElementSibling;
		}

		if (flags.length)
			groups.push({ intro, flags });
	}

	return groups;
};

/**
 * Get the league ID of a flag link
 *
 * @param  {HTMLAnchorElement} flag
 * @return {number}                 0 if not found
 */
Foxtrick.Pages.FlagCollection.getLeagueId = function(flag) {
	let leagueId = Foxtrick.getUrlParam(flag.href, 'leagueId');
	return parseInt(leagueId, 10) || 0;
};

/**
 * Test whether a flag has been collected.
 *
 * HT lists missing flags too, with greyed out images: /Img/flags/<leagueId>_inactive.png
 *
 * @param  {HTMLAnchorElement} flag
 * @return {boolean}
 */
Foxtrick.Pages.FlagCollection.isCollected = function(flag) {
	return !flag.querySelector('img[src*="_inactive."]');
};

/**
 * Move flags of a group right after its intro in the given order.
 *
 * The text node following each flag (whitespace separator) is moved along with it.
 *
 * @param {FlagGroup}           group
 * @param {HTMLAnchorElement[]} flags
 */
Foxtrick.Pages.FlagCollection.reorderGroup = function(group, flags) {
	/** @type {Node[]} */
	let nodes = [];
	for (let flag of flags) {
		nodes.push(flag);

		let next = flag.nextSibling;
		if (next && next.nodeType === Node.TEXT_NODE)
			nodes.push(next);
	}

	group.intro.after(...nodes);
};
