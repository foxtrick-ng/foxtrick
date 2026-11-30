'use strict';

/* global ht */
/* ArenaTournaments: after saving orders in Legacy match order view return to tournament fixtures */
(function() {
	var back = document.documentElement.dataset.ftArenaTournamentsBack;
	if (!back)
		return;

	// HT reads doneURL when its confirmation dialog is closed,
	// set it on send like MatchOrderInterface.StayOnPage
	document.addEventListener('click', function(ev) {
		var target = ev.target;
		if (target && target.id === 'send' && window.ht && ht.orders)
			ht.orders.doneURL = back;
	}, true);
})();
