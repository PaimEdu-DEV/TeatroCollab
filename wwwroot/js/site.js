const api = '/api/bilheteria';
const rows = ['A', 'B', 'C', 'D', 'E'];
const numbers = [1, 2, 3, 4, 5, 6, 7, 8];
const state = { tickets: [], selectedSeat: null, zoom: 1, busy: false };
const $ = selector => document.querySelector(selector);
const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
const seatCode = (row, number) => `${row}${number}`;
const soldSeats = () => new Set(state.tickets.map(ticket => ticket.assento));

function currentBenefit() { return document.querySelector('input[name="benefit"]:checked').value; }
function priceDetails() {
  const age = Number($('#age').value || 0);
  const benefit = currentBenefit();
  if (benefit === 'student') return { value: 40, label: 'Meia entrada para estudante (50%)', student: true };
  if (benefit === 'senior' && age >= 60) return { value: 56, label: 'Beneficio para pessoa com 60+ (30%)', student: false };
  if (benefit === 'senior') return { value: 80, label: 'Informe uma idade a partir de 60 anos', student: false, invalid: true };
  return { value: 80, label: 'Valor integral', student: false };
}
function seatInfo(seat) { return { row: seat.charAt(0), number: seat.slice(1), accessible: seat === 'E1' || seat === 'E8' }; }
function escapeHtml(text) { const node = document.createElement('span'); node.textContent = text; return node.innerHTML; }

function updatePrices() {
  const details = priceDetails();
  $('#price').textContent = money(details.value);
  $('#total-price').textContent = money(details.value);
  $('#mobile-total').textContent = money(details.value);
  $('#discount-message').textContent = details.label;
  $('#original-price').hidden = details.value === 80;
  updateButton();
}
function updateTicket() {
  const seat = state.selectedSeat;
  $('#ticket-seat').textContent = seat ? `Fila ${seat.charAt(0)} · Assento ${seat.slice(1)}` : 'Escolha um assento';
  $('#ticket-sector').textContent = seat ? 'Plateia central' : 'Plateia central';
  $('#mobile-seat').textContent = seat ? `Assento ${seat}` : 'Escolha seu assento';
}
function formValid(showErrors = false) {
  const fields = [
    ['name', 'Informe seu nome completo.'], ['email', 'Informe um e-mail valido.'], ['phone', 'Informe seu telefone.'], ['age', 'Informe sua idade.']
  ];
  let valid = true;
  fields.forEach(([id, message]) => {
    const field = $(`#${id}`); let error = '';
    if (!field.value.trim()) error = message;
    if (id === 'email' && field.value && !field.validity.valid) error = 'Informe um e-mail valido.';
    if (id === 'age' && field.value && (Number(field.value) < 0 || Number(field.value) > 120)) error = 'Use uma idade entre 0 e 120 anos.';
    if (showErrors || error) { $(`#${id}-error`).textContent = error; field.classList.toggle('invalid', Boolean(error)); }
    if (error) valid = false;
  });
  if (currentBenefit() === 'senior' && Number($('#age').value) < 60) { valid = false; if (showErrors) $('#age-error').textContent = 'Este beneficio requer idade minima de 60 anos.'; }
  return valid;
}
function updateButton() {
  const button = $('#buy-button'); const details = priceDetails();
  if (!state.selectedSeat) { button.disabled = true; button.textContent = 'Selecione um assento'; return; }
  if (!formValid()) { button.disabled = true; button.textContent = 'Preencha seus dados'; return; }
  if (details.invalid) { button.disabled = true; button.textContent = 'Revise o beneficio'; return; }
  button.disabled = state.busy; button.textContent = state.busy ? 'Processando seu ingresso...' : `Garantir meu lugar — ${money(details.value)}`;
}

