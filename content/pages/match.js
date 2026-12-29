/**
 * match.js
 * utilities on match page
 * @author taised, Jestar, LA-MJ
 */

'use strict';

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
/* eslint-enable */

if (!Foxtrick.Pages)
	Foxtrick.Pages = {};

Foxtrick.Pages.Match = {};

/**
 * Get team links
 * @param  {document} doc
 * @return {[HTMLElement, HTMLElement]}
 */
Foxtrick.Pages.Match.getTeams = function(doc) {
	var container;
	if (Foxtrick.isPage(doc, 'matchesLive')) {
		container = doc.querySelector('.rtsSelected .liveTabText');
		if (!container) {
			// no match open
			return [null, null];
		}
	}
	else {
		container = doc.querySelector('#mainBody h1');
	}
	return [container.querySelector('.hometeam'), container.querySelector('.awayteam')];
};

/**
 * Get home team link
 * @param  {document}          doc
 * @return {HTMLAnchorElement}
 */
Foxtrick.Pages.Match.getHomeTeam = function(doc) {
	let container;
	if (Foxtrick.isPage(doc, 'matchesLive')) {
		container = doc.querySelector('.rtsSelected .liveTabText');
		if (!container) {
			// no match open
			return null;
		}
	}
	else {
		container = doc.querySelector('#mainBody h1');
	}

	if (container)
		return container.querySelector('.hometeam');

	/** @type {NodeListOf<HTMLAnchorElement>} */
	let teams = doc.querySelectorAll('.live-scoreboard-teamname');
	let [home, _away] = teams;

	return home;
};

/**
 * Get away team link
 * @param  {document}          doc
 * @return {HTMLAnchorElement}
 */
Foxtrick.Pages.Match.getAwayTeam = function(doc) {
	var container;
	if (Foxtrick.isPage(doc, 'matchesLive')) {
		container = doc.querySelector('.rtsSelected .liveTabText');
		if (!container) {
			// no match open
			return null;
		}
	}
	else {
		container = doc.querySelector('#mainBody h1');
	}

	if (container)
		return container.querySelector('.awayteam');

	/** @type {NodeListOf<HTMLAnchorElement>} */
	let teams = doc.querySelectorAll('.live-scoreboard-teamname');
	let [_home, away] = teams;

	return away;

};

/**
 * Get home team ID
 * @param  {document} doc
 * @return {number}
 */
Foxtrick.Pages.Match.getHomeTeamId = function(doc) {
	var team = this.getHomeTeam(doc);
	if (team) {
		if (team.href)
			return Foxtrick.util.id.getTeamIdFromUrl(team.href);

		// no owner, negative ID, no href

		let h2h = /** @type {HTMLAnchorElement} */
			(Foxtrick.getMBElement(doc, 'ucPostMatch_hypHeadToHead'));

		if (h2h && h2h.href) {
			let id = Foxtrick.getUrlParam(h2h.href, 'TeamID1');
			if (id)
				return Number(id);
		}
		let other = this.getAwayTeam(doc);
		if (other && other.href) {
			let otherId = Foxtrick.getUrlParam(other.href, 'TeamID');
			let ids = (Foxtrick.getUrlParam(other.href, 'BrowseIds') || '').split(',');
			if (otherId && ids.length == 2)
				return Number(Foxtrick.nth(i => i != otherId, ids));
		}
	}
	return null;
};

/**
 * Get away team ID
 * @param  {document} doc
 * @return {number}
 */
Foxtrick.Pages.Match.getAwayTeamId = function(doc) {
	var team = this.getAwayTeam(doc);
	if (team) {
		if (team.href)
			return Foxtrick.util.id.getTeamIdFromUrl(team.href);

		// no owner, negative ID, no href

		let h2h = /** @type {HTMLAnchorElement} */
			(Foxtrick.getMBElement(doc, 'ucPostMatch_hypHeadToHead'));

		if (h2h && h2h.href) {
			let id = Foxtrick.getUrlParam(h2h.href, 'TeamID2');
			if (id)
				return Number(id);
		}
		let other = this.getHomeTeam(doc);
		if (other && other.href) {
			let otherId = Foxtrick.getUrlParam(other.href, 'TeamID');
			let ids = (Foxtrick.getUrlParam(other.href, 'BrowseIds') || '').split(',');
			if (otherId && ids.length == 2)
				return Number(Foxtrick.nth(i => i != otherId, ids));
		}
	}
	return null;
};

/**
 * Get team ID belonging to user's team.
 *
 * Mostly suited for matchOrder page.
 * May be youth or NT team ID.
 * @param  {document} doc
 * @return {number}
 */
Foxtrick.Pages.Match.getMyTeamId = function(doc) {
	if (Foxtrick.isPage(doc, 'matchOrder')) {
		if (!this.isYouth(doc)) {
			// URL id is not really reliable: it might be completely wrong or missing
			// alas it is the only place to find NT team ID
			var urlId = Foxtrick.util.id.getTeamIdFromUrl(doc.location.href); // NT
			if (Foxtrick.util.id.isNTId(urlId))
				return urlId;
		}

		var crumbs = Foxtrick.Pages.All.getBreadCrumbs(doc);
		var crumbId = Foxtrick.util.id.getTeamIdFromUrl(crumbs[0].href);
		if (crumbId)
			return crumbId;
	}
	return Foxtrick.util.id.getOwnTeamId();
};

