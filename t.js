// Click counter for vchudaev.dev. First-party, no cookies, no personal data.
// A click on a link or a picture sends one empty request to /e/c/<label>.
// nginx answers 204; the request is counted in Cloudflare's own traffic stats.
(function () {
  if (navigator.doNotTrack === '1' || !navigator.sendBeacon) return;

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  }

  function label(el) {
    var tagged = el.closest('[data-t]');
    if (tagged) return slug(tagged.getAttribute('data-t'));
    var a = el.closest('a');
    if (a) {
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#') return 'nav-' + slug(href.slice(1) || 'top');
      if (href.indexOf('mailto:') === 0) return 'email';
      if (/\.pdf($|\?)/i.test(href)) return 'resume-pdf';
      try {
        var u = new URL(href, location.href);
        if (u.host !== location.host) return 'out-' + slug(u.host.replace(/^www\./, '') + '-' + u.pathname.split('/')[1]);
        return 'page-' + slug(u.pathname);
      } catch (e) {
        return 'link';
      }
    }
    var img = el.closest('img');
    if (img) {
      var name = (img.getAttribute('src') || '').split('/').pop().split('.')[0];
      return 'img-' + slug(name);
    }
    return '';
  }

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var l = label(target);
    if (l) navigator.sendBeacon('/e/c/' + l);
  }, true);
})();
