import './style.css';
import {createClient} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {fields, parseReceipt, maxFee, STUDIO_ID, EXPLORER, FEED} from './model.js';
import {ARCHIVED} from './evidence.js';

const $ = id => document.getElementById(id);
const reader = createClient({chain: studionet});
const SAVE_KEY = 'seismic-desk-studio-pending';
let quote, busy = false, pending;
try { pending = JSON.parse(sessionStorage.getItem(SAVE_KEY)); } catch {}
function persist(value) {
  pending = value;
  try { sessionStorage.setItem(SAVE_KEY, JSON.stringify(value)); } catch {}
}
const writeArgs = q => ({address: q.address, functionName: 'assess', args: [q.event], value: 0n});
const getFields = () => fields($('contract').value.trim(), $('event').value.trim());
const say = text => { $('notice').textContent = text; };
const provider = () => window.okxwallet?.ethereum ?? window.okxwallet ?? window.ethereum ??
  window.tokenpocket?.ethereum ?? window.tokenpocket ?? null;
const deadline = (promise, ms = 18000) => {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('Network response timed out.')), ms);
  })]).finally(() => clearTimeout(timer));
};
function controls() {
  $('read').disabled = busy;
  $('prepare').disabled = busy || !!pending;
  $('send').hidden = !quote;
  $('send').disabled = busy || !!pending;
  $('check').hidden = !pending?.hash;
  $('check').disabled = busy;
  $('txlink').hidden = !pending?.hash && !$('txlink').dataset.finished;
  if (pending?.hash) $('txlink').href = EXPLORER + '/tx/' + pending.hash;
}
async function run(task) {
  if (busy) return;
  busy = true; controls();
  try { await task(); }
  catch (error) { say(String(error.shortMessage || error.message || error).slice(0, 260)); }
  finally { busy = false; controls(); }
}
const REASON_LABELS = {
  advisory: 'Meets the review threshold — advisory issued',
  informational_below_threshold: 'Reviewed, but below the review threshold',
};
function render(raw, event) {
  const receipt = $('receipt');
  receipt.replaceChildren();
  const x = parseReceipt(raw, event);
  if (!x) { receipt.textContent = 'No finalized receipt for this event.'; return false; }
  const value = document.createElement('div');
  value.className = 'value';
  value.textContent = 'M ' + x.magnitude + ' · ' + x.advisory_tier;
  const badge = document.createElement('div');
  badge.className = 'badge-line';
  badge.textContent = REASON_LABELS[x.reason];
  const details = document.createElement('dl');
  const rows = [
    ['Decision', REASON_LABELS[x.reason]],
    ['Advisory tier', x.advisory_tier.charAt(0).toUpperCase() + x.advisory_tier.slice(1)],
    ['Magnitude scale', x.magnitude_type],
    ['Review threshold', 'M ' + (x.review_mag10 / 10)],
    ['USGS status', x.status],
    ['Hypocentral depth', x.depth_km + ' km'],
    ['Tsunami flag', x.tsunami_review ? 'Set — verify with the tsunami authority' : 'Not set'],
    ['Place', x.place],
    ['Origin (UTC)', x.occurred_at],
    ['Last reviewed (UTC)', x.reviewed_at],
  ];
  for (const [key, val] of rows) {
    const dt = document.createElement('dt'); dt.textContent = key;
    const dd = document.createElement('dd'); dd.textContent = val;
    details.append(dt, dd);
  }
  const link = document.createElement('a');
  link.href = 'https://earthquake.usgs.gov/earthquakes/eventpage/' + x.event_id;
  link.textContent = 'Official USGS event evidence ↗';
  link.target = '_blank'; link.rel = 'noopener noreferrer';
  const cite = document.createElement('div');
  cite.className = 'rule';
  cite.textContent = 'Consensus source: ' + FEED;
  receipt.append(value, badge, details, link, cite);
  return true;
}
async function livePolicy(q) {
  const raw = await deadline(reader.readContract({
    address: q.address, functionName: 'policy', args: [],
    transactionHashVariant: 'latest-final',
  }));
  const p = JSON.parse(raw);
  if (p.source !== FEED || !Number.isInteger(p.review_mag10) ||
      !Number.isInteger(p.maximum_depth_km)) {
    throw Error('Address did not return a Seismic Advisory Desk policy.');
  }
  $('rule').textContent = 'On-chain policy: review at M ' + (p.review_mag10 / 10) +
    ' · depth ceiling ' + p.maximum_depth_km + ' km · only ' + p.status_rule + ' events.';
  return p;
}
async function read(q) {
  $('receipt').textContent = 'Reading finalized state…';
  try {
    await livePolicy(q);
    const raw = await deadline(reader.readContract({
      address: q.address, functionName: 'advisory', args: [q.event],
      transactionHashVariant: 'latest-final',
    }));
    return render(raw, q.event);
  } catch (error) {
    $('receipt').textContent = 'No verified receipt displayed.';
    throw error;
  }
}
function resetView() {
  quote = null;
  $('receipt').textContent = 'No finalized receipt loaded.';
  $('rule').textContent = 'Read the live policy to verify the selected address.';
  controls();
}
for (const id of ['contract', 'event']) $(id).addEventListener('input', resetView);
for (const button of document.querySelectorAll('[data-id]')) {
  button.onclick = () => { $('event').value = button.dataset.id; resetView(); };
}
$('read').onclick = () => run(async () => {
  const ok = await read(getFields());
  say(ok ? 'Loaded from finalized Studio state.' : 'No finalized advisory recorded yet.');
});
for (const button of document.querySelectorAll('[data-archived]')) {
  button.onclick = () => {
    const id = button.dataset.archived;
    $('event').value = id;
    resetView();
    render(JSON.stringify(ARCHIVED[id]), id);
    $('rule').textContent = 'Archived capture from 18 Dec 2026 — not a live on-chain read.';
    say('Showing the labelled archived sample. Feed records may have aged out.');
  };
}
const STUDIO_CHAIN = {
  chainId: '0xf22f',
  chainName: 'GenLayer Studio',
  nativeCurrency: {name: 'GEN', symbol: 'GEN', decimals: 18},
  rpcUrls: ['https://studio.genlayer.com/api'],
  blockExplorerUrls: ['https://explorer-studio.genlayer.com'],
};
async function ensureStudioChain(wallet) {
  const current = BigInt(await wallet.request({method: 'eth_chainId'}));
  if (current === STUDIO_ID) return;
  try {
    await wallet.request({method: 'wallet_switchEthereumChain',
                          params: [{chainId: STUDIO_CHAIN.chainId}]});
  } catch (error) {
    const code = error?.code ?? error?.data?.originalError?.code;
    if (code !== 4902) {
      throw Error('Switch your wallet to GenLayer Studio (chain 61999). No spend was requested.');
    }
    await wallet.request({method: 'wallet_addEthereumChain', params: [STUDIO_CHAIN]});
  }
  const after = BigInt(await wallet.request({method: 'eth_chainId'}));
  if (after !== STUDIO_ID) {
    throw Error('Wallet is still on chain ' + after + '. Select GenLayer Studio (61999).');
  }
}
async function checkWallet(providerValue, expected) {
  if (!providerValue?.request) throw Error('Connect OKX or another browser wallet first.');
  await ensureStudioChain(providerValue);
  const account = (await providerValue.request({method: 'eth_accounts'}))[0];
  if (!account || expected && account.toLowerCase() !== expected.toLowerCase()) {
    throw Error('Wallet account changed or is disconnected.');
  }
  return account;
}
$('prepare').onclick = () => run(async () => {
  if (pending) throw Error('A previous transaction is pending. Check the Explorer first.');
  const q = getFields();
  const p = provider();
  if (!p?.request) {
    throw Error('No browser wallet detected. Open this page in Chrome or Edge with OKX or MetaMask installed and unlocked.');
  }
  // Ask for accounts in the click handler before any await, otherwise the
  // browser/wallet can suppress the popup because the user gesture expired.
  const requested = await p.request({method: 'eth_requestAccounts'});
  if (!requested?.[0]) throw Error('The wallet did not share an account.');
  const account = await checkWallet(p);
  if (await read(q)) { say('This advisory is already finalized. No new transaction is necessary.'); return; }
  const writer = createClient({chain: studionet, account, provider: p});
  const fees = await deadline(writer.estimateTransactionFeesForWrite(writeArgs(q)));
  const fee = maxFee(fees);
  quote = { ...q, p, account, fees, until: Date.now() + 60000 };
  say('Fee deposit estimate: ' + (Number(fee) / 1e18).toFixed(8) +
    ' test GEN. No payout. Review and confirm only in your wallet.');
});
async function check() {
  const q = pending;
  if (!q?.hash) return;
  if (!(await read(q))) {
    const tx = await deadline(reader.getTransaction({hash: q.hash}), 14000);
    if ((tx?.statusName ?? tx?.status) !== 'FINALIZED') {
      say('Not final yet. Do not resend.'); return;
    }
    if (!(await read(q))) {
      $('txlink').dataset.finished = 'yes';
      persist(null);
      say('Finalized without a recorded advisory. Inspect the transaction.');
      return;
    }
  }
  $('txlink').dataset.finished = 'yes';
  persist(null);
  say('Finalized and the seismic advisory is readable.');
}
$('check').onclick = () => run(check);
$('send').onclick = () => run(async () => {
  const q = quote; quote = null;
  if (!q || pending || Date.now() > q.until) throw Error('Prepare a fresh quote.');
  const selected = getFields();
  if (selected.address !== q.address || selected.event !== q.event) {
    throw Error('Inputs changed. Prepare again.');
  }
  await checkWallet(q.p, q.account);
  const writer = createClient({chain: studionet, account: q.account, provider: q.p});
  persist({address: q.address, event: q.event});
  say('Waiting for wallet confirmation.');
  let hash;
  try {
    hash = await writer.writeContract({
      ...writeArgs(q), fees: q.fees,
      validUntil: BigInt(Math.floor(Date.now() / 1000) + 150),
    });
  } catch (error) {
    if (error.code === 4001 || error.cause?.code === 4001) {
      persist(null); throw Error('Wallet request declined.');
    }
    throw Error('Could not verify broadcast. Check wallet activity before trying again.');
  }
  if (!/^0x[0-9a-f]{64}$/i.test(hash)) {
    throw Error('No verified transaction hash. Check wallet activity before retrying.');
  }
  persist({address: q.address, event: q.event, hash});
  say('Broadcast. Check finality before sending again.');
  controls();
  await check();
});

