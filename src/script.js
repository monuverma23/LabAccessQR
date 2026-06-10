(() => {
  const STORAGE_KEYS = {
    session: 'iet_qr_session',
    access: 'iet_active_access',
    records: 'iet_roll_lab_records',
  };

  const TEMPLATE_ROWS = [
    { rollNumber: '21CS001', labNumber: 'LAB-A1' },
    { rollNumber: '21CS002', labNumber: 'LAB-A2' },
    { rollNumber: '21EC014', labNumber: 'LAB-B1' },
    { rollNumber: '22EE003', labNumber: 'LAB-C4' },
    { rollNumber: '23ME008', labNumber: 'LAB-D2' },
  ];

  const state = {
    sessionToken: '',
    shareUrl: '',
    authenticated: false,
    records: [],
    previewRows: [],
  };

  const elements = {};

  document.addEventListener('DOMContentLoaded', initialize);

  function initialize() {
    cacheElements();
    state.records = loadRecords();
    state.sessionToken = ensureSessionToken();
    state.shareUrl = buildShareUrl(state.sessionToken);
    syncAuthentication();
    bindEvents();
    renderAll();
  }

  function cacheElements() {
    const ids = [
      'metricRecords',
      'metricSession',
      'sessionChip',
      'authChip',
      'fileChip',
      'uploadStatus',
      'mappingSummary',
      'loginLink',
      'qrImage',
      'qrFallback',
      'mappingFile',
      'regenerateQrButton',
      'copyLinkButton',
      'downloadTemplateButton',
      'lookupForm',
      'rollInput',
      'lookupButton',
      'studentHint',
      'resultPanel',
      'mappingPreview',
    ];

    ids.forEach((id) => {
      elements[id] = document.getElementById(id);
    });
  }

  function bindEvents() {
    elements.mappingFile.addEventListener('change', handleMappingUpload);
    elements.regenerateQrButton.addEventListener('click', regenerateSession);
    elements.copyLinkButton.addEventListener('click', copyShareLink);
    elements.downloadTemplateButton.addEventListener('click', downloadTemplate);
    elements.lookupForm.addEventListener('submit', handleLookup);

    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEYS.session || event.key === STORAGE_KEYS.access) {
        state.sessionToken = ensureSessionToken();
        state.shareUrl = buildShareUrl(state.sessionToken);
        syncAuthentication();
        renderSession();
      }

      if (event.key === STORAGE_KEYS.records) {
        state.records = loadRecords();
        renderRecords();
      }
    });
  }

  function renderAll() {
    renderSession();
    renderRecords();
    renderLookupState();
    renderDefaultResult();
    updateMetrics();
  }

  function ensureSessionToken() {
    const stored = readStorage(STORAGE_KEYS.session, null);

    if (stored && stored.token) {
      return stored.token;
    }

    const token = createSessionToken();
    writeStorage(STORAGE_KEYS.session, {
      token,
      createdAt: new Date().toISOString(),
    });
    return token;
  }

  function regenerateSession() {
    const token = createSessionToken();
    state.sessionToken = token;
    state.shareUrl = buildShareUrl(token);
    state.authenticated = false;
    writeStorage(STORAGE_KEYS.session, {
      token,
      createdAt: new Date().toISOString(),
    });
    removeStorage(STORAGE_KEYS.access);
    renderSession();
    renderLookupState();
    renderDefaultResult();
    updateMetrics();
    setStatus('QR regenerated. Share the new link with students.', false);
  }

  function syncAuthentication() {
    const urlToken = new URL(window.location.href).searchParams.get('session');
    const storedAccess = readStorage(STORAGE_KEYS.access, '');

    if (storedAccess && storedAccess !== state.sessionToken) {
      removeStorage(STORAGE_KEYS.access);
    }

    const matchesSession = urlToken === state.sessionToken || storedAccess === state.sessionToken;

    state.authenticated = matchesSession;

    if (matchesSession) {
      writeStorage(STORAGE_KEYS.access, state.sessionToken);
    }
  }

  function renderSession() {
    const qrImage = elements.qrImage;
    const qrFallback = elements.qrFallback;
    const loginLink = elements.loginLink;
    const qrUrl = buildQrCodeUrl(state.shareUrl);

    loginLink.textContent = state.shareUrl;
    elements.sessionChip.textContent = `Session ${state.sessionToken.slice(0, 8)}`;
    elements.fileChip.textContent = state.records.length ? 'Mapping ready' : 'No import yet';
    qrImage.alt = `QR code for session ${state.sessionToken}`;
    qrFallback.hidden = true;
    qrImage.style.display = 'block';
    qrImage.src = qrUrl;
    qrImage.onerror = () => {
      qrImage.style.display = 'none';
      qrFallback.hidden = false;
      qrFallback.textContent = state.shareUrl;
    };
    updateMetrics();
  }

  function renderRecords() {
    updateMetrics();

    if (!state.records.length) {
      elements.mappingSummary.textContent = 'No mapping records loaded yet.';
      elements.uploadStatus.textContent = 'Waiting for a file upload.';
      renderPreview([]);
      return;
    }

    elements.mappingSummary.textContent = `${state.records.length} roll-to-lab records loaded.`;
    elements.uploadStatus.textContent = `Imported ${state.records.length} records from local storage.`;
    renderPreview(state.records);
  }

  function renderPreview(records) {
    const preview = elements.mappingPreview;
    preview.replaceChildren();

    const rows = records.length ? records.slice(0, 8) : TEMPLATE_ROWS;
    rows.forEach((row) => {
      const item = document.createElement('div');
      item.className = 'preview-item';

      const roll = document.createElement('span');
      roll.className = 'preview-roll';
      roll.textContent = row.rollNumber;

      const lab = document.createElement('span');
      lab.className = 'preview-lab';
      lab.textContent = row.labNumber;

      item.append(roll, lab);
      preview.appendChild(item);
    });

    if (!records.length) {
      const note = document.createElement('p');
      note.className = 'preview-note';
      note.textContent = 'Upload a file to replace the template preview with your own lab mapping.';
      preview.appendChild(note);
    }
  }

  function renderLookupState() {
    const locked = !state.authenticated;
    elements.rollInput.disabled = locked;
    elements.lookupButton.disabled = locked;

    elements.authChip.textContent = locked ? 'Scan QR to unlock' : 'Authenticated';
    elements.authChip.className = locked ? 'chip chip-neutral' : 'chip chip-success';
    elements.studentHint.textContent = locked
      ? 'Scan the active QR code. When the session link opens on this device, the lookup form becomes available.'
      : 'Authenticated. Enter your roll number to see the assigned lab.';
  }

  function renderDefaultResult() {
    setResult('neutral', 'Waiting for a roll number.', 'Authenticate with the QR first, then enter the pre-assigned roll number to reveal the lab.');
  }

  async function handleMappingUpload(event) {
    const file = event.target.files && event.target.files[0];

    if (!file) {
      return;
    }

    try {
      const text = await readUploadText(file);
      const parsed = parseMappingText(text);

      if (!parsed.length) {
        throw new Error('No roll and lab pairs were found. Use a CSV or text-based PDF with at least two columns.');
      }

      state.records = parsed;
      writeStorage(STORAGE_KEYS.records, parsed);
      elements.fileChip.textContent = file.name;
      elements.uploadStatus.textContent = `Imported ${parsed.length} records from ${file.name}.`;
      elements.mappingSummary.textContent = `${parsed.length} roll-to-lab records loaded.`;
      renderPreview(parsed);
      updateMetrics();
      setResult('success', 'Mapping imported successfully.', `Loaded ${parsed.length} records from ${file.name}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to parse the uploaded file.';
      elements.uploadStatus.textContent = message;
      setResult('error', 'Import failed.', message);
    } finally {
      event.target.value = '';
    }
  }

  async function handleLookup(event) {
    event.preventDefault();

    if (!state.authenticated) {
      setResult('error', 'Access locked.', 'Scan the QR code before trying to look up a roll number.');
      return;
    }

    const rollValue = normalizeRoll(elements.rollInput.value);

    if (!rollValue) {
      setResult('error', 'Enter a roll number.', 'The lookup field cannot be empty.');
      return;
    }

    const match = state.records.find((row) => normalizeRoll(row.rollNumber) === rollValue);

    if (!match) {
      setResult('error', 'Roll number not found.', `No lab mapping exists for ${rollValue}. Check the roll number and try again.`);
      return;
    }

    state.previewRows = [match];
    setResult('success', 'Lab number found.', `Roll ${match.rollNumber} is assigned to ${match.labNumber}.`);
  }

  function copyShareLink() {
    const value = state.shareUrl;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value)
        .then(() => {
          setStatus('Share link copied to clipboard.', false);
        })
        .catch(() => fallbackCopy(value));
      return;
    }

    fallbackCopy(value);
  }

  function fallbackCopy(value) {
    const temp = document.createElement('textarea');
    temp.value = value;
    temp.setAttribute('readonly', 'true');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    document.execCommand('copy');
    document.body.removeChild(temp);
    setStatus('Share link copied to clipboard.', false);
  }

  function downloadTemplate() {
    const rows = [
      ['roll_number', 'lab_number'],
      ...TEMPLATE_ROWS.map((row) => [row.rollNumber, row.labNumber]),
    ];

    const csv = rows.map((row) => row.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'roll-lab-template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus('Template downloaded.', false);
  }

  function setResult(kind, title, description) {
    const panel = elements.resultPanel;
    panel.className = `result-panel result-${kind}`;
    panel.replaceChildren();

    const kicker = document.createElement('span');
    kicker.className = 'result-kicker';
    kicker.textContent = 'Result';

    const heading = document.createElement('h3');
    heading.textContent = title;

    const body = document.createElement('p');
    body.textContent = description;

    panel.append(kicker, heading, body);
  }

  function setStatus(message, isError) {
    elements.uploadStatus.textContent = message;
    elements.uploadStatus.dataset.state = isError ? 'error' : 'info';
  }

  function updateMetrics() {
    elements.metricRecords.textContent = String(state.records.length);
    elements.metricSession.textContent = state.sessionToken ? '1' : '0';
  }

  function buildShareUrl(token) {
    const url = new URL(window.location.href);
    url.searchParams.set('session', token);
    url.hash = '';
    return url.toString();
  }

  function buildQrCodeUrl(text) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=12&data=${encodeURIComponent(text)}`;
  }

  function normalizeRoll(value) {
    return String(value || '')
      .trim()
      .replace(/\s+/g, '')
      .toUpperCase();
  }

  function normalizeLab(value) {
    return String(value || '').trim();
  }

  function createSessionToken() {
    const bytes = new Uint8Array(12);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = Math.floor(Math.random() * 256);
      }
    }

    return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function loadRecords() {
    const stored = readStorage(STORAGE_KEYS.records, []);
    if (!Array.isArray(stored)) {
      return [];
    }

    return stored
      .map((row) => ({
        rollNumber: normalizeRoll(row.rollNumber),
        labNumber: normalizeLab(row.labNumber),
      }))
      .filter((row) => row.rollNumber && row.labNumber);
  }

  function parseMappingText(text) {
    const cleanText = String(text || '').replace(/\u0000/g, ' ').replace(/\r/g, '\n');
    const lines = cleanText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const rows = [];

    for (const line of lines) {
      const parsed = parseMappingLine(line);
      if (parsed) {
        rows.push(parsed);
      }
    }

    if (!rows.length) {
      const fallbackRegex = /([A-Z0-9/-]{2,})\s*[,;|\t]\s*([A-Z0-9/-]{1,})/gi;
      let match;
      while ((match = fallbackRegex.exec(cleanText)) !== null) {
        const roll = normalizeRoll(match[1]);
        const lab = normalizeLab(match[2]);
        if (roll && lab) {
          rows.push({ rollNumber: roll, labNumber: lab });
        }
      }
    }

    return dedupeRecords(rows);
  }

  function parseMappingLine(line) {
    const labelled = line.match(/roll(?:\s*(?:no\.?|number))?\s*[:=-]?\s*([A-Z0-9/-]+).*lab(?:\s*(?:no\.?|number))?\s*[:=-]?\s*([A-Z0-9/-]+)/i);
    if (labelled) {
      return {
        rollNumber: normalizeRoll(labelled[1]),
        labNumber: normalizeLab(labelled[2]),
      };
    }

    if (/roll/i.test(line) && /lab/i.test(line) && !/\d/.test(line)) {
      return null;
    }

    const delimiter = detectDelimiter(line);
    const parts = splitLine(line, delimiter);

    if (parts.length >= 2) {
      if (parts.some((part) => /roll/i.test(part)) && parts.some((part) => /lab/i.test(part))) {
        return null;
      }

      const rollNumber = normalizeRoll(parts[0]);
      const labNumber = normalizeLab(parts[1]);

      if (rollNumber && labNumber) {
        return { rollNumber, labNumber };
      }
    }

    const spaced = line.split(/\s{2,}|\t+/).map((value) => value.trim()).filter(Boolean);
    if (spaced.length >= 2) {
      const rollNumber = normalizeRoll(spaced[0]);
      const labNumber = normalizeLab(spaced[1]);
      if (rollNumber && labNumber) {
        return { rollNumber, labNumber };
      }
    }

    return null;
  }

  function dedupeRecords(records) {
    const map = new Map();

    records.forEach((record) => {
      const rollNumber = normalizeRoll(record.rollNumber);
      const labNumber = normalizeLab(record.labNumber);

      if (rollNumber && labNumber) {
        map.set(rollNumber, { rollNumber, labNumber });
      }
    });

    return Array.from(map.values());
  }

  function detectDelimiter(line) {
    if (line.includes('\t')) {
      return '\t';
    }
    if (line.includes(';')) {
      return ';';
    }
    if (line.includes('|')) {
      return '|';
    }
    if (line.includes(',')) {
      return ',';
    }
    return null;
  }

  function splitLine(line, delimiter) {
    if (!delimiter) {
      return line.split(/\s+/).filter(Boolean);
    }

    const cells = [];
    let current = '';
    let quoted = false;

    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];

      if (char === '"') {
        quoted = !quoted;
        continue;
      }

      if (char === delimiter && !quoted) {
        cells.push(current.trim());
        current = '';
        continue;
      }

      current += char;
    }

    if (current) {
      cells.push(current.trim());
    }

    return cells.filter(Boolean);
  }

  async function readUploadText(file) {
    const name = file.name.toLowerCase();

    if (name.endsWith('.pdf')) {
      const buffer = await file.arrayBuffer();
      const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
      const latin1 = new TextDecoder('latin1').decode(buffer);

      if (utf8.length >= latin1.length * 0.75 && /[A-Za-z0-9]/.test(utf8)) {
        return utf8;
      }

      return latin1;
    }

    return file.text();
  }

  function csvEscape(value) {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        return fallback;
      }
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage failures in private or restricted browsing modes.
    }
  }

  function removeStorage(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage failures in private or restricted browsing modes.
    }
  }
})();