function renderMap() {
  const sold = soldSeats();
  $('#seat-map').innerHTML = rows.map((row, rowIndex) => `<div class="seat-row" style="animation-delay:${rowIndex * 45}ms"><span class="row-label">${row}</span>${numbers.map(number => {
    const seat = seatCode(row, number); const isSold = sold.has(seat); const isSelected = state.selectedSeat === seat; const info = seatInfo(seat);
    const status = isSold ? 'Vendido' : isSelected ? 'Selecionado' : 'Disponivel';
    return `<button type="button" class="seat ${isSold ? 'sold' : ''} ${isSelected ? 'selected' : ''} ${info.accessible ? 'accessible' : ''}" data-seat="${seat}" ${isSold ? 'disabled' : ''} aria-label="Fila ${row}, assento ${number}. ${status}. ${info.accessible ? 'Assento de mobilidade reduzida.' : ''}" aria-pressed="${isSelected}">${number}</button>`;
  }).join('')}</div>`).join('');
  updateTicket(); updateButton();
}
function showTooltip(button) {
  removeTooltip(); const seat = button.dataset.seat; const info = seatInfo(seat); const unavailable = button.disabled;
  const tooltip = document.createElement('div'); tooltip.className = 'seat-tooltip'; tooltip.id = 'seat-tooltip';
  tooltip.innerHTML = `<b>Plateia central</b><br>Fila ${info.row} · Assento ${info.number}<br>${unavailable ? 'Vendido' : `${money(priceDetails().value)} · Disponivel`}`;
  button.append(tooltip); button.setAttribute('aria-describedby', 'seat-tooltip');
}
function removeTooltip() { const tip = $('#seat-tooltip'); if (tip) tip.parentElement.removeChild(tip); }
function selectSeat(seat) { state.selectedSeat = seat; renderMap(); announce(`Assento ${seat} selecionado.`); }
function setMapState(name) { $('#map-loading').hidden = name !== 'loading'; $('#map-error').hidden = name !== 'error'; $('#map-content').hidden = name !== 'content'; }
async function loadTickets() {
  setMapState('loading');
  try { const response = await fetch(`${api}/assentos`); if (!response.ok) throw new Error(); state.tickets = await response.json(); if (state.selectedSeat && soldSeats().has(state.selectedSeat)) state.selectedSeat = null; renderMap(); renderSales(); setMapState('content'); }
  catch { setMapState('error'); showToast('Nao foi possivel atualizar a plateia.', true); }
}
function renderSales() {
  $('#sales-count').textContent = `${state.tickets.length} ${state.tickets.length === 1 ? 'ingresso' : 'ingressos'}`;
  $('#sales-list').innerHTML = state.tickets.length ? state.tickets.map(ticket => `<tr><td>${ticket.assento}</td><td>${escapeHtml(ticket.nomeCliente)}</td><td>${ticket.estudante ? 'Estudante · 50%' : Number(ticket.idade) >= 60 ? '60+ · 30%' : 'Inteira'}</td><td>${money(ticket.valorFinal)}</td><td>${new Date(ticket.dataVenda).toLocaleString('pt-BR')}</td><td><button class="release-button" data-release="${ticket.assento}" type="button">Liberar</button></td></tr>`).join('') : '<tr><td class="empty-row" colspan="6">Nenhum ingresso confirmado ainda.</td></tr>';
}
function announce(message) { $('#toast').textContent = message; $('#toast').classList.remove('error'); $('#toast').classList.add('show'); clearTimeout(window.toastTimer); window.toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3800); }
function showToast(message, error = false) { $('#toast').textContent = message; $('#toast').classList.toggle('error', error); $('#toast').classList.add('show'); clearTimeout(window.toastTimer); window.toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3800); }