/**
 * Get home team name
 * @param  {document} doc
 * @return {string}
 */
Foxtrick.Pages.Match.getHomeTeamName = function(doc) {
	var team = this.getHomeTeam(doc);
	return team ? team.textContent : null;
};

/**
 * Get away team name
 * @param  {document} doc
 * @return {string}
 */
Foxtrick.Pages.Match.getAwayTeamName = function(doc) {
	var team = this.getAwayTeam(doc);
	return team ? team.textContent : null;
};

/**
 * Get the game result as an array [home, away]
 * @param  {document} doc
 * @return {number[]}        {Array.<number>}
 */
Foxtrick.Pages.Match.getResult = function(doc) {
	var isLive = Foxtrick.isPage(doc, 'matchesLive');
	var score;
	if (isLive) {
		score = doc.querySelector('.rtsSelected .liveTabScore');
		if (!score) {
			// no match open
			return null;
		}
	}
	else {
		score = doc.querySelector('#mainBody h1 [class="notByLine"]');
		if (!score) {
			// non-classic (Angular) match report: scoreboard above the pitch
			// is shown in all pitch views (overlay score is not)
			score = this.getNgScore(doc);
		}
	}
	var match = score.textContent.trim().match(/^(\d+) - (\d+)$/);
	var goals = Foxtrick.toArray(match).slice(1);
	var ret = goals.map(s => parseInt(s, 10));

	if (!isLive && Foxtrick.util.layout.isRtl(doc))
		ret.reverse();
	return ret;
};

/**
 * Test whether match has not started
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isPrematch = function(doc) {
	return this.getPreMatchPanel(doc) !== null;
};

/**
 * Test whether match report has advanced ratings
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.hasRatingsTabs = function(doc) {
	/** @type {HTMLElement} */
	var lineupTab = doc.querySelector('#mainBody .tab2');

	return !!(lineupTab && lineupTab.style.display != 'none');
};

/**
 * Test whether match report has a valid timeline
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.hasTimeline = function(doc) {
	var timeline = doc.getElementById('timeline');
	return timeline && !Foxtrick.hasClass(timeline, 'hidden');
};

/**
 * Get sourceSystem
 * @param  {document} doc
 * @return {string}
 */
Foxtrick.Pages.Match.getSourceSystem = function(doc) {
	var SourceSystem = 'Hattrick';
	var isYouth = this.isYouth(doc);
	var isHTOIntegrated = this.isHTOIntegrated(doc);
	if (isYouth)
		SourceSystem = 'Youth';
	if (isHTOIntegrated)
		SourceSystem = 'HTOIntegrated';
	return SourceSystem;
};

/**
 * Test whether it's a youth match
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isYouth = function(doc) {
	return /isYouth=true|SourceSystem=Youth/i.test(doc.location.search);
};

/**
 * Test whether it's an HTO match
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isHTOIntegrated = function(doc) {
	return /SourceSystem=HTOIntegrated/i.test(doc.location.search);
};

/**
 * Test whether it's an NT match
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isNT = function(doc) {
	var homeId = this.getHomeTeamId(doc);
	var awayId = this.getAwayTeamId(doc);
	return homeId && Foxtrick.util.id.isNTId(homeId) &&
		awayId && Foxtrick.util.id.isNTId(awayId) || false;
};

/**
 * Get match ID
 * @param  {document} doc
 * @return {number}
 */
Foxtrick.Pages.Match.getId = function(doc) {
	let url;
	if (Foxtrick.isPage(doc, 'matchesLive')) {
		/** @type {HTMLAnchorElement} */
		let link = doc.querySelector('.liveResult a');
		if (!link)
			return null;

		url = link.href;
	}
	else {
		url = doc.location.href;
	}
	return Foxtrick.util.id.getMatchIdFromUrl(url);
};

/**
 * Get match date object
 * @param  {document} doc
 * @return {Date}
 */
Foxtrick.Pages.Match.getDate = function(doc) {
	let date = doc.querySelector('.date');
	return Foxtrick.util.time.getDateFromText(date.textContent);
};

/**
 * Get the ArenaID where the match took place
 * @param  {document} doc
 * @return {number}       {?number}
 */
Foxtrick.Pages.Match.getArenaId = function(doc) {
	var arenaId = null;
	try {
		var matchReport = doc.getElementById('matchReport');

		/** @type {HTMLAnchorElement} */
		var arena = matchReport.querySelector('a[href^="/Club/Arena/"]');
		if (!arena)
			return null;
		arenaId = parseInt(Foxtrick.getUrlParam(arena.href, 'ArenaID'), 10);
	}
	catch (e) {
		Foxtrick.log(e);
	}
	return arenaId;
};

