(() => {
  const $ = id => document.getElementById(id);
  let settings = { words: [], enabled: true };
  let writes = Promise.resolve();
  let storageRevision = 0;
  const fromStorage = stored => ({ words: VeilMatcher.normalize(stored?.words), enabled: stored?.enabled !== false });
  function status(message, error = false) { $('status').textContent = message; $('status').classList.toggle('error', error); }
  function render() {
    $('enabled').checked = settings.enabled;
    $('state-text').textContent = settings.enabled ? 'Word protection on' : 'Word protection paused';
    $('count').textContent = settings.words.length;
    $('empty').hidden = settings.words.length > 0;
    $('word-list').replaceChildren(...settings.words.map(word => {
      const chip = document.createElement('div'); chip.className = 'chip';
      const label = document.createElement('span'); label.textContent = word;
      const remove = document.createElement('button'); remove.className = 'remove-word'; remove.type = 'button';
      remove.setAttribute('aria-label', `Remove ${word}`);
      remove.addEventListener('click', () => update(current => ({ ...current, words: current.words.filter(item => item !== word) }), 'Word removed'));
      chip.append(label, remove); return chip;
    }));
  }
  function validate(settings) {
    if (settings.words.length > 500) throw new Error('Please keep your list to 500 words or phrases.');
    if (settings.words.some(word => word.length > 120)) throw new Error('Each word or phrase can be up to 120 characters.');
    return settings;
  }
  function update(change, message, report = status) {
    // The popup and the full Veil page can both be open. Lock the read/modify/write across both.
    writes = writes.then(() => navigator.locks.request('katx-veil-settings', async () => {
      const { settings: stored } = await chrome.storage.local.get('settings');
      const next = validate(change(fromStorage(stored)));
      await chrome.storage.local.set({ settings: next });
      settings = next; render(); report(message); return true;
    })).catch(error => { render(); report(error.message || 'Could not save. Please try again.', true); return false; });
    return writes;
  }
  $('add-form').addEventListener('submit', async event => {
    event.preventDefault();
    const input = $('word-input'); const value = input.value;
    const words = VeilMatcher.normalize(value.split(/[,\n]+/));
    if (!words.length) { status('Enter a word or phrase.', true); return; }
    if (await update(current => ({ ...current, words: VeilMatcher.normalize([...current.words, ...words]) }), 'Saved. Your open pages update automatically.')) {
      if (input.value === value) input.value = '';
      input.focus();
    }
  });
  $('enabled').addEventListener('change', event => {
    const enabled = event.target.checked;
    update(current => ({ ...current, enabled }), enabled ? 'Protection on' : 'Protection paused');
  });

  const importInput = $('legacy-settings');
  const confirmImport = $('confirm-import');
  let reviewed;
  function importStatus(message, error = false) {
    $('import-review').textContent = message;
    $('import-review').classList.toggle('error', error);
  }
  function clearReview() {
    reviewed = undefined;
    confirmImport.hidden = true;
    importStatus('');
  }
  importInput.addEventListener('input', clearReview);
  $('import-form').addEventListener('submit', event => {
    event.preventDefault();
    clearReview();
    try {
      const imported = JSON.parse(importInput.value);
      if (!Array.isArray(imported?.words) || !imported.words.every(word => typeof word === 'string') ||
          typeof imported.enabled !== 'boolean') {
        throw new Error('Use the original Veil settings with a word list and protection state.');
      }
      reviewed = validate(fromStorage(imported));
      const count = reviewed.words.length;
      importStatus(`${count} ${count === 1 ? 'entry' : 'entries'} to merge. Word protection will be ${reviewed.enabled ? 'on' : 'paused'}.`);
      confirmImport.hidden = false;
    } catch (error) {
      importStatus(error instanceof SyntaxError ? 'The settings could not be read as JSON.' : error.message, true);
    }
  });
  confirmImport.addEventListener('click', async () => {
    if (!reviewed) return;
    const { words, enabled } = reviewed;
    confirmImport.disabled = true;
    importInput.readOnly = true;
    try {
      if (await update(current => ({ words: VeilMatcher.normalize([...current.words, ...words]), enabled }),
        'Veil settings imported.', importStatus)) {
        importInput.value = '';
        reviewed = undefined;
        importInput.focus();
        confirmImport.hidden = true;
      }
    } finally {
      confirmImport.disabled = false;
      importInput.readOnly = false;
    }
  });

  const demoWords = ['unexpected', 'magical', 'bittersweet', 'brilliant', 'mysterious', 'delightful', 'surprising', 'unwritten', 'spectacular', 'secret'];
  let demoWord = '';
  function nextDemoWord() {
    const choices = demoWords.filter(word => word !== demoWord);
    demoWord = choices[Math.floor(Math.random() * choices.length)];
    $('preview').firstElementChild.textContent = demoWord;
    $('preview').setAttribute('aria-label', 'Reveal preview');
  }
  VeilMatcher.randomizeParticles($('preview'));
  nextDemoWord();
  $('preview').addEventListener('click', () => {
    const revealed = $('preview').classList.toggle('revealed');
    if (revealed) $('preview').setAttribute('aria-label', `${demoWord}. Hide preview.`);
    else nextDemoWord();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) {
      storageRevision++;
      settings = fromStorage(changes.settings.newValue); render();
    }
  });
  const initialRevision = storageRevision;
  chrome.storage.local.get('settings').then(({ settings: stored }) => {
    if (storageRevision === initialRevision) { settings = fromStorage(stored); render(); }
  }).catch(() => status('Could not load your words. Please reopen Veil.', true));
})();
