// @ts-nocheck
// Runs in the page context: the challenge button is a javascript: URL (postback),
// which is blocked by CSP when clicked from a content script.
(function() {
  const id = "ctl00_ctl00_CPContent_CPSidebar_ucVisitorActions_lnkChallenge";
  const param = "make_challenge";
  let _dispatched = false;

  if (document.readyState === "complete")
    makeChallenge();
  else
    document.addEventListener("readystatechange", makeChallenge);

  function removeParam(href) {
    const url = new URL(href, document.baseURI);
    url.searchParams.delete(param);
    return url.href;
  }

  function makeChallenge() {
    if (!_dispatched && document.readyState === "complete") {
      _dispatched = true;
      document.removeEventListener("readystatechange", makeChallenge);

      const link = document.getElementById(id);
      if (!link) {
        console.warn(`Element with ID ${id} not found.`);
        return;
      }

      // the postback is sent to the form action (the current URL):
      // drop the parameter so that the response does not click again
      const form = link.closest("form") || document.forms[0];
      if (form)
        form.action = removeParam(form.action);
      history.replaceState(history.state, "", removeParam(location.href));

      link.click();
    }
  }
})();