/**
 * Test whether match is in progress
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.inProgress = function(doc) {
	var matchStatus = Foxtrick.getMBElement(doc, 'lblMatchStatus');
	return matchStatus !== null && matchStatus.textContent.trim() !== '' ||
		!!doc.querySelector('img.matchHTLive');
};

/**
 * Test whether match is played in neutral grounds
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isNeutral = function(doc) {
	var neutralEvent = doc.querySelector('#matchReport span[data-eventtype^="26_"]');
	return neutralEvent !== null;
};

/**
 * Test whether match is a league match
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isLeague = function(doc) {
	var mainBody = doc.getElementById('mainBody');
	var isLeague = mainBody.getElementsByClassName('match-type-league').length > 0;
	return isLeague;
};

/**
 * Test whether match is a qualification match
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isQualification = function(doc) {
	var mainBody = doc.getElementById('mainBody');
	var isQualification = mainBody.getElementsByClassName('match-type-qualifications').length > 0;
	return isQualification;
};

/**
 * Test whether match is a cup match
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isCup = function(doc) {
	var mainBody = doc.getElementById('mainBody');
	var isCup = mainBody.getElementsByClassName('match-type-cup').length > 0;
	return isCup;
};

/**
 * Test whether match is a friendly match
 * @param  {document} doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isFriendly = function(doc) {
	var mainBody = doc.getElementById('mainBody');
	var isFriendly = mainBody.getElementsByClassName('match-type-friendly').length > 0;
	return isFriendly;
};

/**
 * Get ratings table
 * @param  {document} doc
 * @return {HTMLTableElement}
 */
Foxtrick.Pages.Match.getRatingsTable = function(doc) {
	return doc.querySelector('.teamMatchRatingsTable table');
};

/**
 * Test whether ratings table has indirect SP info
 * @param  {HTMLTableElement} ratingstable
 * @return {boolean}
 */
Foxtrick.Pages.Match.hasIndSetPieces = function(ratingstable) {
	// either iSP level link in that cell or for old matches tactic=no link
	return ratingstable.rows.length > 10 && ratingstable.rows[10].cells.length > 1 &&
		ratingstable.rows[10].cells[1].getElementsByTagName('a').length > 0;
};

/**
 * Test whether match is a walkover
 * @param  {HTMLTableElement} ratingstable
 * @return {boolean}
 */
Foxtrick.Pages.Match.isWalkOver = function(ratingstable) {
	try {
		// eslint-disable-next-line no-magic-numbers
		for (var i = 1; i <= 7; i++) {
			// eslint-disable-next-line no-magic-numbers
			for (var j = 3; j <= 4; j++) {
				var value = parseInt(ratingstable.rows[i].cells[j].textContent, 10);
				if (value > 0) { // no Walk-over
					return false;
				}
			}
		}
	}
	catch (e) {
		Foxtrick.log(e);
	}
	return true;
};

/**
 * Get ratings in floats for both teams.
 * Returns an array map where first Element is home team, away second:
 * {mf, rd, cd, ld, ra, ca, la}
 * @param  {HTMLTableElement} ratingstable
 * @return {object}                        Object.<string, Array.<number>>
 */
Foxtrick.Pages.Match.getRatingsByTeam = function(ratingstable) {
	var getRatingFromCell = function([row, col]) {
		let cell = ratingstable.rows[row].cells[col];
		return Foxtrick.Math.hsToFloat(cell.textContent);
	};
	var ratings = {};

	// rows 1-7 contain numeric data (columns 3-4) for both team ratings in this order:
	let order = ['mf', 'rd', 'cd', 'ld', 'ra', 'ca', 'la'];
	const HOME_IDX = 3, AWAY_IDX = 4;
	try {
		for (let i of Foxtrick.range(1, order.length + 1))
			ratings[order[i - 1]] = Foxtrick.map(getRatingFromCell, [[i, HOME_IDX], [i, AWAY_IDX]]);
	}
	catch (e) {
		Foxtrick.log(e);
	}
	return ratings;
};

/**
 * Get tactics level value from a tactics cell
 * @param  {HTMLTableCellElement} cell
 * @return {number}
 */
Foxtrick.Pages.Match.getTacticsLevelFromCell = function(cell) {
	let basevalue = 0;
	let tacticsLink = cell.querySelector('a');
	if (tacticsLink)
		basevalue = Foxtrick.util.id.getSkillLevelFromLink(tacticsLink.href);

	return basevalue;
};

/**
 * Get tactics type from a tactics cell.
 * Returns one of normal, pressing, ca, aim, aow, creatively, longshots
 * @param  {HTMLTableCellElement} cell
 * @return {string}
 */
Foxtrick.Pages.Match.getTacticsFromCell = function(cell) {
	let tactics = cell.textContent.trim();
	let lang = Foxtrick.Prefs.getString('htLanguage');

	try {
		let category = Foxtrick.L10n.htLanguagesJSON[lang].language.tactics;
		let subLevelValue = Foxtrick.nth(function(item) {
			return item.value == tactics;
		}, category).type;
		return subLevelValue || -1;
	}
	catch (e) {
		Foxtrick.log('getTacticsFromCell', e);
	}
	return null;
};

/**
 * Get tactics data for home and away teams
 * E. g. { tactics: ['aow', 'normal'], level: [15, 0] }
 * @param  {HTMLTableElement} ratingstable
 * @return {object}                        {tactics: Array.<string>, level: Array.<number>}
 */
Foxtrick.Pages.Match.getTacticsByTeam = function(ratingstable) {
	let tacticRow = 10, levelRow = 11;
	if (this.hasIndSetPieces(ratingstable)) {
		// eslint-disable-next-line no-magic-numbers
		tacticRow = 14;
		// eslint-disable-next-line no-magic-numbers
		levelRow = 15;
	}
	let tactics = [
		this.getTacticsFromCell(ratingstable.rows[tacticRow].cells[1]),
		this.getTacticsFromCell(ratingstable.rows[tacticRow].cells[2]),
	];
	let level = [
		parseInt(ratingstable.rows[levelRow].cells[3].textContent, 10) || 0,
		parseInt(ratingstable.rows[levelRow].cells[4].textContent, 10) || 0,
	];
	return { tactics, level };
};

