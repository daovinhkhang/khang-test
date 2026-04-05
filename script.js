const input = document.getElementById('messageInput');
const runBtn = document.getElementById('runBtn');
const mutateBtn = document.getElementById('mutateBtn');
const charCount = document.getElementById('charCount');
const hashHex = document.getElementById('hashHex');
const shaPreview = document.getElementById('shaPreview');
const bitGrid = document.getElementById('bitGrid');
const steps = document.getElementById('steps');
const avalanche = document.getElementById('avalanche');

function djb2Details(text) {
  let hash = 5381 >>> 0;
  const stepList = [];

  for (const char of text) {
    const code = char.codePointAt(0);
    const previous = hash >>> 0;
    hash = (((hash << 5) + hash) + code) >>> 0;
    stepList.push({ char, code, previous, next: hash >>> 0 });
  }

  return { hash: hash >>> 0, stepList };
}

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function toBits(value) {
  return (value >>> 0).toString(2).padStart(32, '0').split('');
}

function countBitDiff(a, b) {
  const bitsA = toBits(a);
  const bitsB = toBits(b);
  return bitsA.reduce((sum, bit, index) => sum + Number(bit !== bitsB[index]), 0);
}

function mutateText(text) {
  if (!text) return '!';
  const chars = Array.from(text);
  const last = chars.pop();
  const code = last.codePointAt(0);
  const next = String.fromCodePoint(code === 126 ? 33 : code + 1);
  return chars.join('') + next;
}

function renderBits(hash) {
  bitGrid.innerHTML = '';
  toBits(hash).forEach((bit, index) => {
    const cell = document.createElement('div');
    cell.className = `bit ${bit === '1' ? 'on' : ''}`;
    cell.textContent = bit;
    cell.title = `bit ${index + 1}`;
    bitGrid.appendChild(cell);
  });
}

function renderSteps(stepList) {
  steps.innerHTML = '';

  if (!stepList.length) {
    steps.innerHTML = '<div class="step-card"><small>No characters yet</small><strong>Enter text to see the running hash.</strong></div>';
    return;
  }

  stepList.forEach((step, index) => {
    const card = document.createElement('article');
    card.className = 'step-card';
    card.innerHTML = `
      <small>Step ${index + 1}</small>
      <strong>Character: ${step.char === ' ' ? '[space]' : step.char}</strong>
      <small>Code point</small>
      <strong>${step.code}</strong>
      <small>Running hash</small>
      <strong>0x${step.previous.toString(16).padStart(8, '0')} -> 0x${step.next.toString(16).padStart(8, '0')}</strong>
    `;
    steps.appendChild(card);
  });
}

function renderAvalanche(baseText, baseHash, variantText, variantHash, baseSha, variantSha) {
  avalanche.innerHTML = '';
  const changedBits = countBitDiff(baseHash, variantHash);

  const rows = [
    { label: 'Original', text: baseText, hash: `0x${baseHash.toString(16).padStart(8, '0')}`, sha: `${baseSha.slice(0, 16)}...` },
    { label: 'Mutated', text: variantText, hash: `0x${variantHash.toString(16).padStart(8, '0')}`, sha: `${variantSha.slice(0, 16)}...` },
    { label: 'Bit Difference', text: `${changedBits} / 32 bits changed`, hash: 'DJB2 avalanche view', sha: 'SHA-256 also changes completely' }
  ];

  rows.forEach((row) => {
    const block = document.createElement('div');
    block.className = 'compare-line';
    block.innerHTML = `
      <span>${row.label}</span>
      <strong>${row.text}</strong>
      <code>${row.hash}</code>
      <code>${row.sha}</code>
    `;
    avalanche.appendChild(block);
  });
}

async function render() {
  const text = input.value;
  const { hash, stepList } = djb2Details(text);
  const mutated = mutateText(text);
  const { hash: mutatedHash } = djb2Details(mutated);

  const [baseSha, variantSha] = await Promise.all([sha256(text), sha256(mutated)]);

  charCount.textContent = String(Array.from(text).length);
  hashHex.textContent = `0x${hash.toString(16).padStart(8, '0')}`;
  shaPreview.textContent = `${baseSha.slice(0, 12)}...`;

  renderBits(hash);
  renderSteps(stepList);
  renderAvalanche(text || '[empty]', hash, mutated, mutatedHash, baseSha, variantSha);
}

runBtn.addEventListener('click', render);
mutateBtn.addEventListener('click', () => {
  input.value = mutateText(input.value);
  render();
});

document.querySelectorAll('.sample-chip').forEach((button) => {
  button.addEventListener('click', () => {
    input.value = button.dataset.sample || '';
    render();
  });
});

input.addEventListener('input', () => {
  charCount.textContent = String(Array.from(input.value).length);
});

render();
