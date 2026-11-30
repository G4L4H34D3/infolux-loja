// INFOLUX · Monte seu PC Gamer (teste). Código próprio; dados reais da loja.
const WA = '5566992070127';
const ON_STORE = /(^|\.)loja\.infolux\.app$/.test(location.hostname);
const STORE = ON_STORE ? new URL('../', location.href).href : 'https://loja.infolux.app/produtos/';
const $ = s => document.querySelector(s);
const money = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const img = p => /^https?:/.test(p || '') ? p : STORE + String(p || 'assets/logo-infolux.svg').replace(/^(\.\.\/)+/, '');
const pageUrl = slug => STORE + 'produtos/' + encodeURIComponent(slug) + '.html';

const SLOTS = [
  { k: 'cpu', n: 'Processador', ic: 'CP', st: 'interno', req: true },
  { k: 'placa_mae', n: 'Placa-mãe', ic: 'PM', st: 'interno', req: true },
  { k: 'ram', n: 'Memória RAM', ic: 'RA', st: 'interno', req: true, qty: [1, 2, 4] },
  { k: 'gpu', n: 'Placa de vídeo', ic: 'GV', st: 'interno' },
  { k: 'armazenamento', n: 'SSD / HD', ic: 'SS', st: 'interno', req: true },
  { k: 'cooler', n: 'Cooler do processador', ic: 'CO', st: 'interno' },
  { k: 'pasta', n: 'Pasta térmica', ic: 'PT', st: 'interno' },
  { k: 'fonte', n: 'Fonte', ic: 'FO', st: 'interno', req: true },
  { k: 'gabinete', n: 'Gabinete', ic: 'GB', st: 'interno', req: true },
  { k: 'ventoinhas', n: 'Ventoinhas', ic: 'VE', st: 'interno' },
  { k: 'monitor', n: 'Monitor', ic: 'MO', st: 'setup', scene: 'setup_monitor' },
  { k: 'teclado', n: 'Teclado', ic: 'TE', st: 'setup', scene: 'setup_teclado' },
  { k: 'mouse', n: 'Mouse', ic: 'MS', st: 'setup', scene: 'setup_mouse' },
  { k: 'combo', n: 'Kit teclado + mouse', ic: 'KT', st: 'setup' },
  { k: 'headset', n: 'Headset', ic: 'HS', st: 'setup', scene: 'setup_headset' },
  { k: 'mousepad', n: 'Mousepad', ic: 'MP', st: 'setup', scene: 'setup_mousepad' },
  { k: 'webcam', n: 'Webcam', ic: 'WC', st: 'setup', scene: 'setup_webcam' },
  { k: 'caixa_som', n: 'Caixa de som', ic: 'CX', st: 'setup', scene: 'setup_caixa_som' },
  { k: 'microfone', n: 'Microfone', ic: 'MI', st: 'setup', scene: 'setup_microfone' },
  { k: 'cadeira', n: 'Cadeira gamer', ic: 'CD', st: 'setup', scene: 'setup_cadeira' },
];
const SLOT = Object.fromEntries(SLOTS.map(s => [s.k, s]));

let CAT = [], BY = {}, BYID = {}, sel = {}, cpuAsk = false, active = 'cpu', stage = 'interno', scene = null, mode = 'loading', catalogMeta = {};
const timings = { t0: performance.now() };

