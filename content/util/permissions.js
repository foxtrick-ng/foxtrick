/**
 * permissions.js
 * chrome permissions management
 * http://developer.chrome.com/extensions/permissions.html
 */

'use strict';

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
/* eslint-enable */

/**
 * Query the browser for permissions without logging. Background only.
 *
 * Errors are returned rather than logged so that requests from content
 * scripts can be logged in the foreground, where page context is available.
 *
 * @param {{permissions?: string[], origins?: string[]}} types
 * @param {function({granted?: boolean, error?: string}):void} callback
 */
Foxtrick.queryPermission = function(types, callback) {
	const fail = function(err) {
		callback({ error: String(err) });
	};

	try {
		if (Foxtrick.Manifest.manifest_version == 3) {
			chrome.permissions.contains(types)
				.then(function(granted) {
					callback({ granted });
				}, fail);
		}
		else {
			chrome.permissions.contains(types, function(granted) {
				if (chrome.runtime.lastError)
					fail(chrome.runtime.lastError.message);
				else
					callback({ granted });
			});
		}
	}
	catch (e) {
		fail(e);
	}
};

/**
 * Check whether the browser has granted the given permissions.
 *
 * The callback receives true or false when the browser gives a definite
 * answer, or undefined when the state cannot be determined. Errors are logged.
 * Feature gates must only proceed on true.
 *
 * @param {{permissions?: string[], origins?: string[]}} types
 * @param {function(boolean|undefined):void} callback
 */
Foxtrick.containsPermission = function(types, callback) {
	const handle = function(response) {
		if (response && typeof response.__permError === 'string') {
			const origins = types && Array.isArray(types.origins) ? types.origins.join(', ') : '';
			Foxtrick.log(new Error(`containsPermission: ${response.__permError} [${origins}]`));
		}

		const granted = response && response.granted;
		callback(typeof granted === 'boolean' ? granted : undefined);
	};

	if (Foxtrick.platform == 'Chrome') {
		if (Foxtrick.context == 'content') {
			Foxtrick.SB.ext.sendRequest({ req: 'containsPermission', types: types }, function(response) {
				// channel loss (e.g. extension reloaded) is not worth reporting;
				// handler exceptions ({ error }) are already logged by the background
				void chrome.runtime.lastError;
				handle(response);
			});
		}
		else {
			Foxtrick.queryPermission(types, function({ granted, error }) {
				handle(error ? { __permError: error } : { granted });
			});
		}
		return;
	}
	callback(true);
};

// Needs to be invoked by user gesture, such as an onclick handler
Foxtrick.requestPermission = function(types, callback) {
	if (Foxtrick.platform == 'Chrome') {
		if (Foxtrick.context == 'content') {
			// Foxtrick.SB.ext.sendRequest({ req: 'requestPermission', types: types },
			//   function(response) {
			// 	callback(response);
			// });
			throw Error("can't request permission from content scripts");
		}
		else if (Foxtrick.hasProp(chrome, 'permissions')) {
			chrome.permissions.request(types, callback);
		}
		else {
			browser.permissions.request(types).then(callback);
		}
		return;
	}
	callback(true);
};

// Needs to be invoked by user gesture, such as an onclick handler
Foxtrick.removePermission = function(types, callback) {
	if (Foxtrick.platform == 'Chrome') {
		if (Foxtrick.context == 'content') {
			// Foxtrick.SB.ext.sendRequest({ req: 'removePermission', types: types },
			//   function(response) {
			// 	callback(response);
			// });
			throw Error("can't remove permission from content scripts");
		}
		else {
			chrome.permissions.request(types, callback);
		}
		return;
	}
	callback(false);
};
