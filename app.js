const $ = id => document.getElementById(id);
const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const slots = ['08:30', '10:10', '12:10', '13:50', '15:30'];
const timezone = 'Europe/Samara';
let data;
try { data = JSON.parse(localStorage.getItem('para')) || {}; } catch { data = {}; }
if (!data || typeof data !== 'object' || Array.isArray(data)) data = {};
data.week = data.week && typeof data.week === 'object' ? data.week : {};
data.counts = data.counts && typeof data.counts === 'object' ? data.counts : {};
// Preserve all previously filled slots when migrating from the five-row grid.
for (let day = 0; day < 7; day++) {
  const filled = Object.entries(data.week[day] || {}).filter(([, value]) => Array.isArray(value) && value.some(Boolean)).map(([index]) => Number(index) + 1);
  data.counts[day] = Math.min(5, Math.max(1, Number(data.counts[day]) || 1, ...filled));
}
// Old automatic estimates are superseded by an explicit user-entered duration.
delete data.travel;
delete data.address;
let selected = today();
function today() {
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short' }).format(new Date());
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday);
}
function save() {
  try { localStorage.setItem('para', JSON.stringify(data)); }
  catch { $('status').textContent = 'Не удалось сохранить данные в браузере.'; }
}
function render() {
  $('tabs').replaceChildren(...days.map((name, day) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.className = day === selected ? 'active' : '';
    button.onclick = () => { selected = day; render(); };
    return button;
  }));
  const rows = [];
  for (let index = 0; index < data.counts[selected]; index++) {
    const row = document.createElement('tr');
    const time = document.createElement('td');
    time.textContent = slots[index];
    const label = document.createElement('small');
    label.textContent = `${index + 1} пара`;
    time.append(label);
    if (index === data.counts[selected] - 1 && index > 0) {
      const remove = document.createElement('button');
      remove.textContent = 'Убрать';
      remove.className = 'remove-class';
      remove.setAttribute('aria-label', `Убрать ${index + 1} пару`);
      remove.onclick = () => {
        const value = data.week[selected]?.[index];
        if (value?.some(Boolean) && !confirm('Удалить последнюю пару вместе с предметом и аудиторией?')) return;
        delete data.week[selected]?.[index];
        data.counts[selected]--;
        save(); render();
      };
      time.append(remove);
    }
    row.append(time);
    ['Предмет', 'Кабинет'].forEach((name, field) => {
      const cell = document.createElement('td');
      const input = document.createElement('input');
      input.placeholder = name;
      input.setAttribute('aria-label', `${name}, ${index + 1} пара`);
      input.maxLength = field ? 30 : 100;
      input.value = data.week[selected]?.[index]?.[field] || '';
      input.oninput = () => {
        data.week[selected] ??= {};
        data.week[selected][index] ??= ['', ''];
        data.week[selected][index][field] = input.value.trim();
        save(); digest();
      };
      cell.append(input); row.append(cell);
    });
    rows.push(row);
  }
  $('rows').replaceChildren(...rows);
  $('add-class').disabled = data.counts[selected] >= slots.length;
  $('add-class').textContent = data.counts[selected] >= slots.length ? 'Добавлены все 5 пар' : '＋ Добавить пару';
  digest();
}
$('add-class').onclick = () => {
  if (data.counts[selected] < slots.length) { data.counts[selected]++; save(); render(); }
};
function digest() {
  const classes = Object.entries(data.week[today()] || {}).filter(([index, value]) => Number(index) < data.counts[today()] && value?.[0]);
  $('summary').textContent = classes.length ? classes.map(([index, value]) => `${slots[index]} · ${value[0]}${value[1] ? ' · ауд. ' + value[1] : ''}`).join(' / ') : 'Сегодня пар нет. Время для себя или самостоятельной работы.';
  const duration = Number(data.journeyMinutes);
  $('travel').textContent = duration > 0 ? `${duration} мин` : '—';
  if (classes.length && duration > 0) {
    const first = slots[classes[0][0]].split(':').map(Number);
    const leave = first[0] * 60 + first[1] - duration - 15;
    const clock = ((leave % 1440) + 1440) % 1440;
    $('leave').textContent = `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}${leave < 0 ? ' накануне' : ''}`;
  } else $('leave').textContent = '—';
}
$('journey').value = data.journeyMinutes || '';
$('journey').oninput = () => {
  const input = $('journey');
  const value = Number(input.value);
  const valid = input.value !== '' && Number.isInteger(value) && value >= 1 && value <= 360;
  input.setCustomValidity(valid || input.value === '' ? '' : 'Введите целое число от 1 до 360 минут.');
  $('status').textContent = input.validationMessage;
  data.journeyMinutes = valid ? value : null;
  save(); digest();
};
function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('theme-toggle').setAttribute('aria-pressed', String(dark));
  $('theme-toggle').setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  $('theme-icon').textContent = dark ? '☀' : '☾';
  $('theme-label').textContent = dark ? 'Светлая тема' : 'Тёмная тема';
}
$('theme-toggle').onclick = () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('para-theme', theme); } catch {}
  updateThemeButton();
};
updateThemeButton();
const weatherCodes = {
  0: ['☀️', 'Ясно'], 1: ['🌤️', 'Преимущественно ясно'], 2: ['⛅', 'Переменная облачность'], 3: ['☁️', 'Пасмурно'],
  45: ['🌫️', 'Туман'], 48: ['🌫️', 'Изморозь'], 51: ['🌦️', 'Слабая морось'], 53: ['🌦️', 'Морось'], 55: ['🌧️', 'Сильная морось'],
  56: ['🌧️', 'Ледяная морось'], 57: ['🌧️', 'Ледяная морось'], 61: ['🌧️', 'Небольшой дождь'], 63: ['🌧️', 'Дождь'], 65: ['🌧️', 'Сильный дождь'],
  66: ['🌧️', 'Ледяной дождь'], 67: ['🌧️', 'Ледяной дождь'], 71: ['🌨️', 'Небольшой снег'], 73: ['🌨️', 'Снег'], 75: ['❄️', 'Сильный снег'],
  77: ['❄️', 'Снежная крупа'], 80: ['🌦️', 'Небольшой ливень'], 81: ['🌧️', 'Ливень'], 82: ['🌧️', 'Сильный ливень'],
  85: ['🌨️', 'Снежный заряд'], 86: ['🌨️', 'Сильный снежный заряд'], 95: ['⛈️', 'Гроза'], 96: ['⛈️', 'Гроза с градом'], 97: ['⛈️', 'Сильная гроза'], 99: ['⛈️', 'Гроза с градом']
};
async function loadWeather() {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=56.85&longitude=53.2&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FSamara&forecast_days=1';
    const response = await fetch(url);
    if (!response.ok) throw new Error('weather');
    const weather = await response.json();
    const current = weather.current;
    if (!Number.isFinite(current?.temperature_2m)) throw new Error('weather');
    const [icon, description] = weatherCodes[current.weather_code] || ['🌡️', 'Погода сейчас'];
    const visibleIcon = current.is_day === 0 && current.weather_code <= 1 ? '🌙' : icon;
    $('weather').textContent = `${visibleIcon} ${Math.round(current.temperature_2m)} °C`;
    $('weather-condition').textContent = description;
    $('weather-detail').textContent = `Ощущается как ${Math.round(current.apparent_temperature)} °C · сегодня ${Math.round(weather.daily.temperature_2m_min[0])}…${Math.round(weather.daily.temperature_2m_max[0])} °C`;
  } catch {
    $('weather').textContent = 'Нет данных';
    $('weather-condition').textContent = 'Прогноз временно недоступен';
    $('weather-detail').textContent = 'Повторим запрос автоматически';
  }
}
const timeFormatter = new Intl.DateTimeFormat('ru-RU', { timeZone: timezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const dateFormatter = new Intl.DateTimeFormat('ru-RU', { timeZone: timezone, weekday: 'long', day: 'numeric', month: 'long' });
function updateClock() {
  const now = new Date();
  $('clock').textContent = timeFormatter.format(now);
  $('clock').dateTime = now.toISOString();
  $('date').textContent = dateFormatter.format(now);
}
render(); save(); updateClock(); loadWeather();
setInterval(updateClock, 1000);
setInterval(digest, 60000);
setInterval(loadWeather, 15 * 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { updateClock(); digest(); loadWeather(); } });
