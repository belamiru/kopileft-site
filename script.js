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

// Предварительный расчёт наклеек: площадь без технологических потерь.
(() => {
  const root=document.querySelector('.sticker-calculator-card'); if(!root)return;
  const w=root.querySelector('#sticker-width'),h=root.querySelector('#sticker-height'),q=root.querySelector('#sticker-quantity');
  const total=root.querySelector('#calc-total'),unit=root.querySelector('#calc-unit'),detail=root.querySelector('#calc-detail');
  const presets=[...root.querySelectorAll('[data-quantity]')];
  const mat={white:0,clear:0,holographic:10,gold:10,silver:10}, ink={cmyk:0,white:15,'white-cmyk':30};
  const rates=[[.5,3500],[1,2500],[2,1800],[4,1600],[6,1400],[10,1200],[15,1100],[20,1000],[Infinity,950]];
  const n=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}),r=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0});
  function update(){const width=+w.value,height=+h.value,qty=+q.value;presets.forEach(b=>b.classList.toggle('is-active',+b.dataset.quantity===qty));
    if(!width||!height||!qty){total.textContent='—';unit.textContent='— ₽ за штуку';detail.textContent='Введите размер и тираж для расчёта.';return;}
    if(!Number.isInteger(qty)||qty<50||qty>10000){total.textContent='—';unit.textContent='';detail.textContent='Для такого тиража напишите нам — обсудим возможность изготовления.';return;}
    const area=width*height*qty/1e6,rate=rates.find(([limit])=>area<=limit)[1],base=area*rate;
    const m=root.querySelector('[name="material"]:checked').value,p=root.querySelector('[name="print-type"]:checked').value;
    const price=Math.max(500,base*(1+(mat[m]+ink[p])/100));total.textContent=`${r.format(Math.round(price))} ₽`;unit.textContent=`${n.format(price/qty)} ₽ за штуку`;detail.textContent=`Площадь ${n.format(area)} м² · тариф ${r.format(rate)} ₽/м²`;
  }
  root.querySelectorAll('input').forEach(el=>el.addEventListener('input',update));root.querySelectorAll('input[type=radio]').forEach(el=>el.addEventListener('change',update));
  presets.forEach(b=>b.addEventListener('click',()=>{q.value=b.dataset.quantity;update();}));
  root.querySelector('#calc-copy').addEventListener('click',async()=>{const m=root.querySelector('[name="material"]:checked').closest('label').textContent.trim(),p=root.querySelector('[name="print-type"]:checked').closest('label').textContent.trim();const text=`Материал: ${m}\nРазмер: ${w.value||'—'} × ${h.value||'—'} мм\nТираж: ${q.value||'—'}\nПечать: ${p}\n${detail.textContent}\nСтоимость: ${total.textContent}`;const status=root.querySelector('#calc-copy-status');try{await navigator.clipboard.writeText(text);status.textContent='Параметры скопированы';}catch{status.textContent=text;}});
  update();
})();
