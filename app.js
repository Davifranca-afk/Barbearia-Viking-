let services = [], cfg = {}, hours = [], picked = new Set(), date = null, time = null, month = today(), req = 0;
month.setDate(1);
const chosen = () => services.filter(s => picked.has(s.id));
const price = s => money(s.price) + (s.price_from ? '+' : '');

function renderServices() {
  const cats = [...new Set(services.filter(s => s.duration).map(s => s.category))];
  $('#services').innerHTML = cats.map(c => `<h3>${esc(c)}</h3>` + services.filter(s => s.duration && s.category === c).map(s =>
    `<button type="button" class="item ${picked.has(s.id) ? 'sel' : ''}" aria-pressed="${picked.has(s.id)}" data-id="${s.id}"><span><b>${esc(s.name)}</b><br><span class="mut">${esc(s.description)} · ${dur(s.duration)}</span></span><b class="p">${price(s)}</b></button>`).join('')).join('')
    + '<p class="mut">Valores com + podem variar conforme o serviço.</p>';
  $('#plans').innerHTML = services.filter(s => !s.duration).map(s => `<div class="item"><span><b>${esc(s.name)}</b><br><span class="mut">${esc(s.description)}</span><br>${cfg.whatsapp ? `<a class="btn" target="_blank" rel="noopener" href="${waLink(cfg.whatsapp, 'Olá! Quero assinar: ' + s.name)}">Assinar pelo WhatsApp</a>` : ''}</span><b class="p">${price(s)}</b></div>`).join('');
  const c = chosen();
  $('#summary').innerHTML = c.length ? `<b>${money(c.reduce((t, s) => t + +s.price, 0))}${c.some(s => s.price_from) ? '+' : ''}</b><br><span class="mut">${c.length} serviço(s) · ${dur(c.reduce((t, s) => t + s.duration, 0))}</span>` : 'Nenhum serviço selecionado';
}

function renderCalendar() {
  const start = today(); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + (cfg.max_days || 30));
  const y = month.getFullYear(), m = month.getMonth();
  let h = `<div class="row" style="justify-content:space-between"><button type="button" data-m="-1" aria-label="Mês anterior" ${month <= start ? 'disabled' : ''}>‹</button><b>${month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b><button type="button" data-m="1" aria-label="Próximo mês" ${new Date(y, m + 1, 1) > end ? 'disabled' : ''}>›</button></div><div class="cal">`;
  h += [...'DSTQQSS'].map(d => `<span class="mut">${d}</span>`).join('') + '<span></span>'.repeat(new Date(y, m, 1).getDay());
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const day = new Date(y, m, d), open = hours.some(x => x.weekday === day.getDay() && x.active);
    h += `<button type="button" data-d="${iso(day)}" class="${date === iso(day) ? 'sel' : ''}" ${!open || day < start || day > end ? 'disabled' : ''}>${d}</button>`;
  }
  $('#calendar').innerHTML = h + '</div>' + (hours.some(x => x.active) ? '' : '<p class="err">A agenda ainda não foi aberta pela barbearia.</p>');
}

async function loadSlots() {
  const mine = ++req;
  if (!picked.size || !date) { time = null; $('#slots').textContent = 'Escolha serviços e data.'; return; }
  const { data, error } = await db.rpc('get_slots', { p_date: date, p_ids: [...picked] });
  if (mine !== req) return;  // resposta antiga
  if (error) { $('#slots').textContent = 'Não foi possível carregar os horários.'; return; }
  if (!data.some(s => s.slot === time && s.free)) time = null;
  $('#slots').innerHTML = data.some(s => s.free)
    ? '<div class="grid">' + data.map(s => `<button type="button" data-t="${s.slot}" class="${s.free ? (s.slot === time ? 'sel' : '') : 'busy'}" ${s.free ? '' : 'disabled'}>${s.slot}</button>`).join('') + '</div><p class="mut">Riscado = indisponível.</p>'
    : 'Sem horários livres neste dia.';
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.id) { const id = +b.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id); time = null; renderServices(); loadSlots(); }
  if (b.dataset.m) { month.setMonth(month.getMonth() + +b.dataset.m); renderCalendar(); }
  if (b.dataset.d) { date = b.dataset.d; time = null; renderCalendar(); loadSlots(); }
  if (b.dataset.t) { time = b.dataset.t; loadSlots(); }
});

$('#form').addEventListener('submit', async e => {
  e.preventDefault(); $('#error').textContent = '';
  if (!picked.size || !date || !time) return $('#error').textContent = 'Escolha serviço, data e horário.';
  $('#confirm').disabled = true;
  const { data: r, error } = await db.rpc('book', { p_date: date, p_time: time, p_ids: [...picked], p_name: $('#name').value, p_phone: $('#phone').value });
  $('#confirm').disabled = false;
  if (error) { $('#error').textContent = error.message; return loadSlots(); }
  const text = `Olá! Fiz um agendamento na Barbearia Vikings.\n\nNome: ${r.name}\nServiço: ${r.services}\nData: ${r.date}\nHorário: ${r.time}\nValor: ${money(r.total)}${r.price_from ? ' (pode variar)' : ''}\nTelefone: ${r.phone}`;
  const link = cfg.whatsapp ? waLink(cfg.whatsapp, text) : '';
  $('#done').classList.remove('hidden');
  $('#done').innerHTML = `<h3>Horário reservado ✔</h3><p>${esc(r.date)} às ${esc(r.time)}<br>${esc(r.services)}</p>` + (link ? `<p>Toque abaixo e envie a mensagem para avisar a barbearia.</p><a class="btn gold" href="${link}">Enviar no WhatsApp</a>` : '');
  picked.clear(); time = null; e.target.reset(); renderServices(); loadSlots(); $('#done').scrollIntoView();
  if (link) location.href = link;
});

async function init() {
  if (!db) { $('#services').textContent = ''; return $('#msg').textContent = 'Sistema não configurado ou sem conexão. Preencha o config.js (veja o LEIAME).'; }
  try {
    [services, cfg, hours] = await Promise.all([
      q(db.from('services').select('*').eq('active', true).order('sort')),
      q(db.from('settings').select('*').single()),
      q(db.from('business_hours').select('*'))]);
    renderServices(); renderCalendar();
    setInterval(loadSlots, 10000);  // disponibilidade atualizada automaticamente
    document.addEventListener('visibilitychange', () => document.hidden || loadSlots());
  } catch { $('#msg').textContent = 'Não foi possível carregar. Tente novamente.'; }
}
init();