// ---------- dados ----------
async function loadCatalog() {
  const [cat, prices] = await Promise.all([
    fetch('data/catalogo.json?v=2', { cache: 'no-cache' }).then(r => r.json()),
    fetch(STORE + 'data/prices.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null),
  ]);
  catalogMeta = { gerado_em: cat.gerado_em, precosAoVivo: !!prices };
  CAT = cat.itens.map(it => {
    if (prices) { const p = prices[it.id]; it.price = p && p.slug === it.slug && Number(p.price) > 0 ? Number(p.price) : null; }
    return it;
  });
  BY = {}; BYID = {};
  for (const it of CAT) { (BY[it.slot] ||= []).push(it); BYID[it.id] = it; }
  for (const k in BY) BY[k].sort((a, b) => (a.price == null) - (b.price == null) || (b.stock || 0) - (a.stock || 0) || (a.price || 0) - (b.price || 0));
  timings.catalog = Math.round(performance.now() - timings.t0);
}
const item = k => sel[k] ? BYID[sel[k].id] : null;
const qtyOf = k => sel[k]?.qty || 1;

// ---------- regras ----------
const isIntelSocket = s => /^\d+$/.test(s || '');
const sockLabel = s => s ? (isIntelSocket(s) ? 'LGA' + s : s) : '';
const PLAT = { '775': 8, '1155': 20, '1156': 16, '1150': 26, '1151': 36, '1200': 55, '1700': 75, AM3: 12, 'AM3+': 14, AM4: 55, AM5: 80 };
const TDP = { '775': 65, '1155': 77, '1156': 73, '1150': 84, '1151': 65, '1200': 65, '1700': 125, AM4: 65, AM5: 105 };

function estimate(over = {}) {
  const g = k => (k in over ? over[k] : item(k));
  const mb = g('placa_mae'), ram = g('ram'), gpu = g('gpu'), st = g('armazenamento');
  const sock = mb?.specs.socket;
  const cpu = mb ? (PLAT[sock] ?? 30) : 0;
  const gs = gpu ? (gpu.specs.score ?? 10) : (mb ? 2 : 0);
  const gb = ram ? (ram.specs.gb || 4) * qtyOf('ram') : 0;
  const ramF = Math.min(gb, 32) / 16 * 100;
  const stF = st ? ({ NVMe: 100, 'SSD SATA': 72, HD: 22 }[st.specs.tipo] ?? 50) : 0;
  const jogos = Math.round(Math.min(100, gs * 0.72 + cpu * 0.2 + Math.min(ramF, 100) * 0.08));
  const velocidade = Math.round(Math.min(100, stF * 0.45 + cpu * 0.35 + Math.min(ramF, 100) * 0.2));
  let w = 0;
  if (mb) w += 35 + (TDP[sock] ?? 65);
  if (gpu) w += gpu.specs.watts ?? 75;
  if (ram) w += 4 * qtyOf('ram');
  if (st) w += st.specs.tipo === 'HD' ? 8 : 5;
  if (g('cooler')) w += 4; if (g('ventoinhas')) w += 8;
  const rec = w ? Math.ceil(w * 1.35 / 50) * 50 : 0;
  return { jogos, velocidade, watts: Math.round(w), rec, cpu, gs, gb };
}
const GAMES = [
  ['Valorant', 4.4, 'competitivo'], ['CS2', 3.0, 'competitivo'], ['League of Legends', 4.0, 'leve'], ['Fortnite', 2.2, 'médio'],
  ['Free Fire (emulador)', 2.6, 'leve'], ['Minecraft', 2.8, 'leve'], ['GTA V', 1.9, 'médio'], ['Warzone', 1.25, 'pesado'],
];
function fpsFor(e, k) {
  if (!e.cpu) return null;
  const idx = Math.min(e.gs * 0.85 + e.cpu * 0.25, e.cpu * 1.7 + 8);
  let f = idx * k; if (e.gb && e.gb < 8) f *= 0.7; if (!e.gb) return null;
  return Math.max(0, Math.round(f));
}

function socketsOk(cooler, sock) {
  const ss = cooler.specs.sockets; if (!ss || !ss.length || !sock) return true;
  if (ss.includes('*')) return true; if (ss.includes('INTEL')) return isIntelSocket(sock);
  return ss.includes(sock);
}
// motivo de bloqueio de um item considerando o resto da montagem
function blockReason(it) {
  const mb = item('placa_mae'), ram = item('ram'), st = item('armazenamento');
  switch (it.slot) {
    case 'ram': if (mb && it.specs.ddr && mb.specs.ddr && it.specs.ddr !== mb.specs.ddr) return `A placa-mãe usa ${mb.specs.ddr}`; break;
    case 'placa_mae':
      if (ram && it.specs.ddr && ram.specs.ddr && it.specs.ddr !== ram.specs.ddr) return `A memória escolhida é ${ram.specs.ddr}`;
      if (st && st.specs.m2 && !it.specs.m2) return 'O SSD escolhido é M.2 e esta placa não tem slot M.2';
      if (item('cooler') && !socketsOk(item('cooler'), it.specs.socket)) return 'O cooler escolhido não serve neste soquete'; break;
    case 'armazenamento': if (mb && it.specs.m2 && !mb.specs.m2) return 'A placa-mãe não tem slot M.2'; break;
    case 'cooler': if (mb && !socketsOk(it, mb.specs.socket)) return `Não serve no soquete ${sockLabel(mb.specs.socket)}`; break;
    case 'fonte': { const e = estimate({ fonte: null }); if (it.specs.watts && e.watts && it.specs.watts < e.watts) return `Consumo estimado ${e.watts} W é maior que ${it.specs.watts} W`; break; }
  }
  return null;
}
function warnReason(it) {
  if (it.slot === 'fonte') { const e = estimate({ fonte: null }); if (it.specs.watts && e.rec && it.specs.watts < e.rec) return `Abaixo da folga recomendada (${e.rec} W)`; }
  if (it.slot === 'gpu' && it.specs.full_size && item('gabinete')?.specs.form === 'mATX') return 'Placa grande: confirme o espaço no gabinete';
  return null;
}
function compatReport() {
  const out = []; const e = estimate();
  const mb = item('placa_mae');
  for (const s of SLOTS) { const it = item(s.k); if (!it) continue; const b = blockReason(it); if (b) out.push({ lv: 'err', s: s.k, m: `${s.n}: ${b}.` }); const w = warnReason(it); if (w) out.push({ lv: 'warn', s: s.k, m: `${s.n}: ${w}.` }); }
  const ps = item('fonte'), gab = item('gabinete');
  if (!ps && gab?.specs.fonte_inclusa_w) { if (e.watts > gab.specs.fonte_inclusa_w) out.push({ lv: 'err', s: 'fonte', m: `O gabinete vem com fonte de ${gab.specs.fonte_inclusa_w} W, pouco para ${e.watts} W estimados. Escolha uma fonte.` }); }
  if (ps && ps.specs.watts && e.watts) out.push({ lv: 'info', m: `Fonte ${ps.specs.watts} W para ${e.watts} W estimados (folga ${Math.round((ps.specs.watts / e.watts - 1) * 100)}%).` });
  if (mb && !cpuAsk) out.push({ lv: 'warn', s: 'cpu', m: `Processador: a loja ainda não tem processadores no site. Peça no WhatsApp um ${sockLabel(mb.specs.socket)} (${mb.specs.ddr || ''}).` });
  if (mb && cpuAsk) out.push({ lv: 'info', s: 'cpu', m: `Processador ${sockLabel(mb.specs.socket)} será indicado pela INFOLUX no WhatsApp.` });
  if (item('gpu') && gab?.specs.form === 'mATX' && item('gpu').specs.full_size) {}
  const missing = SLOTS.filter(s => s.st === 'interno' && s.req && s.k !== 'cpu' && !item(s.k) && !(s.k === 'fonte' && gab?.specs.fonte_inclusa_w)).map(s => s.n);
  if (missing.length && missing.length < 6) out.push({ lv: 'info', m: 'Falta escolher: ' + missing.join(', ') + '.' });
  if (!out.some(o => o.lv === 'err' || o.lv === 'warn') && mb) out.unshift({ lv: 'ok', m: '✔ Peças compatíveis entre si (checagem pelos dados do site).' });
  if (!Object.keys(sel).length) out.push({ lv: 'info', m: 'Comece pela placa-mãe ou escolha uma montagem pronta lá em cima.' });
  return out;
}

// ---------- UI ----------
function slotSummary(s) {
  if (s.k === 'cpu') return cpuAsk ? 'Indicação da INFOLUX' : 'Consulte no WhatsApp';
  const it = item(s.k); return it ? it.name : (BY[s.k]?.length ? 'Escolher' : 'Consulte no WhatsApp');
}
function renderSlots() {
  const rep = compatReport(); const flag = {}; rep.forEach(r => { if (r.s && (r.lv === 'err' || (r.lv === 'warn' && flag[r.s] !== 'err'))) flag[r.s] = r.lv; });
  let html = '', last = '';
  for (const s of SLOTS) {
    if (s.st !== last) { html += `<li class="slot-sep">${s.st === 'interno' ? 'Etapa 1 · Peças internas' : 'Etapa 2 · Setup / Periféricos'}</li>`; last = s.st; }
    const it = item(s.k); const done = !!it || (s.k === 'cpu' && cpuAsk);
    const pr = it ? (it.price ? money(it.price * qtyOf(s.k)) : 'consulta') : '';
    html += `<li class="slot ${s.k === active ? 'active' : ''} ${done ? 'done' : ''}" data-slot="${s.k}" tabindex="0" role="button" aria-label="${esc(s.n)}">
      <span class="ic">${s.ic}</span><span class="nm">${esc(s.n)}<span class="sel">${esc(slotSummary(s))}</span></span><span class="pr">${pr}</span>${flag[s.k] ? `<span class="flag ${flag[s.k]}"></span>` : ''}</li>`;
  }
  $('#slotList').innerHTML = html;
}
function renderPicker() {
  const s = SLOT[active]; $('#pickTitle').textContent = s.n; $('#pickStage').textContent = s.st === 'interno' ? 'Etapa 1 · Peças internas' : 'Etapa 2 · Setup / Periféricos';
  const list = BY[s.k] || []; const q = $('#pickSearch').value.trim().toLowerCase(); const only = $('#onlyPrice').checked;
  const mb = item('placa_mae');
  if (!list.length) {
    const sockTxt = s.k === 'cpu' && mb ? ` compatível com a placa-mãe (soquete <b>${sockLabel(mb.specs.socket)}</b>)` : '';
    $('#pickHint').innerHTML = '';
    $('#pickList').innerHTML = `<li class="empty-cat"><h3>Consulte a INFOLUX no WhatsApp</h3><p>Ainda não temos ${esc(s.n.toLowerCase())} cadastrado na loja online. A INFOLUX indica um modelo${sockTxt} com preço atualizado.</p>
      ${s.k === 'cpu' ? `<label style="display:flex;gap:8px;justify-content:center;margin:10px 0"><input type="checkbox" id="cpuAsk" ${cpuAsk ? 'checked' : ''}> Incluir “processador a definir” na montagem</label>` : ''}
      <button class="btn primary" type="button" data-ask="${s.k}">Perguntar no WhatsApp</button></li>`;
    return;
  }
  const filt = list.filter(it => (!only || it.price) && (!q || it.name.toLowerCase().includes(q)));
  const nPrice = list.filter(i => i.price).length;
  $('#pickHint').innerHTML = `<b>${list.length}</b> produtos reais da loja · ${nPrice} com preço no site${nPrice < list.length ? ' · os demais com preço sob consulta' : ''}`;
  const cur = sel[s.k]?.id;
  $('#pickList').innerHTML = filt.slice(0, 120).map(it => {
    const b = it.id === cur ? null : blockReason(it); const w = warnReason(it); const sp = it.specs; const tags = [];
    if (sp.socket) tags.push(sockLabel(sp.socket)); if (sp.ddr) tags.push(sp.ddr); if (sp.gb && it.slot !== 'gpu') tags.push(sp.gb >= 1024 ? sp.gb / 1024 + ' TB' : sp.gb + ' GB'); if (sp.mhz) tags.push(sp.mhz + ' MHz');
    if (sp.tipo) tags.push(sp.tipo); if (sp.m2 && it.slot === 'placa_mae') tags.push('M.2'); if (sp.watts && it.slot === 'fonte') tags.push(sp.watts + ' W'); if (sp.model) tags.push(sp.model); if (sp.vram) tags.push(sp.vram + ' GB');
    if (sp.pol) tags.push(sp.pol + '"'); if (sp.hz) tags.push(sp.hz + ' Hz'); if (sp.rgb) tags.push('RGB');
    const stock = it.stock > 0 ? `<span class="tag">Em estoque</span>` : '';
    return `<li class="item ${it.id === cur ? 'on' : ''} ${b ? 'blocked' : ''}" data-id="${it.id}" ${b ? 'aria-disabled="true"' : ''} tabindex="0">
      <img src="${esc(img(it.image))}" alt="" loading="lazy" decoding="async" width="64" height="64">
      <div><div class="n">${esc(it.name)}</div><div class="meta">${tags.map(t => `<span class="tag r">${esc(t)}</span>`).join('')}${stock}${b ? `<span class="tag w">Incompatível: ${esc(b)}</span>` : ''}${!b && w ? `<span class="tag w">${esc(w)}</span>` : ''}</div>
      <div class="p ${it.price ? '' : 'c'}">${it.price ? money(it.price) : 'Preço sob consulta'}<a class="lk" href="${esc(pageUrl(it.slug))}" target="_blank" rel="noopener">ver na loja</a></div>
      ${it.id === cur && s.qty ? `<div class="qty"><button type="button" data-q="-1" aria-label="Menos">−</button><b>${qtyOf(s.k)}</b><button type="button" data-q="1" aria-label="Mais">+</button> <small>pente(s)</small></div>` : ''}
      ${it.id === cur ? `<div><button class="btn ghost" style="padding:4px 10px;margin-top:6px" type="button" data-remove="${s.k}">Remover</button></div>` : ''}</div></li>`;
  }).join('') || '<li class="pick-hint">Nada encontrado com esse filtro.</li>';
}
let lastTotal = -1;
function renderSummary() {
  const e = estimate();
  const set = (k, v, txt) => { const el = document.querySelector(`.bar[data-k="${k}"]`); el.querySelector('em').style.width = Math.min(100, v) + '%'; el.querySelector('b').textContent = txt; };
  set('jogos', e.jogos, e.jogos); set('velocidade', e.velocidade, e.velocidade); set('consumo', e.watts / 7, e.watts + ' W');
  $('#psuNote').textContent = e.watts ? `Fonte recomendada: ${e.rec} W ou mais (consumo estimado + folga).` : '';
  $('#fpsList').innerHTML = GAMES.map(([n, k]) => { const f = fpsFor(e, k); const t = f == null ? 0 : f >= 144 ? 3 : f >= 60 ? 2 : f >= 30 ? 1 : 0; const txt = f == null ? '—' : f < 20 ? '< 20' : `≈${Math.round(f * 0.85)}–${Math.round(f * 1.15)}`; return `<li class="t${t}"><span>${n}</span><b>${txt}</b></li>`; }).join('');
  let total = 0, consult = 0;
  for (const k in sel) { const it = item(k); if (!it) continue; if (it.price) total += it.price * qtyOf(k); else consult++; }
  if (cpuAsk) consult++;
  const tEl = $('#total'); tEl.textContent = money(total); if (lastTotal >= 0 && total !== lastTotal) { tEl.classList.remove('bump'); void tEl.offsetWidth; tEl.classList.add('bump'); } lastTotal = total;
  $('#consultCount').textContent = consult ? `+ ${consult} item(ns) sob consulta` : '';
  $('#compat').innerHTML = compatReport().slice(0, 6).map(r => `<div class="${r.lv}">${esc(r.m)}</div>`).join('');
}
function renderAll() { renderSlots(); renderPicker(); renderSummary(); update2D(); saveHash(); }

function toast(m, ms = 2600) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms); }

