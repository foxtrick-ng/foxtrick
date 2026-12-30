'use strict';

/**
 * FoxtrickLineupShortcut (Add a direct shortcut to lineup in player detail page)
 * @author taised, ryanli
 */

Foxtrick.modules['LineupShortcut'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['playerDetails', 'statsBestGames', 'youthPlayerDetails'],

	run: function(doc) {
		if (Foxtrick.isPage(doc, 'playerDetails'))
			this._Analyze_Player_Page(doc);
		else if (Foxtrick.isPage(doc, 'youthPlayerDetails'))
			this._Analyze_Youth_Player_Page(doc);
		else if (Foxtrick.isPage(doc, 'statsBestGames'))
			this._Analyze_Stat_Page(doc);
	},

	change: function(doc) {
		if (doc.getElementsByClassName('ft-lineup-cell').length > 0)
			return;
		if (Foxtrick.isPage(doc, 'statsBestGames'))
			this._Analyze_Stat_Page(doc);
	},

	/** @param {document} doc */
	// eslint-disable-next-line complexity
	_Analyze_Player_Page: function(doc) {
		if (Foxtrick.Pages.Player.wasFired(doc))
			return;

		// to get match history table
		var mainBody = doc.getElementById('mainBody');
		var boxes = Array.from(mainBody.querySelectorAll('.mainBox'));
		boxes = Foxtrick.filter(function(n) {
			return n.id != 'trainingDetails' && n.id != 'transferHistory';
		}, boxes);

		var matchHistory = Foxtrick.nth(function(b) {
			return !!b.querySelector('.date') && /\(\d+'\)/.test(b.textContent) &&
				!!b.querySelector('a[href^="/Club/Matches/Match.aspx?"i]');
		}, boxes);
		if (!matchHistory)
			return;

		var matchTable = matchHistory.querySelector('table');
		if (!matchTable)
			return;

		// get player ID from top of the page:
		var playerId = Foxtrick.Pages.All.getId(doc);
		var teamName = Foxtrick.Pages.All.getTeamName(doc);

		// get leagueId for ntName and u20Name
		var leagueId = Foxtrick.Pages.Player.getNationalityId(doc);
		var league, ntName, ntId, u21Name, u21Id;
		if (leagueId) {
			league = Foxtrick.XMLData.League[leagueId];
			if (league) {
				ntId = league.NationalTeamId;
				u21Id = league.U20TeamId; // NOTE: property remains != U21
				ntName = Foxtrick.XMLData.getNTNameByLeagueId(leagueId);
				u21Name = 'U21 ' + ntName;
			}
			else {
				Foxtrick.log(new Error(`League ${leagueId} missing!`));
				leagueId = null;
			}
		}

		var isLegacy = Foxtrick.Pages.All.isLegacy(doc);

		/** @type {{row: HTMLTableRowElement, matchId: number, sourceSystem: string, fullNames: string[]}[]} */
		var otherTeamRows = [];

		var hasTransfer = false;
		for (var i = 0; i < matchTable.rows.length; i++) {
			var row = matchTable.rows[i];
			var link = row.cells[1] && row.cells[1].querySelector('a');
			if (!link)
				continue;

			var teamId = Foxtrick.util.id.getTeamIdFromUrl(link.href);
			var matchId = Foxtrick.util.id.getMatchIdFromUrl(link.href);
			var sourceSystem = Foxtrick.getUrlParam(link.href, 'SourceSystem') || 'Hattrick';
			link.href += '&HighlightPlayerID=' + playerId;

			// FIXME: this is bound to break
			// find out home/away team names
			//
			// textContent uses trimmed team names
			//
			// \u00a0 is no-break space (entity &nbsp;)
			// helps distinguishing from hyphens in team names
			var textTeams = link.textContent.split(/\u00a0-\u00a0/);

			// title is `${HomeTeam} - ${AwayTeam}`
			const SEPARATOR = ' - ';
			var titleText = link.title.replace(/\u00a0/g, ' ');
			var homeIdx = titleText.indexOf(textTeams[0]);

			// home team name may contain the away team name, e.g. 'Ajax Fans - Ajax'
			var homeEnd = homeIdx + textTeams[0].length;
			var awayIdx = titleText.indexOf(SEPARATOR + textTeams[1], homeEnd);
			if (awayIdx > -1)
				awayIdx += SEPARATOR.length;
			else
				awayIdx = titleText.indexOf(textTeams[1], homeEnd);

			var fullNames = [
				// eslint-disable-next-line no-magic-numbers
				titleText.slice(homeIdx, awayIdx - 3).trim(), // skipping the hyphen
				titleText.slice(awayIdx).trim(),
			];

			var hasMatch = false;

			// HT keeps the team name from the day of the match,
			// so a renamed national team is recognized by its opponent
			var oldNtType = null;
			if (leagueId && sourceSystem.toLowerCase() === 'htointegrated')
				oldNtType = this._Get_NT_Type(fullNames);

			var opts;
			if (Foxtrick.has(fullNames, teamName)) {
				if (!hasTransfer) {
					opts = {
						type: 'normal',
						matchId: matchId,
						sourceSystem: sourceSystem,
						playerId: playerId,
						teamId: teamId,
					};
					this._Add_Lineup_Link(doc, row, opts);
					hasMatch = true;
				}
			}
			else if (leagueId && Foxtrick.has(fullNames, ntName)) {
				opts = {
					type: 'NT',
					matchId: matchId,
					playerId: playerId,
					teamId: ntId,
				};
				this._Add_Lineup_Link(doc, row, opts);
				hasMatch = true;
			}
			else if (leagueId && Foxtrick.has(fullNames, u21Name)) {
				opts = {
					type: 'U21',
					matchId: matchId,
					playerId: playerId,
					teamId: u21Id,
				};
				this._Add_Lineup_Link(doc, row, opts);
				hasMatch = true;
			}
			else if (oldNtType) {
				opts = {
					type: oldNtType,
					matchId: matchId,
					playerId: playerId,
					teamId: oldNtType === 'NT' ? ntId : u21Id,
				};
				this._Add_Lineup_Link(doc, row, opts);
				hasMatch = true;
			}
			if (!hasMatch) {
				hasTransfer = true;

				// legacy (classic) view only: matches of other teams
				// are linked once their team ids are resolved
				if (isLegacy)
					otherTeamRows.push({ row, matchId, sourceSystem, fullNames });
			}
		}

		if (otherTeamRows.length)
			this._Add_Other_Team_Links(doc, otherTeamRows, playerId, teamName);
	},

	/**
	 * Get the national team type of a match from its team names.
	 *
	 * @param  {string[]} fullNames
	 * @return {string}             NT|U21 or null if neither team is a known national team
	 */
	_Get_NT_Type: function(fullNames) {
		const U21_PREFIX = 'U21 ';
		let teams = Foxtrick.XMLData.nationalTeamsJSON.HattrickData.NationalTeams;
		let ntNames = Foxtrick.map(team => team.NationalTeamName, teams);

		for (let name of fullNames) {
			if (Foxtrick.has(ntNames, name))
				return 'NT';
			if (name.startsWith(U21_PREFIX) && Foxtrick.has(ntNames, name.slice(U21_PREFIX.length)))
				return 'U21';
		}
		return null;
	},

	/**
	 * Add lineup links for matches played for other (previous) teams.
	 *
	 * Team ids are resolved by team name from the player's transfer history (CHPP).
	 * If a team cannot be resolved unambiguously, the link is added without TeamId.
	 *
	 * @param {document} doc
	 * @param {{row: HTMLTableRowElement, matchId: number, sourceSystem: string, fullNames: string[]}[]} rows
	 * @param {number} playerId
	 * @param {string} teamName current team name
	 */
	_Add_Other_Team_Links: function(doc, rows, playerId, teamName) {
		const module = this;

		/** @type {CHPPParams} */
		const args = [
			['file', 'transfersplayer'],
			['version', '1.1'],
			['playerId', playerId],
		];
		Foxtrick.util.api.retrieve(doc, args, { cache: 'session' }, (xml, errorText) => {
			/** @type {Map<string, number>} team name -> team id, NaN if ambiguous */
			const teams = new Map();

			if (xml && !errorText) {
				const addTeam = (/** @type {string} */ name, /** @type {number} */ id) => {
					if (!name || !id)
						return;

					if (teams.has(name) && teams.get(name) !== id)
						teams.set(name, NaN);
					else
						teams.set(name, id);
				};

				for (const transfer of xml.getElementsByTagName('Transfer')) {
					addTeam(xml.text('BuyerTeamName', transfer), xml.num('BuyerTeamID', transfer));
					addTeam(xml.text('SellerTeamName', transfer), xml.num('SellerTeamID', transfer));
				}
			}

			for (const { row, matchId, sourceSystem, fullNames } of rows) {
				const candidates = fullNames.filter(name => name !== teamName && teams.has(name));

				/** @type {{type: string, matchId: number, sourceSystem: string, playerId: number, teamId?: number}} */
				const opts = { type: 'normal', matchId, sourceSystem, playerId };
				if (candidates.length === 1) {
					const teamId = teams.get(candidates[0]);
					if (teamId)
						opts.teamId = teamId;
				}

				module._Add_Lineup_Link(doc, row, opts);
			}
		});
	},

	_Analyze_Stat_Page: function(doc) {
		let teamInput = Foxtrick.getMBElement(doc, 'ddlPreviousClubs').value;
		var teamId = parseInt(teamInput, 10) || 0;
		// Now getting playerId from top of the page:
		var playerId = Foxtrick.Pages.All.getId(doc);
		var lineuplabel = Foxtrick.L10n.getString('LineupShortcut.lineup');
		var panel = Foxtrick.getMBElement(doc, 'UpdatePanel1');
		var matchtable = panel.getElementsByTagName('table')[0];
		// matchtable is `not present if the player hasn't played for a team
		if (!matchtable)
			return;
		var checktables = matchtable.getElementsByClassName('ft_lineupheader');
		if (checktables.length === 0) {
			// adding lineup to header row
			var newhead = Foxtrick.createFeaturedElement(doc, this, 'th');
			newhead.className = 'ft_lineupheader';
			newhead.textContent = lineuplabel;
			matchtable.rows[0].appendChild(newhead);
			// We start from second row because first is header
			for (var i = 1; i < matchtable.rows.length; i++) {
				var row = matchtable.rows[i];
				var link = row.cells[1].getElementsByTagName('a')[0];
				var matchId = Foxtrick.util.id.getMatchIdFromUrl(link.href);
				var opts = {
					type: 'normal',
					matchId: matchId,
					playerId: playerId,
					teamId: teamId,
				};
				this._Add_Lineup_Link(doc, row, opts);
			}
		}
	},

	/**
	 * {type: NT|U21|Youth|normal, matchId, teamId, playerId, youthTeamId: number}
	 * teamId is optional: when undefined, TeamId is omitted from the link
	 * sourceSystem is optional: only used for type normal, defaults to Hattrick
	 * @param {document}            doc
	 * @param {HTMLTableRowElement} row
	 * @param {object}              opts {type: NT|U21|Youth|normal,
	 *                                    matchId, teamId?, playerId, youthTeamId: number,
	 *                                    sourceSystem?: string}
	 */
	_Add_Lineup_Link: function(doc, row, opts) {
		//the link is: /Club/Matches/MatchLineup.aspx?MatchID=<opts.matchId>&TeamID=<opts.teamId>
		//the new link:
		// /Club/Matches/Match.aspx?matchID=<opts.matchId>&SourceSystem=<sourcesystem>&TeamId=<opts.teamId>
		// &HighlightPlayerID=<opts.playerId>#tab2
		var cell = Foxtrick.insertFeaturedCell(row, this, -1); // append as the last cell
		cell.className = 'ft-lineup-cell';
		var url = '/Club/Matches/Match.aspx?matchID=' + opts.matchId +
			(typeof opts.teamId == 'undefined' ? '' : '&TeamId=' + opts.teamId) +
			'&HighlightPlayerID=' + opts.playerId;
		var link = Foxtrick.createFeaturedElement(doc, this, 'a');
		switch (opts.type) {
		    case 'youth':
			    link.href = url + '&YouthTeamId=' + opts.youthTeamId + '&SourceSystem=Youth#tab2';
			    break;
		    case 'NT':
		    case 'U21':
			    link.href = url + '&SourceSystem=HTOIntegrated#tab2';
			    break;
		    default:
			    link.href = url + '&SourceSystem=' + (opts.sourceSystem || 'Hattrick') + '#tab2';
			    break;
		}
		var src = '';
		if (opts.type == 'NT')
			src = 'formation.nt.png';
		else if (opts.type == 'U21')
			src = 'formation.u20.png'; // NOTE: remains != U21
		else
			src = 'formation.png';
		Foxtrick.addImage(doc, link, { src: Foxtrick.InternalPath + 'resources/img/' + src });
		cell.appendChild(link);
	},

	/** @param {document} doc */
	_Analyze_Youth_Player_Page: function(doc) {
		let mainBody = doc.getElementById('mainBody');
		let q = 'a[href^="/Club/Matches/Match."i][href*="MatchId="i][href*="SourceSystem=Youth"i]';
		let links = mainBody.querySelectorAll(q);
		if (!links.length) {
			// has not played
			return;
		}

		let byline = doc.querySelector('.byline');
		if (!byline || !byline.textContent.trim())
			return;

		// skip links inside dates
		let tables = Foxtrick.map(l => !l.closest('.date') && l.closest('table'), links);
		let mTables = new Set(tables.filter(Boolean));
		let withDates = Foxtrick.filter(t => !!t.querySelector('.date'), mTables);
		let [matchTable] = withDates;
		switch (withDates.length) {
			case 0:
				throw new Error('Matchtable not found');
			case 1:
				break;
			default:
				Foxtrick.log(new Error(`Found ${withDates.length} tables`));
		}

		let youthTeamId = Foxtrick.Pages.All.getTeamIdFromBC(doc);
		let teamId = Foxtrick.Pages.All.getTeamId(doc);
		let playerId = Foxtrick.Pages.All.getId(doc);
		for (let row of matchTable.rows) {
			let cell = row.cells[1];
			if (!cell)
				continue;

			let link = cell.querySelector('a');
			if (!link)
				continue;

			// fix matchlink
			link.href += '&YouthTeamId=' + youthTeamId + '&HighlightPlayerID=' + playerId;
			let matchId = Foxtrick.util.id.getMatchIdFromUrl(link.href);
			let opts = {
				type: 'youth',
				matchId: matchId,
				playerId: playerId,
				teamId: teamId,
				youthTeamId: youthTeamId,
			};
			this._Add_Lineup_Link(doc, row, opts);
		}
	},
};
