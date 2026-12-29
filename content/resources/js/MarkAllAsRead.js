/* global __doPostBack, Sys */
(function() {
	var ACTION = 'ctl00$ctl00$CPContent$ucLeftMenu$ucNewPosts';
	var RELOAD_KEY = 'ft-mark-all-as-read-reload';
	var markAll = document.querySelector('.ft-mark-all-as-read');
	if (!markAll)
		return;

	markAll.addEventListener('click', function() {
		if (this.dataset.reload) {
			// a full postback is handled by the module's run() on the next page load
			// (without the hash: replacing a URL with itself only scrolls if it has one)
			var url = location.href.split('#')[0];
			sessionStorage.setItem(RELOAD_KEY, url);

			// a partial (async) postback does not load a new page
			var prm = typeof Sys !== 'undefined' && Sys.WebForms && Sys.WebForms.PageRequestManager ?
				Sys.WebForms.PageRequestManager.getInstance() : null;
			if (prm) {
				var onEndRequest = function() {
					prm.remove_endRequest(onEndRequest);
					sessionStorage.removeItem(RELOAD_KEY);
					location.replace(url);
				};
				prm.add_endRequest(onEndRequest);
			}
		}
		__doPostBack(ACTION, 'mrk|' + this.dataset.threadList);
	}, false);
})();
