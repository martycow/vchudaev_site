// Open linked engineering notes on direct visits, history navigation and repeat clicks.
function revealNote(hash) {
  if (!hash.startsWith('#note-')) return;
  const note = document.getElementById(hash.slice(1));
  if (!(note instanceof HTMLDetailsElement)) return;
  note.open = true;
  note.querySelector('summary')?.focus({ preventScroll: true });
}
window.addEventListener('hashchange', () => revealNote(location.hash));
document.querySelectorAll('.read-note').forEach(link => {
  link.addEventListener('click', event => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) revealNote(link.hash);
  });
});
revealNote(location.hash);
