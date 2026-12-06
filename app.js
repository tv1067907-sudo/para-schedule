const $ = id => document.getElementById(id);
const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const dayNames = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
const slots = ['08:30', '10:10', '12:10', '13:50', '15:30'];
const ends = ['10:00', '11:40', '13:40', '15:20', '17:00'];
const timezone = 'Europe/Samara';
const DAY = 86400000;
const weekNames = { above: 'Над чертой', below: 'Под чертой' };
// The student confirmed that the week starting 7 December 2026 is below the line.
const anchorMonday = Date.UTC(2026, 11, 7);
function blankLesson() { return { kind: 'class', subject: '', room: '' }; }
function dayIndex(date) { return (date.getUTCDay() + 6) % 7; }
function monday(date) { return new Date(date.getTime() - dayIndex(date) * DAY); }
function addDays(date, amount) { return new Date(date.getTime() + amount * DAY); }
function dateKey(date) { return date.toISOString().slice(0, 10); }
function todayDate() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: timezone, year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(new Date()).map(part => [part.type, part.value]));
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
}
function weekType(date) {
  const difference = Math.round((monday(date).getTime() - anchorMonday) / (7 * DAY));
  return ((difference % 2) + 2) % 2 === 0 ? 'below' : 'above';
}
function normalizeLesson(value) {
  if (Array.isArray(value)) return { kind: 'class', subject: String(value[0] || ''), room: String(value[1] || '') };
  return {
    kind: ['class', 'gap', 'none'].includes(value?.kind) ? value.kind : 'class',
    subject: typeof value?.subject === 'string' ? value.subject : '',
    room: typeof value?.room === 'string' ? value.room : ''
  };
}
function migrateData(stored) {
  const result = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
  const schedules = {};
  for (const type of ['above', 'below']) {
    schedules[type] = {};
    for (let day = 0; day < 7; day++) {
      const existing = result.schedules?.[type]?.[day];
      if (Array.isArray(existing) && existing.length) {
        schedules[type][day] = existing.slice(0, slots.length).map(normalizeLesson);
      } else {
        const old = result.week?.[day] || {};
        const filled = Object.entries(old).filter(([, value]) => Array.isArray(value) && value.some(Boolean)).map(([index]) => Number(index) + 1).filter(Number.isFinite);
        const count = Math.min(slots.length, Math.max(1, Number(result.counts?.[day]) || 1, ...filled));
        schedules[type][day] = Array.from({ length: count }, (_, index) => normalizeLesson(old[index]));
      }
    }
  }
  result.schedules = schedules;
  delete result.week;
  delete result.counts;
  delete result.address;
  delete result.travel;
  result.version = 2;
  return result;
}
let stored;
try { stored = JSON.parse(localStorage.getItem('para')); } catch {}
const data = migrateData(stored);
const initialDate = todayDate();
const initialView = dayIndex(initialDate) === 6 ? addDays(initialDate, 1) : initialDate;
let selectedMonday = monday(initialView);
let selectedDay = dayIndex(initialView);
let arrivalSlot = 'auto';
function selectedDate() { return addDays(selectedMonday, selectedDay); }
function selectedLessons() { return data.schedules[weekType(selectedDate())][selectedDay]; }
function dateLabel(date) {
  return new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(date);
}
function relativeDate(date) {
  const distance = Math.round((date - todayDate()) / DAY);
  if (distance === 0) return 'Сегодня';
  if (distance === 1) return 'Завтра';
  if (distance === -1) return 'Вчера';
  return dateLabel(date);
}
function save() {
  try { localStorage.setItem('para', JSON.stringify(data)); }
  catch { $('status').textContent = 'Не удалось сохранить данные в браузере.'; }
}
function availableClasses(lessons) {
  return lessons.flatMap((lesson, index) => lesson.kind === 'class' && lesson.subject.trim() ? [{ ...lesson, index }] : []);
}
function departureFor(date, index, duration) {
  const [hours, minutes] = slots[index].split(':').map(Number);
  const departureMinutes = hours * 60 + minutes - duration - 15;
  const offset = Math.floor(departureMinutes / 1440);
  const normalized = ((departureMinutes % 1440) + 1440) % 1440;
  return {
    date: addDays(date, offset),
    time: `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`
  };
}
function renderArrivalOptions() {
  const select = $('arrival');
  const classes = availableClasses(selectedLessons());
  if (arrivalSlot !== 'auto' && !classes.some(lesson => String(lesson.index) === arrivalSlot)) arrivalSlot = 'auto';
  select.replaceChildren();
  const auto = document.createElement('option');
  auto.value = 'auto';
  auto.textContent = classes.length ? 'К первой паре по расписанию' : 'Сначала добавьте предмет';
  select.append(auto);
  classes.forEach(lesson => {
    const option = document.createElement('option');
    option.value = String(lesson.index);
    option.textContent = `${lesson.index + 1} пара · ${slots[lesson.index]} · ${lesson.subject}`;
    select.append(option);
  });
  select.value = arrivalSlot;
  select.disabled = !classes.length;
}
function renderHeader() {
  const type = weekType(selectedDate());
  $('week-range').textContent = `${dateLabel(selectedMonday)} — ${dateLabel(addDays(selectedMonday, 6))}`;
  const current = monday(todayDate()).getTime() === selectedMonday.getTime();
  $('week-caption').textContent = `${weekNames[type]} · ${current ? 'текущая неделя' : 'повторяется каждые 2 недели'}`;
  for (const name of ['above', 'below']) {
    const button = $('week-' + name);
    button.className = name === type ? 'active' : '';
    button.setAttribute('aria-pressed', String(name === type));
  }
  $('tabs').replaceChildren(...days.map((name, day) => {
    const button = document.createElement('button');
    const date = addDays(selectedMonday, day);
    button.textContent = `${name} ${date.getUTCDate()}`;
    button.setAttribute('aria-label', `${dayNames[day]}, ${dateLabel(date)}`);
    button.setAttribute('aria-pressed', String(day === selectedDay));
    button.className = day === selectedDay ? 'active' : '';
    button.onclick = () => { selectedDay = day; arrivalSlot = 'auto'; render(); };
    return button;
  }));
  $('selected-day').textContent = `${relativeDate(selectedDate())} · ${dayNames[selectedDay]}, ${dateLabel(selectedDate())}`;
}
function renderRows() {
  const lessons = selectedLessons();
  const rows = lessons.map((lesson, index) => {
    const row = document.createElement('div');
    row.className = `lesson-row lesson-${lesson.kind}`;
    const time = document.createElement('div');
    time.className = 'lesson-time';
    const number = document.createElement('strong');
    number.textContent = `${index + 1} пара`;
    const hours = document.createElement('small');
    hours.textContent = `${slots[index]}–${ends[index]}`;
    time.append(number, hours);
    const content = document.createElement('div');
    content.className = 'lesson-content';
    const kind = document.createElement('select');
    kind.className = 'lesson-kind';
    kind.setAttribute('aria-label', `Статус ${index + 1} пары`);
    for (const [value, label] of [['class', 'Пара'], ['gap', 'Окно'], ['none', 'Нет пары']]) {
      const option = document.createElement('option');
      option.value = value; option.textContent = label; kind.append(option);
    }
    kind.value = lesson.kind;
    kind.onchange = () => { lesson.kind = kind.value; save(); renderRows(); digest(); };
    content.append(kind);
    if (lesson.kind === 'class') {
      const fields = document.createElement('div');
      fields.className = 'lesson-fields';
      for (const [field, placeholder, limit] of [['subject', 'Название предмета', 100], ['room', 'Кабинет', 30]]) {
        const input = document.createElement('input');
        input.placeholder = placeholder; input.maxLength = limit; input.value = lesson[field];
        input.setAttribute('aria-label', `${placeholder}, ${index + 1} пара`);
        input.oninput = () => { lesson[field] = input.value.trim(); save(); digest(); };
        fields.append(input);
      }
      content.append(fields);
    } else {
      const note = document.createElement('p');
      note.className = 'slot-message';
      note.textContent = lesson.kind === 'gap' ? 'Свободное время между занятиями' : 'Занятия в этом слоте нет';
      content.append(note);
    }
    row.append(time, content);
    if (index === lessons.length - 1 && index > 0) {
      const remove = document.createElement('button');
      remove.className = 'remove-class'; remove.textContent = 'Убрать слот';
      remove.setAttribute('aria-label', `Убрать ${index + 1} слот`);
      remove.onclick = () => {
        if ((lesson.subject || lesson.room) && !confirm('Удалить последний слот вместе с предметом и аудиторией?')) return;
        lessons.pop(); save(); renderRows(); digest();
      };
      content.append(remove);
    }
    return row;
  });
  $('rows').replaceChildren(...rows);
  $('add-class').disabled = lessons.length >= slots.length;
  $('add-class').textContent = lessons.length >= slots.length ? 'Добавлены все 5 слотов' : '＋ Добавить слот пары';
}
function digest() {
  renderArrivalOptions();
  const date = selectedDate();
  const classes = availableClasses(selectedLessons());
  $('greeting').textContent = `План · ${relativeDate(date).toLowerCase()}`;
  $('plan-date').textContent = `${dayNames[selectedDay]}, ${dateLabel(date)} · ${weekNames[weekType(date)]}`;
  $('summary').textContent = classes.length ? classes.map(lesson => `${lesson.index + 1} пара · ${slots[lesson.index]} · ${lesson.subject}${lesson.room ? ' · ауд. ' + lesson.room : ''}`).join(' / ') : 'На выбранный день занятий нет. Добавьте предмет в слот со статусом «Пара».';
  const duration = Number(data.journeyMinutes);
  const validDuration = Number.isInteger(duration) && duration >= 1 && duration <= 360;
  $('travel').textContent = validDuration ? `${duration} мин` : '—';
  const target = arrivalSlot === 'auto' ? classes[0] : classes.find(lesson => String(lesson.index) === arrivalSlot);
  if (target && validDuration) {
    const leave = departureFor(date, target.index, duration);
    $('leave').textContent = leave.time;
    $('leave-date').textContent = `${relativeDate(leave.date)}, ${dateLabel(leave.date)}`;
    $('departure-note').textContent = `К ${target.index + 1} паре в ${slots[target.index]} · ${target.subject} · запас 15 минут`;
  } else {
    $('leave').textContent = '—';
    $('leave-date').textContent = relativeDate(date);
    $('departure-note').textContent = classes.length ? 'Укажите время в пути, чтобы рассчитать выход.' : 'Для расчёта выхода добавьте занятие на выбранный день.';
  }
}
function render() { renderHeader(); renderRows(); digest(); }
$('add-class').onclick = () => {
  const lessons = selectedLessons();
  if (lessons.length < slots.length) { lessons.push(blankLesson()); save(); renderRows(); digest(); }
};
$('arrival').onchange = () => { arrivalSlot = $('arrival').value; digest(); };
$('previous-week').onclick = () => { selectedMonday = addDays(selectedMonday, -7); arrivalSlot = 'auto'; render(); };
$('next-week').onclick = () => { selectedMonday = addDays(selectedMonday, 7); arrivalSlot = 'auto'; render(); };
$('go-today').onclick = () => { const date = todayDate(); selectedMonday = monday(date); selectedDay = dayIndex(date); arrivalSlot = 'auto'; render(); };
for (const type of ['above', 'below']) {
  $('week-' + type).onclick = () => {
    if (weekType(selectedMonday) !== type) selectedMonday = addDays(selectedMonday, 7);
    arrivalSlot = 'auto'; render();
  };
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
setInterval(() => { renderHeader(); digest(); }, 60000);
setInterval(loadWeather, 15 * 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { updateClock(); renderHeader(); digest(); loadWeather(); }
});
