// The standalone Veil page follows the tab viewport. The toolbar popup keeps
// its explicit dimensions so Chrome can size it as soon as it opens.
if (location.hash === '#veil') {
  document.documentElement.classList.add('standalone-window');
}