// ---------- ações ----------
function sceneInfo(k, it) {
  if (!it) return null; const sp = it.specs || {};
  if (k === 'ram') return { ...sp, qty: qtyOf('ram') };
  if (k === 'gabinete') return { ...sp, cor: /branc/i.test(it.name) ? 'branco' : /rosa/i.test(it.name) ? 'rosa' : 'preto' };
  return sp;
}
function pushScene(k) {
  if (!scene) return; const it = item(k);
  if (k === 'combo') { scene.setPart('setup_teclado', it || item('teclado') ? {} : null); scene.setPart('setup_mouse', it || item('mouse') ? {} : null); return; }
  if ((k === 'teclado' || k === 'mouse') && !it && item('combo')) return;
  if (k === 'cpu') { scene.setPart('cpu', (cpuAsk || item('placa_mae')) ? {} : null); return; }
  scene.setPart(SLOT[k].scene || k, sceneInfo(k, it));
  if (k === 'placa_mae') scene.setPart('cpu', it || cpuAsk ? {} : null);
}
function select(k, id) {
  const it = BYID[id]; if (!it) return false; const b = blockReason(it); if (b) { toast('Incompatível: ' + b); return false; }
  sel[k] = { id, qty: sel[k]?.id === id ? qtyOf(k) : (k === 'ram' ? 2 : 1) };
  if (k === 'combo') { delete sel.teclado; delete sel.mouse; }
  if (k === 'teclado' || k === 'mouse') delete sel.combo;
  pushScene(k); renderAll(); return true;
}
function remove(k) { delete sel[k]; pushScene(k); renderAll(); }
function setActive(k) {
  active = k; const st = SLOT[k].st; if (st !== stage) setStage(st, false);
  $('#pickSearch').value = ''; renderSlots(); renderPicker();
  if (scene) { const sk = SLOT[k].scene || k; if (item(k) || (k === 'cpu' && item('placa_mae'))) scene.focusPart(sk); }
}
function setStage(st, pickFirst = true) {
  stage = st; document.querySelectorAll('.stages button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.stage === st)));
  if (scene) scene.setStage(st === 'setup' ? 'setup' : 'interno');
  if (pickFirst) { active = SLOTS.find(s => s.st === st).k; renderSlots(); renderPicker(); }
}

// montagens prontas (calculadas sobre o catálogo real, preferindo itens com preço)
function best(k, filter = () => true, score = () => 0) {
  const l = (BY[k] || []).filter(it => filter(it) && !blockReason(it));
  l.sort((a, b) => (b.price != null) - (a.price != null) || score(b) - score(a)); return l[0] || null;
}
function preset(name) {
  sel = {}; cpuAsk = true; const cheap = it => -(it.price || 99999); const S = (k, it, q) => { if (it) sel[k] = { id: it.id, qty: q || 1 }; };
  const ultra = name === 'ultra', mid = name === 'intermediario';
  S('placa_mae', best('placa_mae', it => it.specs.ddr === 'DDR4', it => (ultra || mid ? (it.specs.m2 ? 1000 : 0) + (PLAT[it.specs.socket] || 0) * 10 : 0) + cheap(it) / 1000));
  S('ram', best('ram', it => (it.specs.gb || 0) >= (ultra || mid ? 16 : 8), it => (it.specs.mhz || 0) / 100 + cheap(it) / 1000), ultra ? 2 : 1);
  if (!sel.ram) S('ram', best('ram', () => true, cheap), 2);
  S('armazenamento', best('armazenamento', it => ultra ? it.specs.tipo === 'NVMe' : mid ? it.specs.tipo !== 'HD' && it.specs.gb >= 240 : it.specs.tipo !== 'HD', it => ultra ? it.specs.gb : cheap(it)));
  if (!sel.armazenamento) S('armazenamento', best('armazenamento', it => it.specs.tipo !== 'HD', it => ultra || mid ? it.specs.gb : cheap(it)) || best('armazenamento', () => true, cheap));
  if (ultra || mid) { const g = best('gpu', it => ultra ? true : (it.specs.score || 0) >= 25 && (it.specs.score || 0) < 70, it => (it.specs.score || 0)); S('gpu', g || best('gpu', () => true, it => it.specs.score || 0)); }
  S('cooler', best('cooler', () => ultra || mid, it => (it.specs.rgb ? 10 : 0)));
  if (ultra) { S('gabinete', best('gabinete', () => true, it => it.specs.rgb ? 10 : 0)); S('ventoinhas', best('ventoinhas', () => true, cheap)); S('pasta', best('pasta', () => true, cheap)); }
  else S('gabinete', best('gabinete', () => true, it => (it.stock || 0)));
  const rec = estimate().rec; S('fonte', best('fonte', it => (it.specs.watts || 0) >= rec, it => (ultra && it.specs['80plus'] ? 1000 : 0) + cheap(it) / 100));
  S('monitor', best('monitor', () => true, it => ultra ? (it.specs.hz || 60) + (it.specs.pol || 0) : cheap(it)));
  S('teclado', best('teclado', it => ultra || mid ? /gamer|mec/i.test(it.name) : true, it => ultra ? (it.price || 0) : cheap(it)) || best('teclado', () => true, cheap));
  S('mouse', best('mouse', it => ultra || mid ? /gamer/i.test(it.name) : true, it => ultra ? (it.price || 0) : cheap(it)) || best('mouse', () => true, cheap));
  if (ultra || mid) { S('headset', best('headset', it => /gamer|headset/i.test(it.name), it => it.price || 0)); S('mousepad', best('mousepad', it => /gamer/i.test(it.name), () => 0)); }
  if (ultra) { S('cadeira', best('cadeira', () => true, it => it.price || 0)); S('caixa_som', best('caixa_som', () => true, it => it.price || 0)); S('webcam', best('webcam', () => true, it => it.price || 0)); }
  if (scene) { SLOTS.forEach(s => pushScene(s.k)); scene.setStage('setup'); }
  stage = 'setup'; setStage('interno', true); renderAll();
  toast(`Montagem ${name === 'ultra' ? 'Ultra' : mid ? 'Intermediário' : 'Entrada'} carregada com produtos reais da loja.`);
}

function buildMessage() {
  const e = estimate(); const mb = item('placa_mae'); let total = 0, consult = 0;
  const line = (s) => {
    if (s.k === 'cpu') return cpuAsk || mb ? `• ${s.n}: quero indicação da INFOLUX${mb ? ` (soquete ${sockLabel(mb.specs.socket)})` : ''}` : null;
    const it = item(s.k); if (!it) return null; const q = qtyOf(s.k);
    if (it.price) total += it.price * q; else consult++;
    return `• ${s.n}: ${q > 1 ? q + 'x ' : ''}${it.name} — ${it.price ? money(it.price * q) : 'sob consulta'}`;
  };
  const a = SLOTS.filter(s => s.st === 'interno').map(line).filter(Boolean), b = SLOTS.filter(s => s.st === 'setup').map(line).filter(Boolean);
  let m = 'Olá Lucas, montei meu PC Gamer no simulador da INFOLUX:\n';
  if (a.length) m += '\n*Peças internas*\n' + a.join('\n') + '\n';
  if (b.length) m += '\n*Setup / Periféricos*\n' + b.join('\n') + '\n';
  m += `\nTotal dos itens com preço: ${money(total)}`;
  if (consult) m += `\nItens sob consulta: ${consult}`;
  if (e.watts) m += `\nConsumo estimado: ${e.watts} W`;
  m += `\n\nMinha montagem: ${shareUrl()}`;
  return m;
}
function waUrl() { return `https://wa.me/${WA}?text=${encodeURIComponent(buildMessage())}`; }
function shareUrl() { const u = new URL(location.href); u.hash = hashStr(); return u.href; }
function hashStr() { const parts = Object.entries(sel).map(([k, v]) => `${k}~${v.id}~${v.qty || 1}`); if (cpuAsk) parts.push('cpu~ask~1'); return parts.length ? 'm=' + parts.join('.') : ''; }
function saveHash() { const h = hashStr(); history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); }
function loadHash() {
  const m = location.hash.match(/m=([^&]+)/); if (!m) return false;
  for (const p of decodeURIComponent(m[1]).split('.')) { const [k, id, q] = p.split('~'); if (k === 'cpu' && id === 'ask') { cpuAsk = true; continue; } if (SLOT[k] && BYID[id] && BYID[id].slot === k) sel[k] = { id, qty: Math.max(1, Math.min(4, +q || 1)) }; }
  return Object.keys(sel).length > 0;
}
function addToCart() {
  const items = Object.entries(sel).map(([k, v]) => ({ it: item(k), q: qtyOf(k) })).filter(x => x.it);
  const priced = items.filter(x => x.it.price), noPrice = items.length - priced.length;
  if (!priced.length) { toast('Nenhum item com preço para o carrinho. Envie pelo WhatsApp.'); return; }
  if (!ON_STORE) { toast('O carrinho funciona quando o simulador estiver na loja. Use o WhatsApp.'); return; }
  let c = []; try { c = JSON.parse(localStorage.getItem('infolux_cart') || '[]').filter(i => i && i.id && Number(i.price) > 0); } catch {}
  for (const { it, q } of priced) { const ex = c.find(x => x.id === it.id); if (ex) ex.qty = Math.min(99, (ex.qty || 1) + q); else c.push({ id: it.id, slug: it.slug, name: it.name, image: it.image, price: it.price, category: it.category, subcategory: it.sub, weight: it.weight ?? null, qty: q }); }
  localStorage.setItem('infolux_cart', JSON.stringify(c));
  toast(`${priced.length} item(ns) no carrinho${noPrice ? `; ${noPrice} sob consulta vão pelo WhatsApp` : ''}. Abrindo o carrinho…`, 2200);
  setTimeout(() => { location.href = STORE + 'carrinho.html'; }, 1400);
}

