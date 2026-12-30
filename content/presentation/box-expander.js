/**
 * box-expander.js
 * Adds a collapse arrow to box headers that lack Hattrick's native one
 * @author LA-maczek
 */

'use strict';

Foxtrick.modules['BoxExpander'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: ['all'],
	NICE: +20, // after other modules add their own boxes
	CSS: Foxtrick.InternalPath + 'resources/css/box-expander.css',
	OPTIONS: ['RememberState'],

	/** Branch of the prefs holding the collapsed boxes */
	PREF_BRANCH: 'BoxExpander',

	/** Box headers compared when making box keys: classic and newer Angular pages */
	BOX_HEADERS: '.boxHead, ht-box-header',

	/**
	 * Content of each section without a container (getSectionParts), by its
	 * header, as last collected by setPartsHidden
	 * @type {WeakMap<HTMLElement, HTMLElement[]>}
	 */
	SECTION_PARTS: new WeakMap(),

	/**
	 * Reset button: forget all collapsed boxes.
	 * @param  {document} doc
	 * @return {HTMLElement}
	 */
	OPTION_FUNC: function(doc) {
		const module = this;

		let holder = doc.createElement('div');
		let button = doc.createElement('button');
		button.type = 'button';
		button.textContent = Foxtrick.L10n.getString('button.reset');
		button.addEventListener('click', function() {
			let keys = Foxtrick.Prefs.getAllKeysOfBranch(module.PREF_BRANCH);
			for (let key of keys)
				Foxtrick.Prefs.deleteValue(key);

			// the background keeps a copy of the prefs for Hattrick pages
			// and reloads it only when this flag is set
			Foxtrick.Prefs.setBool('preferences.updated', true);
			button.disabled = true;
		});
		holder.appendChild(button);
		return holder;
	},

	/** @param {document} doc */
	run: function(doc) {
		this.addArrows(doc);

		// change() is not called on some Angular pages (e.g. lineup page),
		// but Foxtrick sections may be added to the app later, also deep in it
		// (e.g. ratings in the lineup page's left column); arrows are added
		// only when the app's direct children change or a Foxtrick section
		// appears, so that the app's own frequent updates are not followed
		let ngApp = doc.querySelector('#mainBody ng-app');
		if (ngApp) {
			Foxtrick.getChanges(ngApp, (targets) => {
				if (targets.some(t => t === ngApp || t.nodeType === Node.ELEMENT_NODE &&
				    /** @type {Element} */ (t).querySelector(':scope > div.ft-dummy > h2')))
					this.addArrows(doc);
			});
		}

		// HT Live (no change() there): boxes are loaded later (e.g. recommended
		// matches) and whole columns are replaced when switching between the
		// overview and match tabs, so the whole app is watched. It updates all
		// the time during a match: work only when a box we would handle has
		// no arrow yet, so our own changes and Live's updates cost one query
		if (ngApp && ngApp.getAttribute('app') === 'live') {
			Foxtrick.onChange(ngApp, (doc, app) => {
				let heads = /** @type {Element} */ (app).querySelectorAll('.box > .boxHead');
				let pending = [...heads].some((head) =>
					!Foxtrick.hasClass(head, 'ft-box-expander-header') &&
					this.needsArrow(head.parentElement) &&
					!this.isHandled(/** @type {HTMLElement} */ (head)));
				if (pending)
					this.addArrows(doc);
			});
		}
	},

	/** @param {document} doc */
	change: function(doc) {
		this.addArrows(doc);
	},

	/**
	 * Mark the page when a club theme (Hattrick's or ClubTheme's) is active:
	 * a theme sets the box header icon colour to the header colour, while
	 * Hattrick's defaults (in :root) differ. Themes colour only the arrows
	 * in .header-right, our arrows in Foxtrick sections of Angular apps
	 * follow them via CSS.
	 * Checked on every call, as a theme style may be added later.
	 * @param {document} doc
	 */
	markClubTheme: function(doc) {
		if (!doc.body)
			return;

		let style = doc.defaultView.getComputedStyle(doc.body);
		let base = style.getPropertyValue('--ht-color-box-header-base').trim();
		let icon = style.getPropertyValue('--ht-color-box-header-icon').trim();
		let themed = !!base && base == icon;
		doc.documentElement.classList.toggle('ft-box-expander-themed', themed);
	},

	/**
	 * Add a collapse arrow to every box header without an arrow.
	 * @param {document} doc
	 */
	addArrows: function(doc) {
		this.markClubTheme(doc);

		// sidebar boxes: div.box > div.boxHead + div.boxBody
		let heads = doc.querySelectorAll('#mainBody .boxHead, #sidebar .boxHead');
		for (let boxHead of heads) {
			let box = boxHead.parentElement;
			if (!this.needsArrow(box))
				continue;
			if (this.isHandled(boxHead)) {
				this.addNativeTooltips(boxHead);
				continue;
			}

			this.addArrow(doc, box, boxHead, boxHead);
		}

		// main column sections: div.mainBox > h2 + div.h2-links + content,
		// and top level Foxtrick sections: #mainBody > div.ft-dummy > h2,
		// also in Hattrick's Angular apps (e.g. ratings: lineup page left
		// column, match simulator app)
		let sections = doc.querySelectorAll('#mainBody .mainBox, #mainBody > div.ft-dummy, ' +
			'#mainBody ng-app > div.ft-dummy, #mainBody ng-app .htbox-left > div.ft-dummy');
		for (let box of sections) {
			let h2 = box.querySelector(':scope > h2');
			if (!h2 || Foxtrick.hasClass(h2, 'info') || this.isInWidget(box))
				continue;

			let links = box.querySelector(':scope > .h2-links');
			if (this.isHandled(h2) || links && this.isHandled(links)) {
				this.addNativeTooltips(h2);
				if (links)
					this.addNativeTooltips(links);
				continue;
			}

			if (!links) {
				links = doc.createElement('div');
				links.className = 'float_right h2-links ft-dummy';
				h2.after(links);
			}

			this.addArrow(doc, box, h2, links, links);
		}

		// main column headers without a section container (e.g. staff, arena):
		// the header itself holds the state, the content after it is hidden
		// element by element (getSectionParts); headers of sections handled
		// above and of Hattrick's Angular apps are left alone
		const SECTION_PARENTS = '.mainBox, div.ft-dummy, .boxHead, ht-section';
		for (let h2 of doc.querySelectorAll('#mainBody h2')) {
			let header = /** @type {HTMLElement} */ (h2);
			// content added or replaced since the section was collapsed
			if (this.SECTION_PARTS.has(header) &&
			    Foxtrick.hasClass(header, 'ft-box-expander-collapsed'))
				this.setPartsHidden(header, true);

			if (Foxtrick.hasClass(header, 'info') ||
			    Foxtrick.hasClass(header, 'ft-box-expander-header') ||
			    header.parentElement.matches(SECTION_PARENTS) || header.closest('ng-app') ||
			    this.isInWidget(header))
				continue;
			// a header row may hold several headings (e.g. privacy statement:
			// number and title cells): one arrow, at the end of the row
			let cell = header.closest('td');
			if (cell) {
				let rowHeads = cell.parentElement.querySelectorAll('h2:not(.info)');
				if (rowHeads[rowHeads.length - 1] !== header)
					continue;
			}
			// Hattrick's header icons (e.g. edit) placed after the header, as in
			// main column sections: our arrow joins them and they stay visible
			let links = this.getSectionLinks(header);
			if (this.isHandled(header) || links && this.isHandled(links)) {
				this.addNativeTooltips(header);
				if (links)
					this.addNativeTooltips(links);
				continue;
			}

			if (!this.getSectionParts(header).length)
				continue;

			if (links)
				this.addArrow(doc, header, header, links, links);
			else
				this.addHeadingArrow(doc, header, header);
		}

		// legacy match report right column: h4.rightHandBoxHeader with content
		// after it in a wrapper (Hattrick) or in .rightHandBoxBody (Foxtrick,
		// Foxtrick.Pages.Match.addBoxToSidebar); headers placed directly in the
		// column only when a single element after them is their content
		for (let h4 of doc.querySelectorAll('#mainBody .reportHighlights h4.rightHandBoxHeader')) {
			let parent = h4.parentElement;
			if (this.isHandled(h4))
				continue;

			let box;
			if (Foxtrick.hasClass(parent, 'reportHighlights')) {
				// bare header: its content is the single element after it, only
				// if a header or a box follows that element; headers with their
				// own controls (e.g. Hattrick's replay stats toggle) are skipped
				let content = h4.nextElementSibling;
				let after = content && content.nextElementSibling;
				let isBoxStart = (el) => el.matches('h4.rightHandBoxHeader') ||
					!!el.querySelector(':scope > h4.rightHandBoxHeader, :scope > div > h4.rightHandBoxHeader');
				if (h4.children.length || !content || isBoxStart(content) ||
				    after && !isBoxStart(after))
					continue;
				box = content;
			}
			else {
				// the wrapper (e.g. links box header) may have its own arrow
				if (this.isHandled(parent))
					continue;
				let ftBox = parent.parentElement;
				box = ftBox && Foxtrick.hasClass(ftBox, 'ft-newSidebarBox') ? ftBox : parent;
			}
			this.addArrow(doc, box, h4, h4);
		}

		// Hattrick's box components in the sidebar of newer Angular pages
		// (e.g. team spirit history): ht-box > ht-box-header + ht-box-content;
		// the arrow goes to the header's actions slot
		for (let box of doc.querySelectorAll('#sidebar ht-box')) {
			let header = /** @type {HTMLElement} */ (box.querySelector(':scope > ht-box-header'));
			if (!header || !box.querySelector(':scope > ht-box-content'))
				continue;

			let actions = /** @type {HTMLElement} */
				(header.querySelector(':scope > .ht-box-header-actions'));
			if (!actions || this.isHandled(header)) {
				this.addNativeTooltips(header);
				continue;
			}

			this.addArrow(doc, /** @type {HTMLElement} */ (box), header, actions, actions);
		}

		// sections of newer Angular pages: a container starting with a heading
		// followed by its content, e.g. ht-section (team spirit history), div in
		// tab panels (training), app root (youth scouts), trial sections, chart
		// components (finance charts); line breaks before the heading are
		// spacing; box headers (.boxHead) and headings with nothing after them
		// (e.g. trial card titles) are not sections; the arrow goes into the
		// heading, as there is no actions slot
		let headings = doc.querySelectorAll('ht-section > h2:not(.info), ' +
			'ng-app :not(.boxHead) > h2:not(.info)');
		for (let heading of headings) {
			let h2 = /** @type {HTMLElement} */ (heading);
			let box = h2.parentElement;
			let first = [...box.children].find(el => el.tagName !== 'BR');
			// sections handled above (e.g. lineup page ratings) and Hattrick's
			// own folding sections with a native arrow (e.g. arena hub)
			if (first !== h2 || !h2.nextElementSibling || box.matches('ht-folding-section') ||
			    Foxtrick.hasClass(h2, 'ft-box-expander-header') || this.isInWidget(box))
				continue;
			if (this.isHandled(h2)) {
				this.addNativeTooltips(h2);
				continue;
			}

			this.addHeadingArrow(doc, box, h2);
		}

		this.avoidShortcuts(doc);
	},

	/**
	 * Hattrick's shortcut icons in the main box corner (e.g. forum settings on
	 * the forum main page) are absolutely positioned over the content, so they
	 * may cover the arrow of the first section; move them left, only then.
	 * @param {document} doc
	 */
	avoidShortcuts: function(doc) {
		const SHIFTED = 'ft-box-expander-shifted';
		let shortcuts = doc.querySelector('#mainBody > .boxBody-shortcuts');
		if (!shortcuts || Foxtrick.hasClass(shortcuts, SHIFTED))
			return;

		let sr = shortcuts.getBoundingClientRect();
		if (!sr.width || !sr.height)
			return;

		// our arrows in the main column (in .h2-links of sections, in headings
		// or in box headers): the icon visible in the current state
		let icons = doc.querySelectorAll(
			'#mainBody .ft-expander-expanded.h2-links i.icon-caret-up, ' +
			'#mainBody .ft-expander-unexpanded.h2-links i.icon-caret-down, ' +
			'#mainBody .ft-box-expander-heading-arrow.ft-expander-expanded i.icon-caret-up, ' +
			'#mainBody .ft-box-expander-heading-arrow.ft-expander-unexpanded i.icon-caret-down, ' +
			'#mainBody .ft-box-expander-header.ft-expander-expanded i.icon-caret-up, ' +
			'#mainBody .ft-box-expander-header.ft-expander-unexpanded i.icon-caret-down');
		let covered = [...icons].some((icon) => {
			let r = icon.getBoundingClientRect();
			return r.width && r.right > sr.left && r.left < sr.right &&
				r.bottom > sr.top && r.top < sr.bottom;
		});
		if (covered)
			Foxtrick.addClass(shortcuts, SHIFTED);
	},

	/**
	 * Add the arrow into a heading that has no other place for it (Angular app
	 * sections, main column headers without a section container). It keeps
	 * from the end edge the distance the heading text keeps from the start
	 * edge: at the edge for plain headings, as arrows of other sections, and
	 * away from it on heading bars (e.g. hall of fame). In headings reaching
	 * past the page content (getOverhang) it stays in line with other arrows.
	 * @param {document}    doc
	 * @param {HTMLElement} box     element whose content is collapsed
	 * @param {HTMLElement} header  heading
	 */
	addHeadingArrow: function(doc, box, header) {
		let holder = doc.createElement('span');
		holder.className = 'ft-dummy ft-box-expander-heading-arrow';
		let padding = doc.defaultView.getComputedStyle(header).paddingInlineStart;
		let gap = (parseFloat(padding) || 0) + this.getOverhang(doc, header);
		holder.style.marginInlineEnd = `${gap}px`;
		// before Hattrick's icons floated in the heading (e.g. ignore all on the
		// transfers page), so the arrow gets the corner and they move next to it
		header.insertBefore(holder, header.querySelector(':scope > .float_right'));
		this.addArrow(doc, box, header, holder, holder);
	},

	/**
	 * How far a heading reaches past the end edge of the page content, almost
	 * touching the page frame (e.g. headings in the table on the transfers
	 * page), in pixels. Larger differences are wide content, not misalignment.
	 * @param  {document}    doc
	 * @param  {HTMLElement} header
	 * @return {number}
	 */
	getOverhang: function(doc, header) {
		const MAX_OVERHANG = 20;

		let mainBody = doc.getElementById('mainBody');
		if (!mainBody || !mainBody.contains(header))
			return 0;

		let style = doc.defaultView.getComputedStyle(mainBody);
		let main = mainBody.getBoundingClientRect();
		let rect = header.getBoundingClientRect();
		if (!rect.width)
			return 0;

		let overhang = style.direction === 'rtl' ?
			main.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft) - rect.left :
			rect.right - (main.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight));

		return overhang > 0 && overhang <= MAX_OVERHANG ? overhang : 0;
	},

	/**
	 * Whether a box is inside a Hattrick widget (e.g. office page): widgets are
	 * frames laid out by Hattrick, collapsing their content leaves an empty
	 * frame. Foxtrick widgets (e.g. MyMonitor, marked ft-dummy) collapse fine.
	 * @param  {HTMLElement} box
	 * @return {boolean}
	 */
	isInWidget: function(box) {
		return !!box.closest('.office-item:not(.ft-dummy)');
	},

	/**
	 * Hattrick's header icons placed right after a main column header without
	 * a section container, or null.
	 * @param  {HTMLElement} header
	 * @return {HTMLElement|null}
	 */
	getSectionLinks: function(header) {
		let next = /** @type {HTMLElement} */ (header.nextElementSibling);
		return next && next.matches('.h2-links') ? next : null;
	},

	/**
	 * Hide or show the content of a section without a container. It is
	 * collected anew every time, as Hattrick or other modules may add or
	 * replace it after the arrow was added.
	 * @param {HTMLElement} header
	 * @param {boolean}     hidden
	 */
	setPartsHidden: function(header, hidden) {
		const HIDDEN = 'ft-box-expander-hidden';

		let known = this.SECTION_PARTS.get(header) || [];
		let parts = this.getSectionParts(header);
		// the extent is no longer clear (e.g. loose text was added)
		if (!parts.length)
			parts = known;

		// elements that no longer belong to this section must not stay hidden
		for (let part of known) {
			if (!parts.includes(part))
				Foxtrick.removeClass(part, HIDDEN);
		}
		for (let part of parts) {
			if (hidden)
				Foxtrick.addClass(part, HIDDEN);
			else
				Foxtrick.removeClass(part, HIDDEN);
		}
		this.SECTION_PARTS.set(header, parts);
	},

	/**
	 * Content of a main column header without a section container, or an
	 * empty list if its extent is not clear:
	 * - header in a table cell (e.g. arena upcoming matches, fans page match
	 *   lists): table rows after its row in document order, up to the next row
	 *   with a header; column header rows (thead) of its own part included,
	 * - header followed by a table split by such a row (e.g. arena last
	 *   matches): body rows before that row; header rows (thead) stay, as they
	 *   serve both parts,
	 * - otherwise the elements after the header up to the next header or
	 *   element holding one (e.g. staff page); boxes without a header of their
	 *   own are content (e.g. finance tables); loose text there means the
	 *   extent is unclear, so no arrow (Hattrick's DOM is not rebuilt).
	 * Info headers (e.g. the coach name on the staff page) are content, not
	 * section headers. Header icons (getSectionLinks) are not content.
	 * @param  {HTMLElement}   header
	 * @return {HTMLElement[]}
	 */
	getSectionParts: function(header) {
		const HEADERS = 'h1, h2:not(.info)';

		/**
		 * Own rows of a table in document order; table.rows lists the rows of
		 * every thead first (fans page: thead + tbody per part).
		 * @param  {HTMLTableElement}       table
		 * @return {HTMLTableRowElement[]}
		 */
		let docRows = table => [...table.querySelectorAll(':scope > * > tr, :scope > tr')];

		let cell = header.closest('td');
		if (cell) {
			let row = /** @type {HTMLTableRowElement} */ (cell.parentElement);
			let rows = docRows(/** @type {HTMLTableElement} */ (row.closest('table')));
			let parts = [];
			for (let r of rows.slice(rows.indexOf(row) + 1)) {
				if (r.querySelector(HEADERS))
					break;
				parts.push(r);
			}
			return parts;
		}

		let next = header.nextElementSibling;
		if (next && next.matches('table')) {
			let rows = docRows(/** @type {HTMLTableElement} */ (next))
				.filter(r => r.parentElement.tagName !== 'THEAD');
			let split = rows.findIndex(r => !!r.querySelector(HEADERS));
			if (split !== -1)
				return rows.slice(0, split);
		}

		let links = this.getSectionLinks(header);
		let parts = [];
		for (let node = header.nextSibling; node; node = node.nextSibling) {
			if (node.nodeType === Foxtrick.NodeTypes.TEXT_NODE) {
				if (node.nodeValue.trim())
					return [];
				continue;
			}
			if (node.nodeType !== Foxtrick.NodeTypes.ELEMENT_NODE)
				continue;

			let el = /** @type {HTMLElement} */ (node);
			if (el.matches(HEADERS) || el.querySelector(`${HEADERS}, .boxHead`))
				break;
			if (el !== links)
				parts.push(el);
		}
		return parts;
	},

	/**
	 * Whether a box with a .boxHead header is one we handle: it has a body
	 * to collapse, shown, outside Hattrick's widgets and not the page itself:
	 * neither holding a whole Angular app nor the page title (h1 right in the
	 * box body; deeper ones are e.g. titles of hidden popups, as in the top
	 * inviters box of the community page); the title is checked besides
	 * isWholeApp, as the app may still be building when the arrow is added
	 * (e.g. finance charts: the box is the whole app only after loading).
	 * Native or earlier arrows are checked separately (isHandled).
	 * @param  {HTMLElement} box
	 * @return {boolean}
	 */
	needsArrow: function(box) {
		return !!box && !!box.querySelector(':scope > .boxBody') && !this.isInWidget(box) &&
			!box.querySelector(':scope > .boxBody > h1') && !this.isWholeApp(box) &&
			!this.hasHiddenBody(box);
	},

	/**
	 * Whether the box body is hidden by its owner (e.g. DHTH's simulator box
	 * on HT Live, shown only with a simulation result): nothing to collapse.
	 * Our own collapsing keeps the body displayed (see CSS), so collapsed
	 * boxes do not count as hidden.
	 * @param  {Element} box
	 * @return {boolean}
	 */
	hasHiddenBody: function(box) {
		let body = box.querySelector(':scope > .boxBody');
		if (!body)
			return false;
		return box.ownerDocument.defaultView.getComputedStyle(body).display === 'none';
	},

	/**
	 * Whether a box holds the whole content of a Hattrick Angular app (e.g.
	 * statistics hub: ng-app > div > ht-stats > div#ngStats > div.box): every
	 * element from the box up to the app is the only non-empty child of its
	 * parent; empty elements (no children, no text) are Hattrick's technical
	 * placeholders (e.g. an empty div next to ht-stats).
	 * Such a box is the page itself, collapsing it would hide everything.
	 * @param  {HTMLElement} box
	 * @return {boolean}
	 */
	isWholeApp: function(box) {
		let app = box.closest('#mainBody ng-app');
		if (!app)
			return false;

		/** @param {Element} el */
		let isEmpty = (el) => !el.childElementCount && !el.textContent.trim();

		for (let el = box; el !== app; el = el.parentElement) {
			let others = [...el.parentElement.children].filter((c) => c !== el && !isEmpty(c));
			if (others.length)
				return false;
		}
		return true;
	},

	/**
	 * Whether a header has Hattrick's native arrow or was already handled
	 * (by this module or by Foxtrick.addBoxToSidebar).
	 * @param  {HTMLElement} header
	 * @return {boolean}
	 */
	isHandled: function(header) {
		return !!header.querySelector('i.icon-caret-down, i.icon-caret-up') ||
			Foxtrick.hasClass(header, 'ft-expander-expanded') ||
			Foxtrick.hasClass(header, 'ft-expander-unexpanded');
	},

	/**
	 * Add our collapse/expand tooltips to Hattrick's native arrow icons
	 * that have none. Foxtrick arrows (e.g. links box) mean something else
	 * and are left alone.
	 * @param {HTMLElement} header
	 */
	addNativeTooltips: function(header) {
		if (Foxtrick.hasClass(header, 'ft-expander-expanded') ||
		    Foxtrick.hasClass(header, 'ft-expander-unexpanded'))
			return;

		for (let icon of header.querySelectorAll('i.icon-caret-up, i.icon-caret-down')) {
			// marked icons are inside .ft-dummy too, so this also skips done ones
			if (icon.closest('.ft-dummy') || icon.title)
				continue;
			let anchor = icon.closest('a');
			if (anchor && anchor.title)
				continue;

			let up = Foxtrick.hasClass(icon, 'icon-caret-up');
			icon.title = Foxtrick.L10n.getString(up ? 'BoxExpander.collapse' : 'BoxExpander.expand');
			Foxtrick.makeFeaturedElement(icon, this);
		}
	},

	/**
	 * Add the arrow, restore the saved state and make the header clickable.
	 * @param {document}    doc
	 * @param {HTMLElement} box       element whose content is collapsed; the
	 *                                header itself in a section without a
	 *                                container (setPartsHidden)
	 * @param {HTMLElement} header    clickable header
	 * @param {HTMLElement} arrowHead element holding the arrow state classes
	 * @param {HTMLElement} [arrowParent] element to append the arrow to
	 */
	addArrow: function(doc, box, header, arrowHead, arrowParent) {
		const module = this;
		const COLLAPSED = 'ft-box-expander-collapsed';

		// without RememberState boxes stored before still apply until expanded,
		// but new collapses are not stored
		let remember = Foxtrick.Prefs.isModuleOptionEnabled(module, 'RememberState');
		let boxKey = module.getBoxKey(box, header);
		let key = boxKey ? `${module.PREF_BRANCH}.${module.getPageKey(doc)}.${boxKey}` : null;
		let collapsed = !!key && !!Foxtrick.Prefs.getBool(key);

		let arrow = Foxtrick.addExpanderArrow(arrowHead, !collapsed, arrowParent);
		if (arrowParent) {
			// same gap as between Hattrick's icons
			arrow.before(doc.createTextNode(' '));
		}
		Foxtrick.makeFeaturedElement(arrow, module);

		// only the icon matching the current state is visible
		let iconUp = arrow.querySelector('.icon-caret-up');
		let iconDown = arrow.querySelector('.icon-caret-down');
		if (iconUp)
			iconUp.title = Foxtrick.L10n.getString('BoxExpander.collapse');
		if (iconDown)
			iconDown.title = Foxtrick.L10n.getString('BoxExpander.expand');
		Foxtrick.addClass(header, 'ft-box-expander-header');

		/** @param {boolean} on */
		let setCollapsed = (on) => {
			if (box === header)
				module.setPartsHidden(header, on);
			else if (on)
				module.wrapInlineRuns(doc, box, header);
			else
				module.unwrapInlineRuns(box);

			if (on)
				Foxtrick.addClass(box, COLLAPSED);
			else
				Foxtrick.removeClass(box, COLLAPSED);
		};

		setCollapsed(collapsed);

		/** @param {MouseEvent} ev */
		let toggle = function(ev) {
			// links and controls in the header keep their own behaviour
			let target = /** @type {Element} */ (ev.target);
			let control = target.closest('a, button, input, select, textarea, label');
			if (control && !arrow.contains(control))
				return;

			Foxtrick.toggleExpanderArrow(arrowHead);
			setCollapsed(!Foxtrick.hasClass(box, COLLAPSED));

			// only collapsed boxes are stored
			if (!key)
				return;
			if (!Foxtrick.hasClass(box, COLLAPSED))
				Foxtrick.Prefs.deleteValue(key);
			else if (remember)
				Foxtrick.Prefs.setBool(key, true);
		};

		/** @param {MouseEvent} ev */
		let preventSelection = function(ev) {
			// fast repeated clicks would select text (word/paragraph);
			// block only that, manual drag selection still works
			if (ev.detail > 1)
				ev.preventDefault();
		};

		let targets = header.contains(arrow) ? [header] : [header, arrow];
		for (let target of targets) {
			Foxtrick.onClick(target, toggle);
			Foxtrick.listen(target, 'mousedown', preventSelection);
		}
	},

	/**
	 * Wrap each run of inline content placed directly in the box after the
	 * header (text, links, bold text, line breaks...) in one span, so that CSS
	 * can hide it (bare text) and the hidden run still sets the box width as
	 * one line (e.g. forum main page, where the column is sized to its content;
	 * squeezing every link separately would narrow it to the longest link).
	 * Block elements are left in place. Runs already wrapped are skipped.
	 * @param {document}    doc
	 * @param {HTMLElement} box
	 * @param {HTMLElement} header
	 */
	wrapInlineRuns: function(doc, box, header) {
		const WRAP_CLASS = 'ft-box-expander-text';
		const win = doc.defaultView;

		/** @param {Node} node */
		let isInline = (node) => {
			if (node.nodeType !== Foxtrick.NodeTypes.ELEMENT_NODE)
				return true; // text, comments
			let el = /** @type {Element} */ (node);
			return el.tagName === 'BR' || /^inline/.test(win.getComputedStyle(el).display);
		};

		/** @param {Node[]} run */
		let wrap = (run) => {
			let needed = run.some((node) => {
				if (node.nodeType === Foxtrick.NodeTypes.TEXT_NODE)
					return node.nodeValue.trim() !== '';
				if (node.nodeType !== Foxtrick.NodeTypes.ELEMENT_NODE)
					return false;
				return !Foxtrick.hasClass(/** @type {Element} */ (node), WRAP_CLASS);
			});
			if (!needed)
				return;

			let span = doc.createElement('span');
			span.className = WRAP_CLASS;
			run[0].before(span);
			span.append(...run);
		};

		// header of the box, or a child holding it; content before it
		// (e.g. another extension's form) is left alone
		let start = header.parentElement === box ? header : header.closest('.boxHead');
		if (!start)
			return;

		let nodes = [];
		for (let node = start.nextSibling; node; node = node.nextSibling)
			nodes.push(node);

		let run = [];
		for (let node of nodes) {
			if (isInline(node)) {
				run.push(node);
				continue;
			}
			wrap(run);
			run = [];
		}
		wrap(run);
	},

	/**
	 * Undo wrapInlineRuns when the box is expanded: put the wrapped content
	 * back in place, so that the visible box keeps Hattrick's own structure
	 * (other modules may rely on it, e.g. FlagCollectionSort looks for flags
	 * placed directly after their intro paragraph).
	 * @param {HTMLElement} box
	 */
	unwrapInlineRuns: function(box) {
		let spans = box.querySelectorAll(':scope > span.ft-box-expander-text');
		for (let span of spans)
			span.replaceWith(...span.childNodes);
	},

	/**
	 * Page part of the state key: path without query, shared by all teams.
	 * @param  {document} doc
	 * @return {string}
	 */
	getPageKey: function(doc) {
		return doc.location.pathname.toLowerCase().replace(/default\.aspx$/, '');
	},

	/**
	 * Language independent box identifier, or null if none is reliable:
	 * - legacy match report right column: header id or getTitleKey,
	 * - getOwnKey, if no other box on the page has the same one,
	 * - container id + header icon (getIconId, e.g. sidebar.icon-box-links),
	 *   if no other box header in the same container (#sidebar / #mainBody)
	 *   uses that icon; the icon is part of the box template, so it is the same
	 *   for own and other teams' pages, while the content may differ,
	 * - sidebar only: getLinkKey, if no other box in the sidebar has the same
	 *   link key (e.g. inbox folder boxes all link to the inbox page), then
	 *   icon key + position among the boxes with that icon and no other key
	 *   (e.g. sidebar.icon-box-stats.n1),
	 * - main column, and sidebar boxes without an icon: getTitleKey; in the
	 *   main column links are content (matches, players) and the set of
	 *   sections differs between players,
	 * - Hattrick's ht-section outside these containers (newer Angular pages):
	 *   getTitleKey.
	 * @param  {HTMLElement} box
	 * @param  {HTMLElement} header
	 * @return {string|null}
	 */
	getBoxKey: function(box, header) {
		// legacy match report right column: inner ids there are match data
		// (e.g. matchEventIndex_27), so only the header identifies the box
		if (header.matches('h4.rightHandBoxHeader'))
			return header.id || this.getTitleKey(header);

		// main column headers without a section container
		if (box === header)
			return this.getTitleKey(header);

		// Hattrick's Angular components (e.g. ht-line-chart): their inner ids are
		// made anew on every load (chart clip paths, gradients), and the same
		// component shows different sections depending on the page options
		// (finance chart types), so the header text tells them apart; without
		// numbers, which change every season; with the component name, so the
		// same data in another chart type (e.g. income as line and pie chart)
		// keeps its own state
		if (header.matches('h2') && box.tagName.includes('-') && !box.matches('ht-section') &&
		    box.closest('ng-app')) {
			let titleKey = this.getTitleKey(header, true);
			return titleKey ? `${box.tagName.toLowerCase()}.${titleKey}` : null;
		}

		let ownKey = this.getOwnKey(box);
		// in Angular apps sections may share a class (e.g. trial-section):
		// such a key would join them, the header text tells them apart
		if (ownKey && box.closest('ng-app') && box.classList.contains(ownKey) &&
		    box.ownerDocument.getElementsByClassName(ownKey).length > 1)
			return this.getTitleKey(header);
		ownKey = this.getUniqueOwnKey(box);
		if (ownKey)
			return ownKey;

		// hidden popups and the left menu reuse the same icons,
		// so uniqueness is checked within the box container only
		let container = box.closest('#sidebar, #mainBody');
		if (!container)
			return box.matches('ht-section') ? this.getTitleKey(header) : null;
		const ICONS = '.header-icon i, .header-icon img, ' +
			'.ht-box-header-icon i, .ht-box-header-icon img';
		let icon = header.querySelector(ICONS);
		let iconId = this.getIconId(icon);
		let iconKey = iconId ? `${container.id}.${iconId}` : null;

		let sameIcon = [];
		if (iconKey) {
			sameIcon = [...container.querySelectorAll(this.BOX_HEADERS)]
				.map(head => head.querySelector(ICONS))
				.filter(i => i && this.getIconId(i) === iconId);
			if (sameIcon.length === 1)
				return iconKey;
		}

		if (container.id !== 'sidebar')
			return this.getTitleKey(header);

		let linkKey = this.getUniqueLinkKey(box, header, container);
		if (linkKey)
			return linkKey;

		if (!iconKey)
			return this.getTitleKey(header);

		// repeated icon, no other key: number such boxes in page order
		let keyless = sameIcon.filter((i) => {
			if (i === icon)
				return true;
			let head = /** @type {HTMLElement} */ (i.closest(this.BOX_HEADERS));
			let other = head.parentElement;
			return !this.getUniqueOwnKey(other) && !this.getUniqueLinkKey(other, head, container);
		});
		let pos = keyless.indexOf(icon);
		return pos === -1 ? null : `${iconKey}.n${pos + 1}`;
	},

	/**
	 * Header text without spaces (e.g. title.Opiniaskauta), or null; language
	 * dependent, so used only when nothing else identifies the box.
	 * @param  {HTMLElement} header
	 * @param  {boolean}     [withoutNumbers] also without digits (e.g. season)
	 * @return {string|null}
	 */
	getTitleKey: function(header, withoutNumbers) {
		let title = header.matches('h2, h4') ? header : header.querySelector('h2');
		let text = title ? title.textContent.replace(withoutNumbers ? /[\s\d]+/g : /\s+/g, '') : '';
		return text ? `title.${text}` : null;
	},

	/**
	 * Header icon identity: its classes (e.g. icon-box-stats) or, for image
	 * icons used in Angular boxes, the image file name (e.g. img.lineup-icon);
	 * both are part of the box template, so language and team independent.
	 * @param  {Element} icon i or img element, may be null
	 * @return {string}       identity, empty if none
	 */
	getIconId: function(icon) {
		if (!icon)
			return '';

		if (icon.tagName === 'IMG') {
			let src = icon.getAttribute('src') || '';
			let file = src.split(/[?#]/)[0].split('/').pop().replace(/\.[^.]*$/, '');
			return file ? `img.${file}` : '';
		}

		return icon.className.trim().replace(/\s+/g, '.');
	},

	/**
	 * getLinkKey, or null if another box in the container has the same one.
	 * @param  {HTMLElement} box
	 * @param  {HTMLElement} header
	 * @param  {Element}     container
	 * @return {string|null}
	 */
	getUniqueLinkKey: function(box, header, container) {
		let linkKey = this.getLinkKey(box, header);
		if (!linkKey)
			return null;

		for (let head of container.querySelectorAll(this.BOX_HEADERS)) {
			let other = /** @type {HTMLElement} */ (head.parentElement);
			if (!other || other === box)
				continue;
			if (this.getLinkKey(other, /** @type {HTMLElement} */ (head)) === linkKey)
				return null;
		}
		return linkKey;
	},

	/**
	 * getOwnKey, or null if another box on the page has the same one (e.g. two
	 * boxes with the same Hattrick class). Boxes in Angular apps are not
	 * compared here, see getBoxKey.
	 * @param  {HTMLElement} box
	 * @return {string|null}
	 */
	getUniqueOwnKey: function(box) {
		let ownKey = this.getOwnKey(box);
		if (!ownKey || box.closest('ng-app'))
			return ownKey;

		const HEADERS = `${this.BOX_HEADERS}, .mainBox > h2:not(.info), div.ft-dummy > h2:not(.info)`;
		for (let area of box.ownerDocument.querySelectorAll('#sidebar, #mainBody')) {
			for (let head of area.querySelectorAll(HEADERS)) {
				let other = /** @type {HTMLElement} */ (head.parentElement);
				// boxes nested in one another count too, as they share inner ids
				if (other !== box && this.getOwnKey(other) === ownKey)
					return null;
			}
		}
		return ownKey;
	},

	/**
	 * Box identifier from the box itself, or null:
	 * 1. box id, if unique on the page (e.g. Foxtrick boxes),
	 * 2. Foxtrick class of the box (e.g. ft-psico-mainBox),
	 * 3. own Hattrick class of the box (e.g. playerRecommendedPositionBox),
	 * 4. ASP.NET box control from an inner id (e.g. ucTrophyShelf_boxTrophies),
	 * 5. id of the last Hattrick link next to a main column header,
	 *    without the ASP.NET prefix (e.g. h2links.lnkMoreTeamEvents),
	 * 6. ASP.NET control from an inner id (e.g. ucOwnerActions),
	 * 7. first inner id not made by ASP.NET and without long numbers
	 *    (e.g. foxtrick_addactionsbox_parentDiv).
	 * @param  {HTMLElement} box
	 * @return {string|null}
	 */
	getOwnKey: function(box) {
		const GENERIC_CLASSES = [
			'box', 'sidebarBox', 'subMenuBox', 'mainBox', 'main', 'mainRegular',
			'no-footer', 'hidden', 'collapsed', 'hideOnWalkover',
		];

		// Hattrick repeats some ids (e.g. ownerIcons on the player page)
		let doc = box.ownerDocument;
		if (box.id && doc.querySelectorAll(`[id="${CSS.escape(box.id)}"]`).length === 1)
			return box.id;

		// boxes made by Foxtrick modules, e.g. ft-psico-mainBox
		let classes = [...box.classList];
		let ftClass = classes
			.find(c => /^ft-/.test(c) &&
				!/^ft-(?:dummy$|newSidebarBox$|expander-|box-expander-)/.test(c));
		if (ftClass)
			return ftClass;

		// Angular's technical classes (e.g. ng-star-inserted) name nothing
		let htClass = classes.find(c => !/^(?:ft|ng)-/.test(c) && !GENERIC_CLASSES.includes(c));
		if (htClass)
			return htClass;

		let ids = [...box.querySelectorAll('[id]')].map(el => el.id);
		for (let id of ids) {
			let match = id.match(/(uc[A-Za-z0-9]+_box[A-Za-z0-9]+)(?:_|$)/);
			if (match)
				return match[1];
		}

		// the last link is usually "show more", present for other teams too
		let links = [...box.querySelectorAll(':scope > .h2-links a[id]:not(.ft-dummy)')];
		if (links.length) {
			let id = links[links.length - 1].id.replace(/^(?:ctl\d+_)+(?:CP[A-Za-z]+_)*/, '');
			if (id)
				return `h2links.${id}`;
		}

		for (let id of ids) {
			let match = id.match(/_(uc[A-Za-z0-9]+)(?:_|$)/);
			if (match)
				return match[1];
		}

		// e.g. Foxtrick box content; skip ids with player/team numbers
		let plainId = ids.find(id => !/^ctl/.test(id) && !/\d{3,}/.test(id));
		if (plainId)
			return plainId;

		return null;
	},

	/**
	 * Path of the last Hattrick link in the box content
	 * (e.g. link./world/stats/hub.aspx), or null.
	 * The last one, because extra links (e.g. trainer profile) come first.
	 * @param  {HTMLElement} box
	 * @param  {HTMLElement} header
	 * @return {string|null}
	 */
	getLinkKey: function(box, header) {
		let htLinks = [...box.querySelectorAll('a[href]')].filter((a) => {
			if (header.contains(a) || a.closest('.h2-links, .ft-dummy'))
				return false;
			let href = a.getAttribute('href');
			return href.startsWith('/') ||
				/^https?:$/.test(a.protocol) && /(?:^|\.)hattrick\.org$/i.test(a.hostname);
		});
		if (htLinks.length) {
			let path = htLinks[htLinks.length - 1].pathname.toLowerCase();
			if (path)
				return `link.${path}`;
		}

		return null;
	},
};
