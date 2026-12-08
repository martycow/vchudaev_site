// A small easter egg for vchudaev.dev: the Konami code (up up down down left right left right B A)
// shows a short note. It never blocks the page, and it is a file on the site, so the CSP stays as it is.
(function () {
  var code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var at = 0;
  var note = null;
  document.addEventListener('keydown', function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    at = key === code[at] ? at + 1 : key === code[0] ? 1 : 0;
    if (at < code.length) return;
    at = 0;
    if (note) note.remove();
    note = document.createElement('p');
    note.className = 'egg';
    note.setAttribute('role', 'status');
    note.textContent = '+1 UP. Thanks for looking closely.';
    document.body.appendChild(note);
    var logo = document.querySelector('.logo');
    if (logo) {
      logo.classList.remove('up');
      void logo.offsetWidth;
      logo.classList.add('up');
    }
    setTimeout(function () { if (note) { note.remove(); note = null; } }, 4000);
  });
})();