// ---------- 2D (carregamento e alternativa leve) ----------
const F2D = {
  gabinete: '<rect x="300" y="70" width="190" height="380" rx="10" fill="#111" stroke="#333" stroke-width="3"/><rect class="neon" x="306" y="80" width="4" height="360" fill="#f80000"/>',
  placa_mae: '<rect x="330" y="100" width="140" height="170" rx="4" fill="#161616" stroke="#f80000" stroke-opacity=".5"/>',
  cpu: '<rect x="370" y="130" width="34" height="34" fill="#888"/>', cooler: '<circle cx="387" cy="147" r="28" fill="none" stroke="#f80000" stroke-width="5" class="neon"/>',
  ram: '<rect x="420" y="112" width="8" height="70" fill="#222" stroke="#f80000"/><rect x="434" y="112" width="8" height="70" fill="#222" stroke="#f80000"/>',
  gpu: '<rect x="320" y="205" width="160" height="34" rx="4" fill="#1a1a1a" stroke="#f80000"/><circle cx="365" cy="222" r="12" fill="#333"/><circle cx="430" cy="222" r="12" fill="#333"/>',
  armazenamento: '<rect x="330" y="350" width="60" height="12" fill="#ddd"/>', fonte: '<rect x="310" y="385" width="170" height="55" fill="#0c0c0c" stroke="#555"/>',
  ventoinhas: '<circle cx="470" cy="300" r="16" fill="none" stroke="#f80000" stroke-width="3" class="neon"/>', pasta: '', 
  monitor: '<rect x="20" y="120" width="260" height="150" rx="6" fill="#000" stroke="#333" stroke-width="5"/><text x="150" y="200" fill="#fff" font-size="26" font-weight="800" text-anchor="middle">INFOLUX</text><rect x="140" y="270" width="20" height="40" fill="#222"/>',
  teclado: '<rect x="40" y="330" width="200" height="34" rx="4" fill="#151515" stroke="#f80000"/>', mouse: '<ellipse cx="268" cy="350" rx="11" ry="17" fill="#151515" stroke="#f80000"/>',
  combo: '', headset: '<path d="M30 300 a30 30 0 0 1 60 0" fill="none" stroke="#ddd" stroke-width="6"/>', mousepad: '<rect x="246" y="325" width="46" height="52" fill="#0a0a0a" stroke="#f80000" stroke-opacity=".6"/>',
  webcam: '<rect x="135" y="108" width="30" height="10" rx="4" fill="#222"/>', caixa_som: '<rect x="0" y="210" width="16" height="60" fill="#151515"/><rect x="284" y="210" width="16" height="60" fill="#151515"/>',
  microfone: '<rect x="8" y="320" width="10" height="40" rx="5" fill="#333"/>', cadeira: '<rect x="90" y="400" width="120" height="40" rx="8" fill="#151515" stroke="#f80000"/>',
};
function build2D() { $('#fallback2d').innerHTML = `<svg class="f2d" viewBox="0 0 500 460" role="img" aria-label="Montagem em 2D"><rect x="0" y="312" width="500" height="6" fill="#222"/>${Object.entries(F2D).map(([k, s]) => `<g class="p" data-p="${k}">${s}</g>`).join('')}</svg>`; }
function update2D() { document.querySelectorAll('.f2d .p').forEach(g => { const k = g.dataset.p; const on = k === 'gabinete' || !!item(k) || (k === 'cpu' && (cpuAsk || item('placa_mae'))) || ((k === 'teclado' || k === 'mouse') && item('combo')); g.classList.toggle('on', on); }); }

