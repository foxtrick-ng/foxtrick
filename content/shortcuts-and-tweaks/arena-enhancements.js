/**
 * arena-enhancements.js
 * Enhancements for Hattrick Arena pages
 * @author LA-maczek
 */

'use strict';

Foxtrick.modules.ArenaEnhancements = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['matches', 'matchesArchive'],
	OPTIONS: ['MatchArchiveLink'],

	/** @param {document} doc */
	run: function(doc) {
		if (!Foxtrick.Prefs.isModuleOptionEnabled(this, 'MatchArchiveLink'))
			return;

		if (Foxtrick.isPage(doc, 'matches'))
			this.addMatchArchiveLink(doc);
		else if (Foxtrick.isPage(doc, 'matchesArchive'))
			this.keepArenaArchive(doc);
	},

	/**
	 * Check if the page is limited to Hattrick Arena matches (onlycasual=true).
	 *
	 * @param  {document} doc
	 * @return {boolean}
	 */
	isOnlyCasual: function(doc) {
		let onlyCasual = Foxtrick.getUrlParam(doc.location.href, 'onlycasual');
		return !!onlyCasual && onlyCasual.toLowerCase() === 'true';
	},

	/**
	 * Add a match archive link filtered to Hattrick Arena matches
	 * to the sidebar of the Arena matches page (onlycasual=true).
	 *
	 * @param {document} doc
	 */
	addMatchArchiveLink: function(doc) {
		if (!this.isOnlyCasual(doc))
			return;

		let teamId = Foxtrick.Pages.All.getTeamId(doc);
		if (!teamId)
			return;

		let liveLink = doc.querySelector('#sidebar .sidebarBox .boxBody a[href^="/Club/Matches/Live.aspx"]');
		if (!liveLink)
			return;

		let boxBody = liveLink.parentNode;
		if (boxBody.querySelector('a[href*="/Club/Matches/Archive.aspx"]'))
			return;

		let { season } = Foxtrick.util.time.gregorianToHT(Foxtrick.util.time.getHTDate(doc));

		let link = Foxtrick.createFeaturedElement(doc, this, 'a');
		// keep onlycasual before actiontype: SeasonStats drops everything
		// after actiontype when switching seasons
		link.href = '/Club/Matches/Archive.aspx?season=' + season + '&TeamID=' + teamId +
			'&onlycasual=true&actiontype=viewhattrickarena';
		link.textContent = Foxtrick.L10n.getString('ArenaEnhancements.matchArchive');

		boxBody.insertBefore(link, boxBody.firstElementChild);
		boxBody.insertBefore(doc.createTextNode(' '), link.nextSibling);
	},

	/**
	 * Keep the match archive opened with onlycasual=true limited to
	 * Hattrick Arena matches: disable the match type select and point
	 * the current matches link back to the Arena matches page.
	 *
	 * @param {document} doc
	 */
	keepArenaArchive: function(doc) {
		if (!this.isOnlyCasual(doc))
			return;

		let select = Foxtrick.getMBElement(doc, 'ddlMatchType');
		if (!select || select.value !== 'viewhattrickarena')
			return;

		select.disabled = true;
		this.fixCurrentMatchesLink(doc);
	},

	/**
	 * Add onlycasual=true to the current matches link in the sidebar.
	 *
	 * @param {document} doc
	 */
	fixCurrentMatchesLink: function(doc) {
		let link = doc.querySelector('#sidebar .sidebarBox .boxBody a[href^="/Club/Matches/?"]');
		if (!link)
			return;

		let url = new URL(link.getAttribute('href'), doc.location.href);
		if (Foxtrick.getUrlParam(url.href, 'onlycasual'))
			return;

		url.searchParams.set('onlycasual', 'true');
		link.setAttribute('href', url.pathname + url.search);
		Foxtrick.makeFeaturedElement(link, this);
	},
};
