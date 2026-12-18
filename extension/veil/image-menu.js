(() => {
  'use strict';
  // Running at document_start lets Chrome's native menu win over page handlers.
  // Only intercept actual image elements: page menus elsewhere keep working.
  function onImage(event) {
    return event.composedPath().some(node =>
      node instanceof HTMLImageElement ||
      (node instanceof HTMLInputElement && node.type === 'image')
    );
  }
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'contextmenu']) {
    window.addEventListener(type, event => {
      if ((type === 'contextmenu' || event.button === 2) && onImage(event)) {
        // Do not preventDefault(): Chrome must still show its native menu.
        event.stopImmediatePropagation();
      }
    }, true);
  }
})();