function to2D(reason) {
  if (scene) { try { timings.fpsLog = scene.stats().fpsLog; scene.dispose(); } catch {} scene = null; }
  timings.fallback = reason;
  mode = '2d'; $('#app').classList.remove('is-3d', 'is-loading'); $('#app').classList.add('is-2d');
  $('#quality').innerHTML = 'Gráficos: <b>modo leve 2D</b>'; if (reason === 'fps') toast('Ativamos o modo leve para o simulador não travar no seu aparelho.');
}
async function start3D() {
  const params = new URLSearchParams(location.search);
  if (params.get('modo') === '2d') return to2D('forced');
  const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); if (!gl) return to2D('nowebgl');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const mobile = matchMedia('(max-width:980px), (pointer:coarse)').matches;
  let startTier = mobile ? 2 : 0; if ((navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency || 8) <= 4) startTier++;
  const saved = +localStorage.getItem('ifx_sim_tier'); if (!isNaN(saved) && localStorage.getItem('ifx_sim_tier') !== null) startTier = Math.max(startTier, saved);
  const qp = { ultra: 0, alta: 1, media: 2, leve: 3 }[params.get('q')]; if (qp != null) startTier = qp;
  try {
    const t = performance.now(); const mod = await import('./scene3d.js?v=4'); timings.import3d = Math.round(performance.now() - t);
    scene = mod.createScene($('#scene'), { mobile, startTier: Math.min(3, startTier), adaptive: !params.has('fixo'), onFallback: r => to2D(r), onTier: (n) => { $('#quality').innerHTML = `Gráficos: <b>${n}</b> · ajuste automático`; } });
    timings.scene = Math.round(performance.now() - timings.t0);
    mode = '3d'; $('#app').classList.remove('is-loading'); $('#app').classList.add('is-3d');
    SLOTS.forEach(s => pushScene(s.k)); scene.setPart('gabinete', sceneInfo('gabinete', item('gabinete')));
    $('#scene').addEventListener('pointerdown', () => scene && scene.setInteract(), { passive: true });
  } catch (err) { console.error(err); to2D('erro'); }
}