/**
 * Get score element of the (non-classic) Angular match report, e. g. ' 3 - 2 '
 * @param  {document} doc
 * @return {Element}
 */
Foxtrick.Pages.Match.getNgScore = function(doc) {
	return doc.querySelector('.live-scoreboard-score:not([hidden])') ||
		doc.querySelector('.match-overlay-score p');
};

/**
 * Get ratings table of the (non-classic) Angular match report.
 * Sectors are in the first tbody; columns:
 * [label, -, home bar, home value, -, away bar, away value]
 * @param  {document} doc
 * @return {HTMLTableElement}
 */
Foxtrick.Pages.Match.getNgRatingsTable = function(doc) {
	return doc.querySelector('.postmatch-ratings table.htbox-table');
};

/**
 * Get a 0-based float rating from a ng ratings table row.
 * Values are 1-based denominations (e.g. 5.5), so 1 is subtracted
 * to match the output of getRatingsByTeam.
 * @param  {HTMLTableRowElement} row
 * @param  {number}              barIdx  cell index of the rating bar
 * @return {number}
 */
Foxtrick.Pages.Match.getNgRatingFromRow = function(row, barIdx) {
	let bar = row.cells[barIdx] && row.cells[barIdx].querySelector('ht-bar[level]');
	let value = bar ? parseFloat(bar.getAttribute('level')) : NaN;
	if (isNaN(value)) {
		let valueCell = row.cells[barIdx + 1];
		value = valueCell ? parseFloat(valueCell.textContent.trim().replace(',', '.')) : NaN;
	}
	return isNaN(value) || value <= 0 ? 0 : value - 1;
};

/**
 * Get ratings in floats for both teams from ng ratings table.
 * Same format as getRatingsByTeam: {mf, rd, cd, ld, ra, ca, la}
 * Returns null when the table is not fully rendered yet.
 * @param  {HTMLTableElement} table
 * @return {object}                  Object.<string, Array.<number>>
 */
Foxtrick.Pages.Match.getNgRatingsByTeam = function(table) {
	const HOME_BAR = 2, AWAY_BAR = 5;
	let order = ['mf', 'rd', 'cd', 'ld', 'ra', 'ca', 'la'];
	let rows = table.tBodies[0].rows;
	if (rows.length < order.length)
		return null;

	let ratings = {};
	order.forEach((key, i) => {
		ratings[key] = [
			this.getNgRatingFromRow(rows[i], HOME_BAR),
			this.getNgRatingFromRow(rows[i], AWAY_BAR),
		];
	});
	return ratings;
};

/**
 * Get ratings of the minute selected on the ng pitch timeline.
 * The ratings table shows match averages; the pitch (sector ratings view)
 * shows ratings for the selected minute as 7 duels (home vs away sector):
 * idx 0: rd vs la, 1: cd vs ca, 2: ld vs ra, 3: mf vs mf,
 * idx 4: ra vs ld, 5: ca vs cd, 6: la vs rd.
 * Returns null when not available.
 * Same format as getRatingsByTeam: {mf, rd, cd, ld, ra, ca, la}
 * @param  {document} doc
 * @return {object}       Object.<string, Array.<number>>
 */
Foxtrick.Pages.Match.getNgMinuteRatingsByTeam = function(doc) {
	const HOME = ['rd', 'cd', 'ld', 'mf', 'ra', 'ca', 'la'];
	const AWAY = ['la', 'ca', 'ra', 'mf', 'ld', 'cd', 'rd'];

	if (!doc.querySelector('ht-extended-timeline .timeline-item-main.active'))
		return null;

	let holder = doc.querySelector('.sectorRatings-values');
	if (!holder)
		return null;

	/**
	 * @param  {Element} el
	 * @return {number}
	 */
	let getValue = function(el) {
		let p = el && el.querySelector('.sectorRating-value');
		let value = p ? parseFloat(p.textContent.replace(/[()\s]/g, '').replace(',', '.')) : NaN;
		return isNaN(value) ? NaN : Math.max(value - 1, 0);
	};

	let ratings = { mf: [0, 0], rd: [0, 0], cd: [0, 0], ld: [0, 0], ra: [0, 0], ca: [0, 0], la: [0, 0] };
	for (let idx = 0; idx < HOME.length; idx++) {
		let sector = holder.querySelector(`[idx="${idx}"]`);
		if (!sector)
			return null;
		let home = getValue(sector.querySelector('.sectorRatings-home-value'));
		let away = getValue(sector.querySelector('.sectorRatings-away-value'));
		if (isNaN(home) || isNaN(away))
			return null;
		ratings[HOME[idx]][0] = home;
		ratings[AWAY[idx]][1] = away;
	}
	return ratings;
};

/**
 * Get ratings currently shown on ng match report:
 * selected minute from the pitch if available, match averages from table otherwise.
 * Returns null when neither is available.
 * @param  {document}         doc
 * @param  {HTMLTableElement} table
 * @return {object}                  Object.<string, Array.<number>>
 */
Foxtrick.Pages.Match.getNgCurrentRatingsByTeam = function(doc, table) {
	return this.getNgMinuteRatingsByTeam(doc) || this.getNgRatingsByTeam(table);
};

