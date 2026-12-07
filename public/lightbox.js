// Picture viewer for vchudaev.dev. A click on a picture with data-full opens it in full size.
// Pictures inside one [data-group] element form a set: arrows and swipes move through it.
// No library and no inline code, so the strict Content-Security-Policy stays as it is.
(function () {
  var box = document.querySelector('.lb');
  if (!box) return;
  var view = box.querySelector('img');
  var text = box.querySelector('p');
  var prev = box.querySelector('.p');
  var next = box.querySelector('.n');
  var set = [];
  var at = 0;
  var opener = null;

  function show(i) {
    at = (i + set.length) % set.length;
    var el = set[at];
    view.src = el.getAttribute('data-full');
    view.alt = el.getAttribute('data-cap') || '';
    text.textContent = (el.getAttribute('data-cap') || '') + (set.length > 1 ? '  ' + (at + 1) + ' / ' + set.length : '');
    prev.hidden = next.hidden = set.length < 2;
    // Load the neighbour early so the next step is instant.
    if (set.length > 1) new Image().src = set[(at + 1) % set.length].getAttribute('data-full');
  }

  function open(el) {
    var group = el.closest('[data-group]');
    set = group ? Array.prototype.slice.call(group.querySelectorAll('[data-full]')) : [el];
    opener = el;
    box.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    show(Math.max(0, set.indexOf(el)));
    box.querySelector('.x').focus();
  }

  function close() {
    box.hidden = true;
    view.removeAttribute('src');
    document.documentElement.style.overflow = '';
    if (opener && opener.focus) opener.focus();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('img[data-full]');
    if (el && !box.contains(el)) {
      e.preventDefault();
      open(el);
    }
  });
  box.addEventListener('click', function (e) {
    if (e.target === prev) show(at - 1);
    else if (e.target === next) show(at + 1);
    else close();
  });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) {
      var el = document.activeElement;
      if ((e.key === 'Enter' || e.key === ' ') && el && el.matches && el.matches('img[data-full]')) {
        e.preventDefault();
        open(el);
      }
      return;
    }
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(at - 1);
    else if (e.key === 'ArrowRight') show(at + 1);
    else if (e.key === 'Tab') {
      // Keep the focus inside the viewer while it is open.
      var buttons = Array.prototype.filter.call(box.querySelectorAll('button'), function (b) { return !b.hidden; });
      var i = buttons.indexOf(document.activeElement);
      e.preventDefault();
      buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    }
  });
  var x0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50 && set.length > 1) show(at + (dx < 0 ? 1 : -1));
  });
  // Pictures become reachable from the keyboard.
  Array.prototype.forEach.call(document.querySelectorAll('img[data-full]'), function (img) {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
  });
})();