// ---------- eventos ----------
function bind() {
  $('#slotList').addEventListener('click', e => { const li = e.target.closest('.slot'); if (li) setActive(li.dataset.slot); });
  $('#slotList').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const li = e.target.closest('.slot'); if (li) { e.preventDefault(); setActive(li.dataset.slot); } } });
  $('#pickList').addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const q = e.target.closest('[data-q]'); if (q) { const k = active; const opts = SLOT[k].qty; const i = opts.indexOf(qtyOf(k)); sel[k].qty = opts[Math.max(0, Math.min(opts.length - 1, i + (+q.dataset.q)))] ; pushScene(k); renderAll(); return; }
    const r = e.target.closest('[data-remove]'); if (r) { remove(r.dataset.remove); return; }
    const a = e.target.closest('[data-ask]'); if (a) { const mb = item('placa_mae'); const msg = `Olá Lucas, vim pelo simulador de PC Gamer da INFOLUX. Quero indicação de ${SLOT[a.dataset.ask].n.toLowerCase()}${mb && a.dataset.ask === 'cpu' ? ` para a placa-mãe ${mb.name} (soquete ${sockLabel(mb.specs.socket)})` : ''}.`; window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener'); return; }
    const li = e.target.closest('.item'); if (!li) return; if (sel[active]?.id === li.dataset.id) return; select(active, li.dataset.id);
  });
  $('#pickList').addEventListener('change', e => { if (e.target.id === 'cpuAsk') { cpuAsk = e.target.checked; pushScene('cpu'); renderAll(); } });
  $('#pickSearch').addEventListener('input', () => renderPicker()); $('#onlyPrice').addEventListener('change', () => renderPicker());
  document.querySelectorAll('.stages button').forEach(b => b.addEventListener('click', () => setStage(b.dataset.stage)));
  document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { const p = b.dataset.preset; if (p === 'limpar') { sel = {}; cpuAsk = false; SLOTS.forEach(s => pushScene(s.k)); setStage('interno'); renderAll(); return; } preset(p); }));
  $('#btnWa').addEventListener('click', () => { if (!Object.keys(sel).length && !cpuAsk) { toast('Escolha pelo menos uma peça primeiro.'); return; } window.open(waUrl(), '_blank', 'noopener'); });
  $('#btnCart').addEventListener('click', addToCart);
  $('#btnShare').addEventListener('click', async () => { const u = shareUrl(); try { if (navigator.share) await navigator.share({ title: 'Meu PC Gamer INFOLUX', url: u }); else { await navigator.clipboard.writeText(u); toast('Link da montagem copiado!'); } } catch {} });
}

(async function init() {
  if (new URLSearchParams(location.search).has('clean')) document.getElementById('app').classList.add('clean');
  build2D(); bind();
  try { await loadCatalog(); } catch (e) { $('#pickList').innerHTML = '<li class="empty-cat">Não foi possível carregar o catálogo agora. Fale com a INFOLUX no WhatsApp (66) 99207-0127.</li>'; return; }
  if (!loadHash()) {} ;
  renderAll();
  const go = () => start3D();
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 600 }); else setTimeout(go, 200);
})();

// gancho de teste (somente leitura + seleção)
window.__sim = { get sel() { return JSON.parse(JSON.stringify(sel)); }, get mode() { return mode; }, timings, select, remove, preset, setStage, setActive, waUrl, buildMessage, estimate, compatReport, catalogMeta: () => catalogMeta, stats: () => scene ? scene.stats() : null, debug3d: () => scene && scene.debug(), counts: () => Object.fromEntries(Object.entries(BY).map(([k, v]) => [k, { total: v.length, comPreco: v.filter(i => i.price).length }])), byId: id => BYID[id], list: k => (BY[k] || []).map(i => ({ id: i.id, name: i.name, price: i.price, specs: i.specs })) };