/**
 * Get tactics data for home and away teams from ng ratings table.
 * Same format as getTacticsByTeam: { tactics: ['aow', 'normal'], level: [15, 0] }
 * Tactics row is found by tactics name, tactics level row follows it.
 * @param  {HTMLTableElement} table
 * @return {object}                  {tactics: Array.<string>, level: Array.<number>}
 */
Foxtrick.Pages.Match.getNgTacticsByTeam = function(table) {
	// Find tactics row by matching its home value against HT tactics names.
	// Note: tactics level row has no ht-skill bar when neither team used a tactic,
	// so it cannot be used as an anchor.
	let lang = Foxtrick.Prefs.getString('htLanguage');
	let names = [];
	try {
		names = Foxtrick.L10n.htLanguagesJSON[lang].language.tactics.map(t => t.value);
	}
	catch (e) {
		Foxtrick.log('getNgTacticsByTeam', e);
	}

	let tacticRow = Foxtrick.nth(function(row) {
		let cell = row.cells[2];
		return !!cell && row.cells.length > 2 && names.indexOf(cell.textContent.trim()) !== -1;
	}, Foxtrick.toArray(table.rows));

	let levelRow = tacticRow ? tacticRow.nextElementSibling : null;
	if (!tacticRow || !levelRow)
		return { tactics: [null, null], level: [0, 0] };

	/** @param {number} idx */
	let getCell = function(idx) {
		// cells: [label, -, home(colspan 2), -, away(colspan 2)] or with bar+value
		// home is always cells[2], away is the cell after the next spacer
		let cells = Foxtrick.toArray(tacticRow.cells);
		return idx === 0 ? cells[2] : cells[cells.length - 1];
	};

	/** @param {boolean} away */
	let getLevel = function(away) {
		let cells = Foxtrick.toArray(levelRow.cells);
		let cell;
		if (away)
			cell = cells[cells.length - 1];
		else
			cell = cells[2] && cells[2].getAttribute('colspan') ? cells[2] : cells[3];
		return cell ? parseInt(cell.textContent, 10) || 0 : 0;
	};

	let tactics = [
		this.getTacticsFromCell(getCell(0)),
		this.getTacticsFromCell(getCell(1)),
	];
	let level = [getLevel(false), getLevel(true)];
	return { tactics, level };
};

// START NEW RATINGS UTILS

/**
 * Add a listener to changes on HT-Live page.
 * Calls callback(document) on mutation.
 * Cannot use subtree: true on the container because
 * change() would execute every second in FF.
 * This is because the match timer triggers childList changes in FF.
 * @param {document} doc
 * @param {Function} callback function(document)
 */
Foxtrick.Pages.Match.addLiveListener = function(doc, callback) {
	var safeCallback = function(doc) {
		try {
			callback(doc);
			return;
		}
		catch (e) {
			Foxtrick.log('Uncaught exception in callback', e);
		}
	};

	// start everything onLoad
	safeCallback(doc);
	var liveContainer = this.getLiveContainer(doc);
	if (liveContainer) {
		// this is the smallest container that contains overview OR match view
		Foxtrick.onChange(liveContainer, safeCallback, { subtree: false });
	}
};


/**
 * Add a listener to changes of tabId in HT-Live matches.
 * Calls callback(doc) on mutation.
 * Registers a chain of MOs to by-pass the Live timer.
 * Cannot use subtree: true on the container because
 * change() would execute every second in FF.
 * This is because the match timer triggers childList changes in FF.
 * @param {document} doc
 * @param {string}   tabId    Element to listen to
 * @param {Function} callback function(document)
 */
Foxtrick.Pages.Match.addLiveTabListener = function(doc, tabId, callback) {
	// ensure per-element observer registry exists
	if (!Foxtrick.Pages.Match._liveObservers)
		Foxtrick.Pages.Match._liveObservers = new WeakMap();

	var safeCallback = function(doc) {
		try {
			callback(doc);
			return;
		}
		catch (e) {
			Foxtrick.log('Uncaught exception in callback', e);
		}
	};
	var registerTab = function(doc) {
		safeCallback(doc);
		var target = doc.getElementById(tabId);
		if (target) {
			// found the right tab - only attach if we haven't already
			if (!Foxtrick.Pages.Match._liveObservers.has(target)) {
				var obs = Foxtrick.onChange(target, safeCallback);
				Foxtrick.Pages.Match._liveObservers.set(target, obs);
			}
		}
	};
	var registerMatch = function(doc) {
		registerTab(doc);
		var target = Foxtrick.getMBElement(doc, 'phLiveStatusPanel');
		if (target) {
			// found match view
			// only attach once per target
			if (!Foxtrick.Pages.Match._liveObservers.has(target)) {
				var obs = Foxtrick.onChange(target, registerTab, { subtree: false });
				Foxtrick.Pages.Match._liveObservers.set(target, obs);
			}
		}
	};

	// start everything onLoad
	registerMatch(doc);
	var liveContainer = this.getLiveContainer(doc);
	if (liveContainer) {
		// this is the smallest container that contains overview OR match view
		Foxtrick.onChange(liveContainer, registerMatch, { subtree: false });
	}
};

