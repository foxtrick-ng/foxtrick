/**
 * copy-bb-ad.js
 * Copies finances, leage stats or league table (in BB code) to the clipboard
 * @author merfis
 */

'use strict';

Foxtrick.modules.CopyBBAd = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['finances', 'statsSeries', 'series', 'youthSeries'],
	OPTIONS: ['CopyTableAd', 'CopyFinancesAd', 'CopyLeagueStatsAd'],
	CSS: Foxtrick.InternalPath + 'resources/css/copy-bb-ad.css',

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		if ((Foxtrick.isPage(doc, 'series') || Foxtrick.isPage(doc, 'youthSeries')) &&
			Foxtrick.Prefs.isModuleOptionEnabled(module, 'CopyTableAd'))
			module.runSeries(doc);
		else if (Foxtrick.isPage(doc, 'finances') &&
			Foxtrick.Prefs.isModuleOptionEnabled(module, 'CopyFinancesAd'))
			module.runFinances(doc);
		else if (Foxtrick.isPage(doc, 'statsSeries') &&
			Foxtrick.Prefs.isModuleOptionEnabled(module, 'CopyLeagueStatsAd'))
			module.runStatsSeries(doc);
	},

	/**
	 * Tell the user that nothing has been copied
	 * @param {document} doc
	 * @param {string}   option option name, used as l10n prefix
	 */
	showError: function(doc, option) {
		let l10nCopy = Foxtrick.L10n.getString(option + '.copy');
		let l10nError = Foxtrick.L10n.getString('status.error');
		Foxtrick.util.note.add(doc, `${l10nCopy}: ${l10nError}`, 'ft-tableAd-copy-note');
	},

	/** @param {document} doc */
	runSeries: function(doc) {
		const module = this;

		var button = Foxtrick.util.copyButton.add(doc, Foxtrick.L10n.getString('CopyTableAd.copy'));
		if (button) {
			Foxtrick.addClass(button, 'ft-copy-bb-ad');
			Foxtrick.onClick(button, module.copyTableAd);
		}
	},

	/** @type {Listener<HTMLAnchorElement, MouseEvent>} */
	copyTableAd: function(ev) {
		const module = Foxtrick.modules.CopyBBAd;
		const doc = this.ownerDocument;

		try {
			var leagueTable = Foxtrick.Pages.Series.getTable(doc);
			if (!leagueTable) {
				Foxtrick.log('CopyTableAd: league table not found');
				module.showError(doc, 'CopyTableAd');
				return;
			}

			const TEAM_NAME_LIMIT = 30;
			const STATS_SIMPLE = 4;
			const STATS_EXTENDED = 8;
			const YOUTH_TEAM_CELL = 2;
			const YOUTH_FIRST_STAT_CELL = 3;

			// youth table has no HT classes, senior table is read by classes
			var isYouth = Foxtrick.isPage(doc, 'youthSeries');

			/**
			 * Read position, team name and stats from a table row
			 * @param  {HTMLTableRowElement} row
			 * @return {{pos: string, team: string, stats: string[]}}
			 */
			var parseRow = function(row) {
				let cells = [...row.cells];
				let team, stats;
				if (isYouth) {
					team = cells[YOUTH_TEAM_CELL];
					stats = cells.slice(YOUTH_FIRST_STAT_CELL);
				}
				else {
					// header cell uses a misspelled class name
					team = row.querySelector('.league-table-team-name, .leage-table-team-name');

					// first fixed column is the cup column, stats follow it
					let cup = row.querySelector('.league-table-fixed-column');
					stats = cup ? cells.slice(cells.indexOf(cup) + 1) : [];
					stats = stats.filter(cell => !cell.classList.contains('series-table-last-5'));
				}
				if (!team || (stats.length != STATS_SIMPLE && stats.length != STATS_EXTENDED))
					return null;

				// position cell may contain status text, keep the number only
				let pos = cells[0] ? cells[0].textContent.trim().match(/^\d+\.?/) : null;

				return {
					pos: pos ? pos[0] : '',
					team: team.textContent.trim().slice(0, TEAM_NAME_LIMIT),
					stats: stats.map(cell => cell.textContent.trim()),
				};
			};

			// youth table has an additional row for some reason
			let rows = [...leagueTable.rows];
			if (isYouth)
				rows.pop();

			let parsed = rows.map(parseRow);
			let statCount = parsed.length && parsed[0] ? parsed[0].stats.length : 0;
			if (!statCount || parsed.some(r => !r || r.stats.length != statCount)) {
				Foxtrick.log('CopyTableAd: unknown league table layout');
				module.showError(doc, 'CopyTableAd');
				return;
			}

			var ad = '[table]\n';
			for (let r of parsed) {
				ad += '[tr]\n';
				ad += '[td]' + r.pos + '[/td]\n';
				ad += '[td]' + r.team + '[/td]\n';
				for (let stat of r.stats)
					ad += '[td][right] ' + stat + ' [/right][/td]\n';

				ad += '[/tr]\n';
			}
			ad += '[/table]\n';

			Foxtrick.copy(doc, ad);

			let l10nCopied = Foxtrick.L10n.getString('CopyTableAd.copied');
			Foxtrick.util.note.add(doc, l10nCopied, 'ft-tableAd-copy-note');

		}
		catch (e) {
			Foxtrick.log('CopyTableAd', e);
			module.showError(doc, 'CopyTableAd');
		}

	},

	/** @param {document} doc */
	runStatsSeries: function(doc) {
		const module = this;

		/** @param {string} type */
		// eslint-disable-next-line complexity
		var copyLeagueStatsAd = function(type) {
			try {
				var allStats = type == 'all';
				var maxStats = type == 'max';
				var avgStats = type == 'avg';

				// array with ratings tables
				// position 0 is for ratings
				// position 1 is for stars
				var ad = '';

				/** @type {NodeListOf<HTMLTableElement>} */
				var ratingsTables = doc.querySelectorAll('#mainBody table');
				if (!ratingsTables.length) {
					Foxtrick.log('CopyLeagueStatsAd: no tables found');
					module.showError(doc, 'CopyLeagueStatsAd');
					return;
				}

				for (let [k, table] of [...ratingsTables].entries()) {

					switch (k) {
						case 0:
							ad += Foxtrick.L10n.getString('CopyLeagueStatsAd.topteamsrating');
							break;
						case 1:
							ad += Foxtrick.L10n.getString('CopyLeagueStatsAd.topteamsstars');
							break;
						default:
							Foxtrick.log('WARNING: unhandled case');
							break;
					}

					if (allStats)
						ad += ' (' + Foxtrick.L10n.getString('CopyLeagueStatsAd.allstats') + ')';
					else if (maxStats)
						ad += ' (' + Foxtrick.L10n.getString('CopyLeagueStatsAd.maxstats') + ')';
					else
						ad += ' (' + Foxtrick.L10n.getString('CopyLeagueStatsAd.avgstats') + ')';

					ad += '\n[table]\n';

					for (let [i, row] of [...table.rows].entries()) {
						ad += '[tr]\n';

						for (let [j, cell] of [...row.cells].entries()) {
							let texts = [...cell.querySelectorAll('span')].map(s => s.textContent);

							// the first row is the header row, so just copy its contents
							if (i == 0)
								ad += '[td]' + cell.textContent + '[/td]\n';
							else if (j == 0 || j == 1)
								ad += '[td]' + cell.textContent + '[/td]\n';
							else if (maxStats)
								ad += '[td]' + texts[0] + '[/td]\n';
							else if (avgStats)
								ad += '[td]' + texts[1] + '[/td]\n';
							else
								ad += '[td]' + texts[0] + ' (' + texts[1] + ')[/td]\n';
						}

						ad += '[/tr]\n';
					}
					ad += '[/table]\n\n';
				}

				Foxtrick.copy(doc, ad);

				let l10nCopied = Foxtrick.L10n.getString('CopyLeagueStatsAd.copied');
				Foxtrick.util.note.add(doc, l10nCopied, 'ft-tableAd-copy-note');
			}

			catch (e) {
				Foxtrick.log('CopyLeagueStatsAd', e);
				module.showError(doc, 'CopyLeagueStatsAd');
			}
		};

		let l10nCopy = Foxtrick.L10n.getString('CopyLeagueStatsAd.copy');
		let button = Foxtrick.util.copyButton.add(doc, l10nCopy);
		if (button) {
			Foxtrick.addClass(button, 'ft-copy-bb-ad ft-pop-up-container');

			let versions = ['all', 'max', 'avg'];
			let list = doc.createElement('ul');
			list.className = 'ft-pop';
			for (let version of versions) {
				let item = doc.createElement('li');
				let link = doc.createElement('span');
				Foxtrick.onClick(link, () => copyLeagueStatsAd(version));
				link.textContent = Foxtrick.L10n.getString('CopyLeagueStatsAd.' + version);
				item.appendChild(link);
				list.appendChild(item);
			}
			button.appendChild(list);
		}
	},

	/** @param {document} doc */
	runFinances: function(doc) {
		const module = this;

		let l10nCopy = Foxtrick.L10n.getString('CopyFinancesAd.copy');
		let button = Foxtrick.util.copyButton.add(doc, l10nCopy);
		if (button) {
			Foxtrick.addClass(button, 'ft-copy-bb-ad');
			Foxtrick.onClick(button, module.copyFinancesAd);
		}
	},

	/** @type {Listener<HTMLAnchorElement, MouseEvent>} */
	// eslint-disable-next-line complexity
	copyFinancesAd: function(ev) {
		const module = Foxtrick.modules.CopyBBAd;
		const doc = this.ownerDocument;

		try {
			let mainBody = doc.getElementById('mainBody');
			let financesTable = mainBody.querySelector('table');

			var ad = '[b]' + mainBody.querySelector('h2').textContent.trim() + '[/b]\n\n';

			ad += '[table]\n';
			for (let [i, row] of [...financesTable.rows].entries()) {
				ad += '[tr]\n';

				/* eslint-disable no-magic-numbers */
				for (let [j, cell] of [...row.cells].entries()) {
					ad += '[td]';
					if (i == 0 || i == financesTable.rows.length - 3 ||
						i == financesTable.rows.length - 1)
						ad += '[b]';

					ad += cell.textContent;

					if (i == 0 || i == financesTable.rows.length - 3 ||
						i == financesTable.rows.length - 1)
						ad += '[/b]';

					ad += '[/td]\n';

					if (i == 0)
						ad += '[td] [/td]\n';
					if (i == financesTable.rows.length - 1 && j == 0)
						ad += '[td] [/td]\n[td] [/td]\n';
				}
				/* eslint-enable no-magic-numbers */

				ad += '[/tr]\n';
			}
			ad += '[/table]\n';
			ad = ad.replace(/\s+/g, ' ');

			Foxtrick.copy(doc, ad);
			let l10nCopied = Foxtrick.L10n.getString('CopyFinancesAd.copied');
			Foxtrick.util.note.add(doc, l10nCopied, 'ft-tableAd-copy-note');
		}
		catch (e) {
			Foxtrick.log('CopyFinancesAd', e);
			module.showError(doc, 'CopyFinancesAd');
		}
	},
};
