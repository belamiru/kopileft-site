const nav = document.querySelector('.main-nav');
const menuButton = document.querySelector('.menu-button');
const dropdown = document.querySelector('.nav-dropdown');
const toggle = document.querySelector('.nav-dropdown-toggle');
function closeDropdown() {
  if (!dropdown || !toggle) return;
  dropdown.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
}
if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    menuButton.setAttribute('aria-expanded', String(open));
    if (!open) closeDropdown();
  });
}
if (toggle && dropdown) {
  toggle.addEventListener('click', () => {
    const open = dropdown.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (event) => {
    if (!dropdown.contains(event.target)) closeDropdown();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { closeDropdown(); toggle.focus(); }
  });
}

// Форма обратного звонка. Endpoint подключим после публикации сайта.
const callbackForm = document.querySelector('#callback-form');
const callbackPhone = document.querySelector('#callback-phone');
const callbackStatus = document.querySelector('#callback-status');
const CALLBACK_ENDPOINT = '/api/callback';

function normalizeRussianPhone(value) {
  let digits = value.replace(/\\D/g, '');
  if (digits.startsWith('8')) digits = `7${digits.slice(1)}`;
  if (digits.startsWith('9')) digits = `7${digits}`;
  if (!digits.startsWith('7')) return '';
  return digits.slice(0, 11);
}

function formatRussianPhone(value) {
  const digits = normalizeRussianPhone(value);
  if (!digits) return value.replace(/[^+\\d\\s()\\-]/g, '').slice(0, 18);
  const local = digits.slice(1);
  let result = '+7';
  if (local.length) result += ` (${local.slice(0, 3)}`;
  if (local.length >= 3) result += ')';
  if (local.length > 3) result += ` ${local.slice(3, 6)}`;
  if (local.length > 6) result += `-${local.slice(6, 8)}`;
  if (local.length > 8) result += `-${local.slice(8, 10)}`;
  return result;
}

function isValidRussianPhone(value) {
  return normalizeRussianPhone(value).length === 11;
}

if (callbackForm && callbackPhone && callbackStatus) {
  callbackPhone.addEventListener('input', () => {
    callbackPhone.value = formatRussianPhone(callbackPhone.value);
    callbackPhone.classList.remove('is-invalid');
    callbackStatus.textContent = '';
    callbackStatus.className = 'callback-status';
  });

  callbackForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const phone = normalizeRussianPhone(callbackPhone.value);
    callbackPhone.value = formatRussianPhone(phone);

    if (!isValidRussianPhone(phone)) {
      callbackPhone.classList.add('is-invalid');
      callbackStatus.textContent = 'Проверьте номер телефона.';
      callbackStatus.className = 'callback-status is-error';
      callbackPhone.focus();
      return;
    }

    callbackPhone.classList.remove('is-invalid');
    callbackStatus.textContent = 'Заявка отправляется…';
    callbackStatus.className = 'callback-status';

    try {
      const response = await fetch(CALLBACK_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, source: window.location.href })
      });
      if (!response.ok) throw new Error('Request failed');
      callbackForm.reset();
      callbackStatus.textContent = 'Спасибо! Мы скоро перезвоним.';
      callbackStatus.className = 'callback-status is-success';
    } catch (error) {
      callbackStatus.textContent = 'Форма готова, но отправка будет доступна после подключения сайта.';
      callbackStatus.className = 'callback-status is-error';
    }
  });
}