/**
 * Add a listener to changes of HT-Live overview.
 * Calls callback(overview) on mutation.
 * Cannot use subtree: true on the container because
 * change() would execute every second in FF.
 * This is because the match timer triggers childList changes in FF.
 * @param {document} doc
 * @param {Function} callback function(HTMLElement)
 */
Foxtrick.Pages.Match.addLiveOverviewListener = function(doc, callback) {
	var safeCallback = function(overview) {
		try {
			callback(overview);
			return;
		}
		catch (e) {
			Foxtrick.log('Uncaught exception in callback', e);
		}
	};

	var findOverview = function(doc) {
		var overview = Foxtrick.getMBElement(doc, 'repM');
		if (overview)
			safeCallback(overview);
	};

	// start everything onLoad
	findOverview(doc);
	var liveContainer = this.getLiveContainer(doc);
	if (liveContainer) {
		// this is the smallest container that contains overview OR match view
		Foxtrick.onChange(liveContainer, findOverview, { subtree: false });
	}
};


/**
 * Add a box to the sidebar on the right.
 * Returns the added box.
 * Modeled on Foxtrick.addBoxToSidebar.
 * 
 * @param  {document} doc
 * @param  {string}   title      the title of the box, will create one if inexists
 * @param  {Element}  content    HTML node of the content
 * @param  {number}   prec       precedence of the box, the smaller, the higher
 * @param  {boolean}  isExpander add expander icon and event to box header
 * @return {Element}             box to be added to
 */
Foxtrick.Pages.Match.addBoxToSidebar = function(doc, title, content, prec, isExpander) {
	if (this.isPrematch(doc)) {
		// redirect to old style in prematch
		return Foxtrick.addBoxToSidebar(doc, title, content, prec);
	}

	var sidebar = doc.getElementsByClassName('reportHighlights')[0];
	if (!sidebar)
		return null;

	// class of the box to add
	var boxClass = 'ft-newSidebarBox';

	// destination box
	var dest;

	// for some strange reason HTs do not wrap sidebar boxes in their own div
	// check for existing custom sidebar boxes only
	var boxes = sidebar.getElementsByClassName(boxClass);
	dest = Foxtrick.nth(function(box) {
		var h = box.querySelector('h4');
		return h.textContent == title;
	}, boxes);

	// create new box if old one doesn't exist
	if (!dest) {
		dest = doc.createElement('div');
		dest.className = boxClass;
		dest.setAttribute('x-precedence', String(prec));

		// boxHead
		var boxHead = doc.createElement('div');
		dest.appendChild(boxHead);

		if (isExpander) {
			Foxtrick.addClass(boxHead, 'ft-expander-unexpanded');
			Foxtrick.onClick(boxHead, () => {
				Foxtrick.toggleClass(boxHead, 'ft-expander-expanded');
				Foxtrick.toggleClass(boxHead, 'ft-expander-unexpanded');
			});
		}

		// header
		var header = doc.createElement('h4');
		header.className = 'rightHandBoxHeader';
		header.textContent = title;
		boxHead.appendChild(header);

		// boxBody
		var boxBody = doc.createElement('div');
		boxBody.className = 'rightHandBoxBody';
		dest.appendChild(boxBody);

		// append content to boxBody
		boxBody.appendChild(content);

		// now we insert the newly created box
		var inserted = false;

		// since HT structure does not fit us
		// we need to handle top and bottom boxes separately

		// list of top boxes
		var topBoxes = Foxtrick.filter(function(box) {
			return parseInt(box.getAttribute('x-precedence'), 10) <= 0;
		}, boxes);

		// list of buttom boxes
		var bottomBoxes = Foxtrick.filter(function(box) {
			return parseInt(box.getAttribute('x-precedence'), 10) > 0;
		}, boxes);
		var insertBox = function(box) {
			// precedence of current box
			var curPrec = parseInt(box.getAttribute('x-precedence'), 10) || 0;
			if (curPrec > prec) {
				box.parentNode.insertBefore(dest, box);
				return true;
			}
			return false;
		};

		if (prec <= 0) {
			if (topBoxes.length) {
				inserted = Foxtrick.any(insertBox, topBoxes);
				if (!inserted) {
					// insert after last top box
					let lastTopBox = topBoxes.pop();
					lastTopBox.parentNode.insertBefore(dest, lastTopBox.nextSibling);
				}
			}
			else {
				// first topBox, add up top
				sidebar.insertBefore(dest, sidebar.firstChild);
			}
			inserted = true;
		}
		else {
			inserted = Foxtrick.any(insertBox, bottomBoxes);
		}
		if (!inserted)
			sidebar.appendChild(dest);
	}

	// finally we add the content
	dest.getElementsByClassName('rightHandBoxBody')[0].appendChild(content);

	return dest;
};

/**
 * Modify player container in the lineup tab.
 * Calls func(playerDiv).
 * The right player is found with help of player links list.
 * @param  {number}                        playerId
 * @param  {function(HTMLElement):void} func     function(Element)
 * @param  {ArrayLike<HTMLAnchorElement>}  links
 */
Foxtrick.Pages.Match.modPlayerDiv = function(playerId, func, links) {
	if (!playerId)
		return;

	var link = Foxtrick.nth(function(link) {
		return link.href.includes(String(playerId));
	}, links);

	if (link && typeof func == 'function') {
		let div = link.parentElement.parentElement;
		func(div);
	}
};

