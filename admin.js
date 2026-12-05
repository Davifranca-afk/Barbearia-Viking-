let tab = 'agenda', range = 'dia', ref = iso(today()), lastId = null;
const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const br = s => `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}`;
const fail = e => $('#error').textContent = e ? e.message : '';

function period() {
  const a = new Date(ref + 'T00:00'); let b = new Date(a);
  if (range === 'semana') { a.setDate(a.getDate() - a.getDay()); b = new Date(a); b.setDate(b.getDate() + 7); }
  else if (range === 'mês') { a.setDate(1); b = new Date(a.getFullYear(), a.getMonth() + 1, 1); }
  else b.setDate(b.getDate() + 1);
  return [iso(a), iso(b)];
}

const views = {
  async agenda() {
    let list;
    if (range === 'todos') list = await q(db.from('appointments').select('*').order('starts_at', { ascending: false }).limit(1000));
    else { const [a, b] = period(); list = await q(db.from('appointments').select('*').gte('starts_at', a).lt('starts_at', b).order('starts_at')); }
    return `<div class="row">${['dia', 'semana', 'mês', 'todos'].map(r => `<button data-range="${r}" class="${r === range ? 'sel' : ''}">${r}</button>`).join('')}</div><input type="date" id="ref" value="${ref}">
    <button id="notify">Ativar avisos neste aparelho</button><p class="mut">${list.length} registro(s)</p>` + list.map(x => `<div class="card"><b>${br(x.starts_at)}–${x.ends_at.slice(11, 16)}</b> · ${x.status}<br>${esc(x.client_name)} · <a class="mut" target="_blank" rel="noopener" href="${waLink(x.phone, 'Olá! Aqui é da Barbearia Vikings.')}">${esc(x.phone)}</a><br><span class="mut">${esc(x.service_names)} · ${money(x.total)}${x.price_from ? '+' : ''}</span>${x.status === 'agendado' ? `<div class="row"><button class="gold" data-st="atendido" data-id="${x.id}">Atendido</button><button data-st="cancelado" data-id="${x.id}">Cancelar</button></div>` : ''}</div>`).join('');
  },
  async block() {
    const list = await q(db.from('blocks').select('*').gte('ends_at', iso(today())).order('starts_at'));
    return `<h2>Bloquear horário, folga ou feriado</h2><form data-form="block"><label>Início<input type="datetime-local" name="starts_at" required></label><label>Fim<input type="datetime-local" name="ends_at" required></label><input name="reason" placeholder="Motivo (opcional)"><button class="gold">Bloquear</button></form><p class="mut">Para o dia inteiro: 00:00 até 23:59.</p>` + list.map(b => `<div class="card">${br(b.starts_at)} até ${br(b.ends_at)} ${esc(b.reason)} <button data-del="${b.id}">Remover</button></div>`).join('');
  },
  async serv() {
    const list = await q(db.from('services').select('*').order('sort'));
    const cats = [...new Set(['Cortes e outros serviços', 'Químicas e coloração', 'Pacotes e assinaturas', ...list.map(s => s.category)])];
    const form = s => `<form class="card" data-form="serv" data-id="${s.id || ''}"><label>Nome<input name="name" required value="${esc(s.name)}"></label><label>Categoria<select name="category">${cats.map(c => `<option ${c === s.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><label>Descrição<input name="description" value="${esc(s.description)}"></label><div class="row"><label>Preço (R$)<input name="price" type="number" step="0.01" min="0" required value="${s.price ?? ''}"></label><label>Minutos (vazio = pacote)<input name="duration" type="number" min="1" value="${s.duration ?? ''}"></label></div><label><input type="checkbox" name="price_from" ${s.price_from ? 'checked' : ''}>Preço pode variar (+)</label><br><label><input type="checkbox" name="active" ${s.active !== false ? 'checked' : ''}>Ativo</label><br><button class="gold">Salvar</button></form>`;
    return '<h2>Novo serviço</h2>' + form({}) + '<h2>Editar</h2>' + list.map(s => `<details class="card"><summary>${esc(s.name)} · ${money(s.price)}${s.active ? '' : ' (inativo)'}</summary>${form(s)}</details>`).join('');
  },
  async hours() {
    const [list, s] = await Promise.all([q(db.from('business_hours').select('*').order('weekday')), q(db.from('settings').select('*').single())]);
    const f = (h, n, l) => `<label>${l}<input type="time" name="${n}" value="${h[n]?.slice(0, 5) || ''}"></label>`;
    return `<h2>Configurações</h2><form data-form="settings" class="card"><label>WhatsApp da barbearia (DDD + número)<input name="whatsapp" type="tel" value="${esc(s.whatsapp)}"></label><label>Intervalo entre horários (min)<input name="slot_minutes" type="number" min="5" max="120" value="${s.slot_minutes}"></label><label>Agendar com até quantos dias de antecedência<input name="max_days" type="number" min="1" max="180" value="${s.max_days}"></label><button class="gold">Salvar</button></form><h2>Funcionamento</h2><p class="mut">Mudanças não cancelam agendamentos já feitos.</p>` + list.map(h => `<form class="card" data-form="hours" data-id="${h.weekday}"><label><input type="checkbox" name="active" ${h.active ? 'checked' : ''}><b>${DAYS[h.weekday]}</b></label><div class="row">${f(h, 'open_time', 'Abre')}${f(h, 'close_time', 'Fecha')}</div><div class="row">${f(h, 'lunch_start', 'Almoço de')}${f(h, 'lunch_end', 'até')}</div><button>Salvar</button></form>`).join('');
  }
};
async function render() { try { $('#view').innerHTML = await views[tab](); } catch (e) { fail(e); } }

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  try {
    if (d.tab) { tab = d.tab; fail(); await render(); }
    if (d.range) { range = d.range; await render(); }
    if (d.st) { if (d.st === 'cancelado' && !confirm('Cancelar este agendamento?')) return; await q(db.from('appointments').update({ status: d.st }).eq('id', d.id)); await render(); }
    if (d.del) { await q(db.from('blocks').delete().eq('id', d.del)); await render(); }
    if (b.id === 'logout') { await db.auth.signOut(); location.reload(); }
    if (b.id === 'notify') b.textContent = window.Notification && await Notification.requestPermission() === 'granted' ? 'Avisos ativados (com o painel aberto)' : 'Avisos não disponíveis neste navegador';
  } catch (err) { fail(err); }
});
document.addEventListener('change', e => { if (e.target.id === 'ref' && e.target.value) { ref = e.target.value; render(); } });
document.addEventListener('submit', async e => {
  const f = e.target, kind = f.dataset.form; if (!kind) return;
  e.preventDefault(); fail();
  const v = Object.fromEntries(new FormData(f)), id = f.dataset.id;
  for (const k in v) if (v[k] === '') v[k] = ['description', 'reason', 'whatsapp'].includes(k) ? '' : null;
  f.querySelectorAll('[type=checkbox]').forEach(c => v[c.name] = c.checked);
  try {
    if (kind === 'block') await q(db.from('blocks').insert(v));
    if (kind === 'serv') await q(id ? db.from('services').update(v).eq('id', id) : db.from('services').insert(v));
    if (kind === 'settings') await q(db.from('settings').update(v).eq('id', 1));
    if (kind === 'hours') await q(db.from('business_hours').update(v).eq('weekday', id));
    alert('Salvo!'); await render();
  } catch (err) { fail(err); alert(err.message); }
});

async function watch() {  // aviso de novo agendamento
  const { data } = await db.from('appointments').select('id,client_name,starts_at').order('id', { ascending: false }).limit(1);
  if (!data) return;
  const x = data[0], id = x?.id || 0;
  if (lastId !== null && id > lastId) {
    document.title = '🔔 Novo agendamento';
    try { if (window.Notification?.permission === 'granted') new Notification('Novo agendamento', { body: `${x.client_name} · ${br(x.starts_at)}` }); } catch {}
    if (tab === 'agenda') render();
  }
  lastId = id;
}
async function start() {
  const ok = await q(db.rpc('is_admin'));
  if (!ok) { await db.auth.signOut(); throw new Error('Este usuário não é o proprietário.'); }
  $('#login').classList.add('hidden'); $('#panel').classList.remove('hidden');
  await render(); await watch(); setInterval(watch, 15000);
}
$('#login').addEventListener('submit', async e => {
  e.preventDefault(); fail();
  try { await q(db.auth.signInWithPassword({ email: $('#email').value, password: $('#pass').value })); await start(); } catch (err) { fail(err); }
});
if (!db) fail(new Error('Configure o config.js primeiro.'));
else db.auth.getSession().then(({ data }) => data.session && start().catch(fail));
