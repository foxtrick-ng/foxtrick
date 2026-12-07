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

			let arrow = Foxtrick.addExpanderArrow(boxHead, true);
			Foxtrick.makeFeaturedElement(arrow, module);

			Foxtrick.onClick(boxHead, function(ev) {
				// links and controls in the header keep their own behaviour
				let target = /** @type {Element} */ (ev.target);
				let control = target.closest('a, button, input, select, textarea, label');
				if (control && !arrow.contains(control))
					return;

				Foxtrick.toggleExpanderArrow(boxHead);
				Foxtrick.toggleClass(box, COLLAPSED);
			});

			// fast repeated clicks would select text (word/paragraph);
			// block only that, manual drag selection still works
			Foxtrick.listen(boxHead, 'mousedown', function(ev) {
				if (ev.detail > 1)
					ev.preventDefault();
			});
		}
	},
};
