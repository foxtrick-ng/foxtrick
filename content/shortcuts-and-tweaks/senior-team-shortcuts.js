/**
 * seniorshortcuts.js
 * Foxtrick add coach and lastlineup links to team pages
 * @author convinced, LA-MJ
 */

'use strict';

Foxtrick.modules['SeniorTeamShortCuts'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['teamPageAny', 'series', 'youthSeries', 'tournamentsGeneric'],
	RADIO_OPTIONS: ['OnlyOtherPages', 'AllPages'],

	/**
	 * module entry point
	 * @param {Document} doc
	 */
	run: function(doc) {
		var ownTeamId = Foxtrick.util.id.getOwnTeamId();

		var boxLeft = doc.getElementsByClassName('subMenu')[0];
		if (!boxLeft)
			return;

		var teamId = Foxtrick.util.id.findTeamId(boxLeft);
		if (!teamId || teamId == ownTeamId &&
		    Foxtrick.Prefs.getInt('module.' + this.MODULE_NAME + '.value') === 0)
			return;

		// queryselector excludes any ft boxes
		/** @type {HTMLAnchorElement[]} */
		var blLinks = [...boxLeft.querySelectorAll('.subMenuBox:not([id^="ft-"]) a')];

		var playersLink = blLinks.find(link =>
			/\/Club\/(Players\/\?TeamID|NationalTeam\/NTPlayers)/i.test(link.href));
		var matchesLink = blLinks.find(link => /\/Club\/Matches\/\?TeamID/i.test(link.href));

		if (!playersLink) {
			// not a team leftbox
			return;
		}

		/**
		 * add a menu item below the one containing the link
		 * @param {HTMLLIElement} item
		 * @param {HTMLAnchorElement} [link]
		 */
		var insertBelow = function(item, link) {
			let menuItem = link && link.closest('li');
			if (menuItem) {
				Foxtrick.insertAfter(item, menuItem);
				return;
			}

			let list = boxLeft.querySelector('.subMenuBox:not([id^="ft-"]) ul');
			if (list)
				list.appendChild(item);
		};

		// last lineup
		var li = Foxtrick.createFeaturedElement(doc, this, 'li');
		var lastmatchlink = doc.createElement('a');
		lastmatchlink.href = `/Club/Matches/?teamID=${teamId}` +
			'&redir_to_lastlineup=true';
		lastmatchlink.textContent = Foxtrick.L10n.getString('LastLineup');
		lastmatchlink.id = 'foxtrick_content_lastmatch';
		li.appendChild(lastmatchlink);

		insertBelow(li, matchesLink);

		// NTs no longer have coaches, it seems
		if (Foxtrick.util.id.isNTId(teamId))
			return;

		var li2 = Foxtrick.createFeaturedElement(doc, this, 'li');
		var coachlink = doc.createElement('a');
		coachlink.href = teamId == ownTeamId ?
			`/Club/Specialists/?teamId=${teamId}&redir_to_coach=true` :
			`/Club/Players/?TeamID=${teamId}&redir_to_coach=true`;

		coachlink.textContent = Foxtrick.L10n.getString('Coach');
		coachlink.id = 'foxtrick_content_coach';
		li2.appendChild(coachlink);

		insertBelow(li2, playersLink);
	},
};
