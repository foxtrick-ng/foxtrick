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

	/** @param {document} doc */
	run: function(doc) {
		this.addArrows(doc);
	},

	/** @param {document} doc */
	change: function(doc) {
		this.addArrows(doc);
	},

	/**
	 * Add a collapse arrow to every box header without an arrow.
	 * @param {document} doc
	 */
	addArrows: function(doc) {
		const module = this;
		const COLLAPSED = 'ft-box-expander-collapsed';

		let heads = doc.querySelectorAll('#mainBody .boxHead, #sidebar .boxHead');
		for (let boxHead of heads) {
			let box = boxHead.parentElement;
			if (!box || !box.querySelector(':scope > .boxBody'))
				continue;

			// skip Hattrick's native arrows and headers already handled
			// (by this module or by Foxtrick.addBoxToSidebar)
			if (boxHead.querySelector('i.icon-caret-down, i.icon-caret-up') ||
			    Foxtrick.hasClass(boxHead, 'ft-expander-expanded') ||
			    Foxtrick.hasClass(boxHead, 'ft-expander-unexpanded'))
				continue;

			let boxKey = module.getBoxKey(box, boxHead);
			let key = boxKey ? `BoxExpander.${module.getPageKey(doc)}.${boxKey}` : null;
			let collapsed = !!key && !!Foxtrick.Prefs.getBool(key);

			let arrow = Foxtrick.addExpanderArrow(boxHead, !collapsed);
			Foxtrick.makeFeaturedElement(arrow, module);
			if (collapsed)
				Foxtrick.addClass(box, COLLAPSED);
			else
				Foxtrick.removeClass(box, COLLAPSED);

			Foxtrick.onClick(boxHead, function(ev) {
				// links and controls in the header keep their own behaviour
				let target = /** @type {Element} */ (ev.target);
				let control = target.closest('a, button, input, select, textarea, label');
				if (control && !arrow.contains(control))
					return;

				Foxtrick.toggleExpanderArrow(boxHead);
				Foxtrick.toggleClass(box, COLLAPSED);

				// only collapsed boxes are stored
				if (!key)
					return;
				if (Foxtrick.hasClass(box, COLLAPSED))
					Foxtrick.Prefs.setBool(key, true);
				else
					Foxtrick.Prefs.deleteValue(key);
			});

			// fast repeated clicks would select text (word/paragraph);
			// block only that, manual drag selection still works
			Foxtrick.listen(boxHead, 'mousedown', function(ev) {
				if (ev.detail > 1)
					ev.preventDefault();
			});
		}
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
	 * 1. box id (e.g. Foxtrick boxes),
	 * 2. ASP.NET control part of an inner id (e.g. ucTrophyShelf_boxTrophies),
	 * 3. container id + header icon class, if no other box header
	 *    in the same container (#sidebar / #mainBody) uses that icon.
	 * @param  {HTMLElement} box
	 * @param  {HTMLElement} boxHead
	 * @return {string|null}
	 */
	getBoxKey: function(box, boxHead) {
		if (box.id)
			return box.id;

		for (let el of box.querySelectorAll('[id]')) {
			let match = el.id.match(/(uc[A-Za-z0-9]+_box[A-Za-z0-9]+)(?:_|$)/);
			if (match)
				return match[1];
		}

		// hidden popups and the left menu reuse the same icons,
		// so uniqueness is checked within the box container only
		let container = box.closest('#sidebar, #mainBody');
		let icon = boxHead.querySelector('.header-icon i');
		let iconClass = icon ? icon.className.trim() : '';
		if (container && iconClass) {
			let icons = [...container.querySelectorAll('.boxHead .header-icon i')];
			let same = icons.filter(i => i.className.trim() === iconClass);
			if (same.length === 1)
				return `${container.id}.${iconClass.replace(/\s+/g, '.')}`;
		}

		return null;
	},
};