// Studio (Studionet, chain 61999) deployment address is pinned on the public
// page; local previews accept ?contract=0x… for another deployment.
const publishedAddress = '0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac';
const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
const urlAddress = local ? new URL(location.href).searchParams.get('contract') : publishedAddress;
if (!local && publishedAddress) $('contract').readOnly = true;
if (/^0x[0-9a-fA-F]{40}$/.test(urlAddress)) $('contract').value = urlAddress;
if (pending) {
  $('contract').value = pending.address;
  $('event').value = pending.event;
  say(pending.hash ? 'Check finality for the saved transaction.' :
    'Broadcast status is unknown. Check wallet activity before sending again.');
}

async function refreshWalletStatus() {
  const el = $('wallet');
  if (!el) return;
  const p = provider();
  if (!p?.request) {
    el.textContent = 'No wallet detected. Open in Chrome/Edge with OKX or MetaMask installed.';
    return;
  }
  try {
    const accounts = await p.request({method: 'eth_accounts'});
    const chain = BigInt(await p.request({method: 'eth_chainId'}));
    if (!accounts[0]) {
      el.textContent = 'Wallet found but locked. Unlock it, then prepare a transaction.';
    } else {
      const base = 'Wallet ' + accounts[0].slice(0, 6) + '…' + accounts[0].slice(-4) + ' · chain ' + chain;
      el.textContent = chain === STUDIO_ID ? base + ' ✓' : base + ' — wrong chain, Prepare will switch it';
    }
  } catch (error) {
    el.textContent = 'Wallet detected but not readable: ' + String(error.message || error).slice(0, 80);
  }
}

controls();
refreshWalletStatus();
