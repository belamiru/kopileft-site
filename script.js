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

// Калькулятор наклеек: линейная интерполяция общей стоимости между опорными точками.
(() => {
  const root = document.querySelector('.sticker-calculator-card');
  if (!root) return;
  const find = (selector) => root.querySelector(selector);
  const widthInput = find('#sticker-width');
  const heightInput = find('#sticker-height');
  const quantityInput = find('#sticker-quantity');
  const printInput = find('#sticker-print');
  const materials = [...root.querySelectorAll('[name="special-material"]')];
  const prices = [...root.querySelectorAll('[data-price-quantity]')];
  const total = find('#calc-total');
  const unit = find('#calc-unit');
  const detail = find('#calc-detail');
  const copy = find('#calc-copy');
  const copyStatus = find('#calc-copy-status');
  const fallback = find('#calc-copy-fallback');
  const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const unitMoney = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const areaFormat = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 4 });
  const cmFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const points = [[0.5, 1750], [1, 2500], [2, 3600], [4, 6400],
    [6, 8400], [10, 12000], [15, 16500], [20, 19000]];
  const ink = { cmyk: 0, white: 15, 'white-cmyk': 30 };
  const materialNames = { gold: 'Золотая плёнка', silver: 'Серебряная плёнка', holographic: 'Голографическая плёнка' };
  const printNames = { cmyk: 'Полноцветная печать', white: 'Белый цвет', 'white-cmyk': 'Белый + Полноцветная печать' };
  let orderText = '';

  function parseSize(value) {
    const normalized = String(value).trim().replace(',', '.');
    if (!/^\d+(?:\.\d+)?$/.test(normalized)) return NaN;
    return Number(normalized);
  }

  function basePrice(area) {
    if (area <= 0.5) return area * 3500;
    if (area >= 20) return area * 950;
    for (let i = 1; i < points.length; i++) {
      const [rightArea, rightPrice] = points[i];
      if (area <= rightArea) {
        const [leftArea, leftPrice] = points[i - 1];
        return leftPrice + (area - leftArea) * (rightPrice - leftPrice) / (rightArea - leftArea);
      }
    }
  }

  function update() {
    const size = find('[name="sticker-size"]:checked').value;
    const run = find('[name="sticker-run"]:checked').value;
    find('#calc-custom-size').hidden = size !== 'custom';
    find('#calc-custom-run').hidden = run !== 'custom';
    const width = size === 'custom' ? parseSize(widthInput.value) : Number(size);
    const height = size === 'custom' ? parseSize(heightInput.value) : Number(size);
    const quantity = run === 'custom' ? Number(quantityInput.value) : Number(run);
    const validSize = Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0
      && Number.isFinite(width * height * 10000);
    const validQuantity = Number.isInteger(quantity) && quantity >= 50 && quantity <= 10000;
    find('#calc-size-error').textContent = validSize ? '' : 'Укажите ширину и высоту в сантиметрах, например 2,5.';
    find('#calc-quantity-error').textContent = validQuantity ? '' : 'Для такого тиража напишите нам — обсудим возможность изготовления. Укажите целое число от 50 до 10 000.';
    widthInput.setAttribute('aria-invalid', String(size === 'custom' && !validSize));
    heightInput.setAttribute('aria-invalid', String(size === 'custom' && !validSize));
    quantityInput.setAttribute('aria-invalid', String(!validQuantity));
    const material = materials.find((input) => input.checked);
    const factor = 1 + ((material ? 10 : 0) + ink[printInput.value]) / 100;
    const calculate = (count) => basePrice(width * height * count / 1e4) * factor;
    prices.forEach((price) => {
      price.textContent = validSize ? `${money.format(calculate(Number(price.dataset.priceQuantity)))} ₽` : '—';
    });
    orderText = '';
    copy.disabled = !validSize || !validQuantity;
    copyStatus.textContent = '';
    fallback.hidden = true;
    fallback.value = '';
    if (copy.disabled) {
      total.textContent = '—';
      unit.textContent = '';
      detail.textContent = 'Укажите корректные размер и тираж для расчёта.';
      return;
    }
    const area = width * height * quantity / 1e4;
    const price = calculate(quantity);
    total.textContent = `${money.format(price)} ₽`;
    unit.textContent = `${unitMoney.format(price / quantity)} ₽ за штуку`;
    const displayArea = area < 0.001 ? areaFormat.format(area) : new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 }).format(area);
    detail.textContent = `Площадь: ${displayArea} м²`;
    orderText = [
      `Материал: ${material ? materialNames[material.value] : 'Белая плёнка'}`,
      `Размер: ${cmFormat.format(width)} × ${cmFormat.format(height)} см`, `Тираж: ${quantity} шт.`,
      `Печать: ${printNames[printInput.value]}`, `Площадь: ${displayArea} м²`,
      `Предварительная стоимость: ${money.format(price)} ₽`,
      `Цена за штуку: ${unitMoney.format(price / quantity)} ₽`,
      'Минимальный заказ — 500 ₽. Контурная резка включена.'
    ].join('\n');
  }

  root.addEventListener('change', (event) => {
    if (materials.includes(event.target) && event.target.checked) {
      materials.forEach((input) => { if (input !== event.target) input.checked = false; });
    }
    update();
  });
  root.addEventListener('input', (event) => {
    if (event.target === widthInput || event.target === heightInput || event.target === quantityInput) update();
  });
  copy.addEventListener('click', async () => {
    if (!orderText) return;
    const text = orderText;
    try {
      await navigator.clipboard.writeText(text);
      copyStatus.textContent = 'Параметры скопированы';
    } catch {
      fallback.value = text;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      copyStatus.textContent = 'Выделите и скопируйте параметры вручную.';
    }
  });
  update();
})();

// Страница «Полиграфия»: копирование шаблона запроса в финальном блоке.
(() => {
  const button = document.querySelector('#copy-request');
  if (!button) return;
  const status = document.querySelector('#copy-request-status');
  const fallbackArea = document.querySelector('#copy-request-fallback');
  const request = [
    'Здравствуйте! Хочу заказать печать полиграфии.',
    'Формат:',
    'Тираж:',
    'Печать: односторонняя / двухсторонняя',
    'Срок:',
    'Макет: приложу файлом'
  ].join('\n');

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Ниже — запасной способ для браузеров без доступа к Clipboard API.
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(area);
    return copied;
  }

  button.addEventListener('click', async () => {
    if (await copyToClipboard(request)) {
      status.textContent = 'Запрос скопирован — вставьте его в чат.';
      return;
    }
    if (fallbackArea) {
      fallbackArea.value = request;
      fallbackArea.hidden = false;
      fallbackArea.focus();
      fallbackArea.select();
      status.textContent = 'Выделите и скопируйте текст вручную.';
      return;
    }
    status.textContent = 'Не удалось скопировать. Напишите нам в Telegram или MAX.';
  });
})();