async function sell(event) {
  event.preventDefault(); if (!state.selectedSeat) return;
  if (!formValid(true)) { updateButton(); return; }
  const details = priceDetails(); if (details.invalid) { updateButton(); return; }
  state.busy = true; updateButton();
  const data = { nomeCliente: $('#name').value.trim(), assento: state.selectedSeat, idade: Number($('#age').value), estudante: details.student };
  try {
    const response = await fetch(`${api}/vender`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await response.json(); if (!response.ok) throw new Error(result.mensagem || 'Nao foi possivel confirmar seu ingresso.');
    openSuccess(result, data.nomeCliente); $('#sale-form').reset(); state.selectedSeat = null; await loadTickets();
  } catch (error) { showToast(error.message, true); await loadTickets(); }
  finally { state.busy = false; updatePrices(); }
}
function openSuccess(ticket, name) { $('#success-name').textContent = name; $('#success-order').textContent = `PEDIDO #${String(ticket.id).padStart(6, '0')}`; $('#success-seat').textContent = `Assento ${ticket.assento}`; $('#success-price').textContent = money(ticket.valorFinal); $('#success-dialog').hidden = false; $('#close-success').focus(); }
function closeSuccess() { $('#success-dialog').hidden = true; }
function setZoom(value) { state.zoom = Math.min(1.3, Math.max(.78, value)); $('#map-scale').style.transform = `scale(${state.zoom})`; }

$('#seat-map').addEventListener('click', event => { const seat = event.target.closest('[data-seat]')?.dataset.seat; if (seat && !event.target.closest('[data-seat]').disabled) selectSeat(seat); });
$('#seat-map').addEventListener('mouseover', event => { const button = event.target.closest('[data-seat]'); if (button) showTooltip(button); });
$('#seat-map').addEventListener('mouseout', removeTooltip);
$('#sale-form').addEventListener('submit', sell);
$('#sale-form').addEventListener('input', () => { formValid(true); updatePrices(); });
document.querySelectorAll('input[name="benefit"]').forEach(input => input.addEventListener('change', updatePrices));
$('#retry-button').addEventListener('click', loadTickets); $('#error-retry').addEventListener('click', loadTickets);
$('#benefit-info').addEventListener('click', () => { const popover = $('#benefit-popover'); popover.hidden = !popover.hidden; $('#benefit-info').setAttribute('aria-expanded', String(!popover.hidden)); });
$('#zoom-in').addEventListener('click', () => setZoom(state.zoom + .1)); $('#zoom-out').addEventListener('click', () => setZoom(state.zoom - .1)); $('#reset-zoom').addEventListener('click', () => setZoom(1));
$('#sales-list').addEventListener('click', async event => { const seat = event.target.dataset.release; if (!seat || !confirm(`Liberar o assento ${seat}?`)) return; try { const response = await fetch(`${api}/liberar/${seat}`, { method: 'DELETE' }); const result = await response.json(); if (!response.ok) throw new Error(result.mensagem); showToast(result.mensagem); await loadTickets(); } catch (error) { showToast(error.message, true); } });
$('#mobile-checkout').addEventListener('click', () => $('#booking-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }));
$('#close-success').addEventListener('click', closeSuccess); $('#new-booking').addEventListener('click', closeSuccess); $('#view-ticket').addEventListener('click', () => { closeSuccess(); document.querySelector('#ingressos').scrollIntoView({ behavior: 'smooth' }); });
$('#menu-button').addEventListener('click', () => { const nav = $('#mobile-nav'); const open = nav.hidden; nav.hidden = !open; $('#menu-button').setAttribute('aria-expanded', String(open)); });
window.addEventListener('scroll', () => $('#site-header').classList.toggle('scrolled', window.scrollY > 10), { passive: true });
updatePrices(); loadTickets(); /* ==========================================
   LÓGICA DE ALTERNÂNCIA DE TEMA (CLARO / ESCURO)
   ========================================== */

const themeToggleBtn = document.getElementById('theme-toggle');
const themeToggleMobileBtn = document.getElementById('theme-toggle-mobile');

// Função para aplicar o tema
function setTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
    updateToggleButtons('☀️', 'Modo Claro');
  } else {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('theme', 'light');
    updateToggleButtons('🌙', 'Modo Escuro');
  }
}

// Atualiza os ícones e rótulos dos botões
function updateToggleButtons(icon, text) {
  if (themeToggleBtn) {
    const iconSpan = themeToggleBtn.querySelector('.theme-toggle-icon');
    if (iconSpan) iconSpan.textContent = icon;
  }
  if (themeToggleMobileBtn) {
    themeToggleMobileBtn.innerHTML = `<span class="theme-toggle-icon">${icon}</span> ${text}`;
  }
}

// Alterna entre o tema Claro e Escuro
function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  if (currentTheme === 'dark') {
    setTheme('light');
  } else {
    setTheme('dark');
  }
}

// Verifica se já existe um tema salvo ou usa a preferência do sistema
function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
    setTheme('dark');
  } else {
    setTheme('light');
  }
}

// Ouvintes de clique nos botões
if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', toggleTheme);
}
if (themeToggleMobileBtn) {
  themeToggleMobileBtn.addEventListener('click', toggleTheme);
}

// Inicializa o tema ao carregar
initTheme();