/**
 * Make the player avatar and append it to shirtDiv
 * @param  {Element} shirtDiv
 * @param  {Element} avatarXml
 * @param  {number} scale
 */
Foxtrick.Pages.Match.makeAvatar = function(shirtDiv, avatarXml, scale) {
	var doc = shirtDiv.ownerDocument;

	/* eslint-disable no-magic-numbers */
	var sizes = {
		kits: [92, 123],
		bodies: [92, 123],
		faces: [92, 123],
		eyes: [60, 60],
		mouths: [50, 50],
		goatees: [70, 70],
		noses: [70, 70],
		hair: [92, 123],
		necks: [92, 123],
		// backgrounds: [0, 0], // don't show
		// misc: [0, 0], // don't show (eg cards)
	};
	var sizesOld = {
		faces: [47, 49],
		eyes: [47, 49],
		mouths: [47, 49],
		noses: [47, 49],
		hair: [47, 49],
		// backgrounds: [0, 0], // don't show
		// misc: [0, 0], // don't show (eg cards)
	};
	/* eslint-enable no-magic-numbers */

	const oldFaces = Foxtrick.Prefs.isModuleEnabled('OldStyleFace');
	const FACTOR = oldFaces ? 1 : scale;
	const SZ = oldFaces ? sizesOld : sizes;

	let xml = /** @type {CHPPXML} */ (avatarXml.ownerDocument);
	if (!xml) {
		Foxtrick.log(new Error('avatarXml is detached'));
		return;
	}
	let layers = avatarXml.getElementsByTagName('Layer');
	for (let layer of layers) {
		let src = xml.text('Image', layer);
		let bodypart;
		let foundBodypart = false;
		
		for (bodypart in SZ) {
			if (src.search(bodypart) != -1) {
				foundBodypart = true;
				break;
			}
		}
		if (!foundBodypart)
			continue;

		if (Foxtrick.Prefs.isModuleOptionEnabled('OriginalFace', 'ColouredYouth'))
			src = src.replace(/y_/, '');

		// use protocol agnostic URLs
		src = src.replace(/^https?:/, '');

		let img = doc.createElement('img');
		img.src = src;

		/** @type {number[]} */
		let sizes = SZ[bodypart];
		let [width, height] = [0, 0];
		if (oldFaces) {
			[width, height] = sizes.map(s => Math.round(s / FACTOR));
		} else {
			[width, height] = img.naturalWidth != 0 ?
				[Math.round(img.naturalWidth / FACTOR), Math.round(img.naturalHeight / FACTOR)]
				: sizes.map(s => Math.round(s / FACTOR));
		}

		let styleString = '';
		if (!oldFaces) {
			let x = Math.round(parseInt(layer.getAttribute('x'), 10) / FACTOR);
			let y = Math.round(parseInt(layer.getAttribute('y'), 10) / FACTOR);
			styleString = 'top:' + y + 'px;left:' + x + 'px;position:absolute;';
		}

		img.setAttribute('style', styleString);
		img.width = width;
		img.height = height;
		shirtDiv.appendChild(img);
	}
};

/**
 * @typedef HTMatchReportPlayerData
 * @prop {number} PlayerId
 * @prop {number} SourcePlayerId
 * @prop {number} ShirtNumber
 * @prop {string} FirstName
 * @prop {string} LastName
 * @prop {string} NickName
 * @prop {string} ChartRatings JSON.strinfify([minute, stars][][])
 */

/**
 * Parse and return playerData object used by HT lineup utils.
 * Produces a list of player objects:
 * {ChartRatings, FirstName, LastName, NickName, PlayerId, ShirtNumber, SourcePlayerId}
 * @param  {document} doc
 * @return {HTMatchReportPlayerData[]} Array.<object>
 */
Foxtrick.Pages.Match.parsePlayerData = function(doc) {
	var playerData = null;
	try {
		var json = doc.querySelector('#matchdata [id$="lblPlayerData"]').textContent;
		playerData = /** @type {HTMatchReportPlayerData[]} */ (JSON.parse(json));
	}
	catch (e) {
		Foxtrick.log(new Error('FAILED to parse player JSON: ' + e));
	}
	return playerData;
};

/**
 * Get timeline data as an array of {min, sec}.
 * Each minute/event has input.hidden[id$="_time"][value="min.sec"]
 * @param  {document} doc
 * @return {{min: number, sec: number}[]}
 */
Foxtrick.Pages.Match.getTimeline = function(doc) {
	/** @type {NodeListOf<HTMLInputElement>} */
	let inputs = doc.querySelectorAll('input[id$="_time"]');
	let timeline = Foxtrick.map(function(el) {
		let time = el.value;
		return {
			min: parseInt(String(time.match(/^\d+/)), 10),
			sec: parseInt(String(time.match(/\d+$/)), 10),
		};
	}, inputs);

	timeline.unshift({ min: -1, sec: 0 });
	return timeline;
};

/**
 * @typedef HTMatchReportRatingPlayer
 * @prop {number} PlayerId
 * @prop {number} ftIdx] our expando
 * @prop {number} FromMin
 * @prop {number} ToMin
 * @prop {number} PositionID
 * @prop {number} PositionBehaviour
 * @prop {number} Stars
 * @prop {number} Stamina
 * @prop {number} InjuryLevel
 * @prop {number} Cards
 * @prop {boolean} IsCaptain
 * @prop {boolean} IsKicker
 */

