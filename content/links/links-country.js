'use strict';
/**
 * links-league.js
 * Foxtrick add links to country pages
 * @author convinced, LA-MJ
 */

Foxtrick.modules['LinksCountry'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.LINKS,
	PAGES: ['country'],
	LINK_TYPES: 'leaguelink',
	/**
	 * return HTML for FT prefs
	 * @param  {document}         doc
	 * @param  {function}         cb
	 * @return {HTMLUListElement}
	 */
	OPTION_FUNC: function(doc, cb) {
		return Foxtrick.util.links.getPrefs(doc, this, cb);
	},

	run: function(doc) {
		Foxtrick.util.links.run(doc, this);
	},

	links: function(doc) {
		var leagueId = Number(Foxtrick.getUrlParam(doc.location.href, 'leagueId'));
		if (!leagueId) {
			// no ID in the address, use the country flag
			let flag = doc.querySelector('#mainBody .flag');
			leagueId = Foxtrick.util.id.findLeagueId(flag && flag.parentElement);
		}

		if (!leagueId)
			return null;

		// get English name
		var englishName = Foxtrick.L10n.getCountryNameEnglish(leagueId);

		var info = {
			leagueId: leagueId,
			englishName: englishName
		};
		var types = ['leaguelink'];
		if (Foxtrick.Prefs.isModuleEnabled('LinksTracker')) {
			var tracker = {
				type: 'trackerleaguelink',
				module: 'LinksTracker',
			};
			types.unshift(tracker);
		}

		return { types: types, info: info };
	}
};