/**
 * @typedef MatchEventRatings
 * @prop {HTMatchReportRatingPlayer[]} players
 * @prop {HTMLInputElement} source
 */

/**
 * Get team ratings event by event.
 * Each minute has input.hidden[id$="_playerRatingsHome"][value="jsonArray"]
 * Returns an array of {players, source}.
 * Where source is the input Element
 * and players is an array of Player objects
 * { Cards: 0,	FromMin: -1, InjuryLevel: 0, IsCaptain: false,
 * 	IsKicker: false, PlayerId: 360991810, PositionBehaviour: 0,
 * 	PositionID: 100, Stamina: 1, Stars: 3, ToMin: 90 }
 * @param  {document} doc
 * @param  {boolean}  isHome
 * @return {MatchEventRatings[]} Array.<{players: Array.<object>, source: HTMLInputElement}>
 */
Foxtrick.Pages.Match.getTeamRatingsByEvent = function(doc, isHome) {
	/** @type {NodeListOf<HTMLInputElement>} */
	let playerRatings =
		doc.querySelectorAll(`input[id$="_playerRatings${isHome ? 'Home' : 'Away'}"]`);

	let playerRatingsByEvent = Foxtrick.map(function(ratings) {
		let players = /** @type {HTMatchReportRatingPlayer[]} */ (JSON.parse(ratings.value));
		return { players, source: ratings };
	}, playerRatings);

	// keep playerRatingsByEvent[i].source as a pointer to the input
	// so that we know where to save
	return playerRatingsByEvent;
};

/**
 * Get event indices event by event.
 * doc.querySelectorAll('input[id$="_eventIndex"]') points to the report tab.
 * Returns an array of {eventIdx, idx}.
 * Where eventIdx is the event index in the report (xml),
 * used to match highlights (#matchEventIndex_ + eventIdx).
 * 5 minute updates have index=0, no event.
 * While idx is the timeline index (starts at average, includes 5 minute updates)
 * @param  {document} doc
 * @return {{ eventIdx: number, idx: number }[]}
 */
Foxtrick.Pages.Match.getEventIndicesByEvent = function(doc) {
	/** @type {NodeListOf<HTMLInputElement>} */
	let eventIndices = doc.querySelectorAll('input[id$="_eventIndex"]');

	let eventIndexByEvent = Foxtrick.map(function(index) {
		return { eventIdx: parseInt(index.value, 10), idx: -1 };
	}, eventIndices);
	eventIndexByEvent.unshift({ eventIdx: -1, idx: 0 }); // timeline average

	Foxtrick.forEach(function(evnt, i) {
		evnt.idx = i;
	}, eventIndexByEvent);
	return eventIndexByEvent;
};

/**
 * Get event types event by event.
 * Returns an array of {type, idx}.
 * Where type is event type ID;
 * Where idx is the timeline index (starts at average, includes 5 minute updates).
 * @param  {document} doc
 * @return {{ type: number, idx: number }[]}
 */
Foxtrick.Pages.Match.getEventTypesByEvent = function(doc) {
	/** @type {NodeListOf<HTMLInputElement>} */
	let timelineEvents = doc.querySelectorAll('input[id$="_timelineEventType"]');

	let tEventTypeByEvent = Foxtrick.map(function(evTypeEl) {
		return { type: parseInt(evTypeEl.value, 10), idx: -1 };
	}, timelineEvents);
	tEventTypeByEvent.unshift({ type: -1, idx: 0 }); // timeline average

	Foxtrick.forEach(function(evnt, i) {
		evnt.idx = i;
	}, tEventTypeByEvent);
	return tEventTypeByEvent;
};

/**
 * Test whether this is the new HT-Live view
 * @param  {document}  doc
 * @return {boolean}
 */
Foxtrick.Pages.Match.isNewLive = function(doc) {
	return !!doc.getElementById('ngLive');
};

/**
 * Get the smallest OLD HT-Live container that includes
 * both the single match view and the match list view
 * @param  {document} doc
 * @return {Element}
 */
Foxtrick.Pages.Match.getLiveContainer = function(doc) {
	return Foxtrick.getMBElement(doc, 'UpdatePanelMatch');
};

/**
 * Get the pre-match panel that contains tabs for Head-To-Head,
 * stadium, fans, referee info, etc
 * @param  {document} doc
 * @return {Element}
 */
Foxtrick.Pages.Match.getPreMatchPanel = function(doc) {
	return Foxtrick.getMBElement(doc, 'pnlPreMatch') || doc.querySelector('.match-h2h');
};

/**
 * Get the pre-match container with team summary (coach, fans, etc)
 * @param  {document} doc
 * @return {Element}
 */
Foxtrick.Pages.Match.getPreMatchSummary = function(doc) {
	return Foxtrick.getMBElement(doc, 'pnlTeamInfo') || doc.querySelector('.match-h2h');
};

/**
 * Get the arena flash container
 * @param  {document} doc
 * @return {Element}
 */
Foxtrick.Pages.Match.getArenaContainer = function(doc) {
	return Foxtrick.getMBElement(doc, 'pnlArenaFlash');
};

/**
 * Get tabs from the match report
 * @param  {document} doc
 * @return {Element}
 */
Foxtrick.Pages.Match.getReportTabs = function(doc) {
	return Foxtrick.getMBElement(doc, 'ucMatchTabs_ulTabs');
};
