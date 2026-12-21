const $ = id => document.getElementById(id);
const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const dayNames = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
const slots = ['08:30', '10:10', '12:20', '14:00', '15:40', '17:20', '19:00'];
const ends = ['10:00', '11:40', '13:50', '15:30', '17:10', '18:50', '20:30'];
const timezone = 'Europe/Samara';
const DAY = 86400000;
const weekNames = { above: 'Над чертой', below: 'Под чертой' };
// The student confirmed that the week starting 7 December 2026 is below the line.
const anchorMonday = Date.UTC(2026, 11, 7);
function blankLesson(kind = 'class') { return { kind, subject: '', room: '', teacher: '', type: '' }; }

const presetId = 'c25-201-1';
const presetName = 'С25-201-1';
const practice = 'Практические занятия';
const laboratory = 'Лабораторные работы';
const lecture = 'Лекция';
const physics = 'Физика';
const project = 'Основы проектной деятельности';
const statistics = 'Теория вероятностей и математическая статистика';
const programming = 'Современные языки программирования';
const electrotechnics = 'Теоретические основы электротехники';
const metrology = 'Метрология, стандартизация и сертификация';
const microelectronics = 'Физические основы микроэлектроники';
const preset = {
  below: {
    0: [[3, physics, '1-426', 'Бузилов С.В.', laboratory], [4, project, '2-239', 'Зайцева Е.М.', practice], [5, physics, '1-421', 'Бузилов С.В.', practice], [6, physics, '1-426', 'Бузилов С.В.', laboratory]],
    1: [[2, statistics, '1-2', 'Айзикович А.А.', lecture], [3, 'Общая физическая подготовка', '', '', practice]],
    2: [[1, programming, '2-235', 'Сидорина В.А.', laboratory], [2, programming, '2-235', 'Сидорина В.А.', laboratory], [3, programming, '2-233а', 'Сидорина В.А.', lecture], [4, 'Основы экономики', '3-6', 'Шереметов Д.А.', lecture], [5, 'Правоведение', '6-202', 'Красильников В.Г.', practice]],
    3: [[2, physics, '1-3', 'Бузилов С.В.', lecture]],
    4: [[2, 'Дискретная математика', '1-2', 'Ицков А.Г.', lecture], [3, 'Правоведение', 'СЦ «Интеграл»', 'Гимазетдинов Д.Р.', lecture], [4, microelectronics, '2-238', 'Булатова Е.Г.', lecture]],
    5: [[6, project, 'Дистант', 'Устинова Н.П.', lecture]]
  },
  above: {
    0: [[1, statistics, '1-523', 'Айзикович А.А.', practice], [2, 'Дискретная математика', '1-408', 'Ицков А.Г.', practice]],
    1: [[3, 'Общая физическая подготовка', '', '', practice], [4, programming, '2-233а', 'Сидорина В.А.', lecture]],
    2: [[1, electrotechnics, '2-11061', 'Булатова Е.Г.', laboratory], [2, electrotechnics, '2-11061', 'Булатова Е.Г.', laboratory], [3, metrology, '2-236', 'Булатова Е.Г.', lecture], [4, 'Основы экономики', '6-508', 'Шереметов Д.А.', practice]],
    3: [[2, physics, '1-3', 'Бузилов С.В.', lecture], [3, metrology, '2-234', 'Булатова Е.Г.', laboratory], [4, metrology, '2-234', 'Булатова Е.Г.', laboratory]],
    4: [[3, electrotechnics, '2-233а', 'Булатова Е.Г.', lecture], [4, microelectronics, '2-236', 'Булатова Е.Г.', practice], [5, microelectronics, '2-11061', 'Булатова Е.Г.', laboratory], [6, microelectronics, '2-11061', 'Булатова Е.Г.', laboratory]]
  }
};
function makePresetSchedules() {
  const schedules = {};
  for (const week of ['above', 'below']) {
    schedules[week] = {};
    for (let day = 0; day < 7; day++) {
      const entries = preset[week][day] || [];
      const last = entries.at(-1)?.[0] || 1;
      const lessons = Array.from({ length: last }, () => blankLesson('none'));
      for (const [number, subject, room, teacher, type] of entries) {
        lessons[number - 1] = { kind: 'class', subject, room, teacher, type };
      }
      schedules[week][day] = lessons;
    }
  }
  return schedules;
}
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
  if (Array.isArray(value)) value = { kind: 'class', subject: String(value[0] || ''), room: String(value[1] || '') };
  return {
    kind: ['class', 'gap', 'none'].includes(value?.kind) ? value.kind : 'class',
    subject: typeof value?.subject === 'string' ? value.subject.slice(0, 100) : '',
    room: typeof value?.room === 'string' ? value.room.slice(0, 30) : '',
    teacher: typeof value?.teacher === 'string' ? value.teacher.slice(0, 80) : '',
    type: typeof value?.type === 'string' ? value.type.slice(0, 40) : ''
  };
}
function normalizeSchedules(value) {
  const schedules = {};
  for (const type of ['above', 'below']) {
    schedules[type] = {};
    for (let day = 0; day < 7; day++) {
      const lessons = value?.[type]?.[day];
      schedules[type][day] = Array.isArray(lessons) && lessons.length ? lessons.slice(0, slots.length).map(normalizeLesson) : [blankLesson()];
    }
  }
  return schedules;
}
function cleanGroupName(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, 40) : '';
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
  const groups = [];
  if (Array.isArray(result.groups)) {
    for (const group of result.groups) {
      if (!group || typeof group.id !== 'string' || group.id === 'personal' || !cleanGroupName(group.name)) continue;
      if (!groups.some(existing => existing.id === group.id)) groups.push({ id: group.id, name: cleanGroupName(group.name), sharedName: cleanGroupName(group.sharedName), schedules: normalizeSchedules(group.schedules) });
    }
  } else {
    groups.push({ id: presetId, name: presetName, schedules: makePresetSchedules() });
  }
  result.groups = groups;
  const hasPersonal = Object.values(schedules).some(week => Object.values(week).some(day => day.some(lesson => lesson.subject || lesson.room || lesson.teacher)));
  if (result.activeGroup !== 'personal' && !groups.some(group => group.id === result.activeGroup)) result.activeGroup = hasPersonal ? 'personal' : (groups[0]?.id || 'personal');
  delete result.week;
  delete result.counts;
  delete result.address;
  delete result.travel;
  result.version = 3;
  return result;
}
let stored;
try { stored = JSON.parse(localStorage.getItem('para')); } catch {}
const data = migrateData(stored);
const initialDate = todayDate();
const initialView = dayIndex(initialDate) === 6 ? addDays(initialDate, 1) : initialDate;
let selectedMonday = monday(initialView);
let selectedDay = dayIndex(initialView);
function selectedDate() { return addDays(selectedMonday, selectedDay); }
function activeGroup() { return data.groups.find(group => group.id === data.activeGroup); }
function selectedLessons() { return (activeGroup()?.schedules || data.schedules)[weekType(selectedDate())][selectedDay]; }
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
function dayTitle(date) {
  const label = `${dayNames[dayIndex(date)]}, ${dateLabel(date)}`;
  const relative = relativeDate(date);
  if (relative !== dateLabel(date)) return `${relative} · ${label}`;
  return label.charAt(0).toUpperCase() + label.slice(1);
}
function save() {
  try { localStorage.setItem('para', JSON.stringify(data)); }
  catch { $('status').textContent = 'Не удалось сохранить данные в браузере.'; }
}
function renderGroups() {
  const options = [{ id: 'personal', name: 'Личное расписание' }, ...data.groups];
  $('group-select').replaceChildren(...options.map(group => {
    const option = document.createElement('option');
    option.value = group.id;
    option.textContent = group.name;
    return option;
  }));
  $('group-select').value = data.activeGroup;
  $('delete-group').hidden = !activeGroup();
  $('restore-preset').hidden = data.groups.some(group => group.id === presetId);
  $('schedule-title').textContent = activeGroup() ? `Расписание ${activeGroup().name}` : 'Моё расписание';
}
function chooseGroup(id) {
  data.activeGroup = id;
  $('share-panel').hidden = true;
  $('group-status').textContent = '';
  renderGroups(); render(); save();
}
function addGroup(name, schedules = normalizeSchedules(), sharedName = '', id = `group-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`) {
  const group = { id, name, sharedName, schedules };
  data.groups.push(group);
  chooseGroup(id);
  return group;
}
function groupByName(name) {
  return data.groups.find(group => group.name.toLocaleLowerCase('ru') === name.toLocaleLowerCase('ru'));
}
function uniqueGroupName(name) {
  if (!groupByName(name)) return name;
  let number = 2;
  while (groupByName(`${name.slice(0, 32)} (${number})`)) number++;
  return `${name.slice(0, 32)} (${number})`;
}
function bytesToBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function base64ToBytes(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length > 150000) throw new Error('Invalid link');
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}
async function readSharedBytes(stream) {
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 100000) { await reader.cancel(); throw new Error('Schedule too large'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}
async function encodeGroup(group) {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, name: group.name, schedules: group.schedules }));
  if (typeof CompressionStream === 'function') {
    const compressed = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
    return `z.${bytesToBase64(await readSharedBytes(compressed))}`;
  }
  return `b.${bytesToBase64(bytes)}`;
}
async function decodeGroup(value) {
  const [format, payload, extra] = value.split('.');
  if (extra || !payload || !['z', 'b'].includes(format)) throw new Error('Invalid format');
  let bytes = base64ToBytes(payload);
  if (format === 'z') bytes = await readSharedBytes(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')));
  if (bytes.byteLength > 100000) throw new Error('Schedule too large');
  const shared = JSON.parse(new TextDecoder().decode(bytes));
  const name = cleanGroupName(shared?.name);
  if (shared?.v !== 1 || !name || !shared.schedules?.above || !shared.schedules?.below) throw new Error('Invalid schedule');
  return { name, schedules: normalizeSchedules(shared.schedules) };
}
async function shareGroup() {
  const groupId = data.activeGroup;
  const group = activeGroup() || { name: 'Личное расписание', schedules: data.schedules };
  const url = new URL(location.href);
  url.search = '';
  const standardPreset = group.id === presetId && group.name === presetName && JSON.stringify(group.schedules) === JSON.stringify(makePresetSchedules());
  url.hash = standardPreset ? `group=${presetId}` : `schedule=${await encodeGroup(group)}`;
  if (data.activeGroup !== groupId) return;
  $('share-link').value = url.href;
  $('group-form').hidden = true;
  $('share-panel').hidden = false;
  $('share-status').textContent = '';
}
async function importSharedGroup() {
  const hash = new URLSearchParams(location.hash.slice(1));
  try {
    let shared;
    const presetLink = hash.get('group') === presetId;
    if (presetLink) shared = { name: presetName, schedules: makePresetSchedules() };
    else if (hash.has('schedule')) shared = await decodeGroup(hash.get('schedule'));
    else return;
    const existing = data.groups.find(group => (group.name === shared.name || group.sharedName === shared.name) && JSON.stringify(group.schedules) === JSON.stringify(shared.schedules));
    if (existing) chooseGroup(existing.id);
    else if (presetLink && !data.groups.some(group => group.id === presetId)) addGroup(uniqueGroupName(shared.name), shared.schedules, shared.name, presetId);
    else addGroup(uniqueGroupName(shared.name), shared.schedules, shared.name);
    $('group-status').textContent = 'Расписание по ссылке сохранено.';
    history.replaceState(null, '', location.pathname + location.search);
  } catch { $('group-status').textContent = 'Не удалось открыть расписание по ссылке.'; }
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
    button.onclick = () => { selectedDay = day; render(); };
    return button;
  }));
  $('selected-day').textContent = dayTitle(selectedDate());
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
    const picker = document.createElement('label');
    picker.className = 'slot-picker';
    const chevron = document.createElement('span');
    chevron.className = 'slot-chevron';
    chevron.textContent = '⌄';
    chevron.setAttribute('aria-hidden', 'true');
    const hours = document.createElement('small');
    hours.textContent = `${slots[index]}–${ends[index]}`;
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
    picker.append(number, chevron, kind);
    time.append(picker, hours);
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
      const details = document.createElement('details');
      details.className = 'lesson-details';
      const detailsLabel = document.createElement('summary');
      function updateDetails() {
        detailsLabel.textContent = [lesson.type, lesson.teacher].filter(Boolean).join(' · ') || 'Преподаватель и тип занятия';
      }
      updateDetails();
      details.append(detailsLabel);
      const extraFields = document.createElement('div');
      extraFields.className = 'extra-fields';
      for (const [field, placeholder, limit] of [['teacher', 'Преподаватель', 80], ['type', 'Тип занятия', 40]]) {
        const input = document.createElement('input');
        input.placeholder = placeholder; input.maxLength = limit; input.value = lesson[field];
        input.setAttribute('aria-label', `${placeholder}, ${index + 1} пара`);
        input.oninput = () => { lesson[field] = input.value.trim(); updateDetails(); save(); };
        extraFields.append(input);
      }
      details.append(extraFields);
      content.append(details);
    } else {
      const note = document.createElement('p');
      note.className = 'slot-message';
      note.textContent = lesson.kind === 'gap' ? 'Окно · свободное время' : 'Нет пары';
      content.append(note);
    }
    row.append(time, content);
    if (index === lessons.length - 1 && index > 0) {
      const remove = document.createElement('button');
      remove.className = 'remove-class'; remove.textContent = 'Убрать слот';
      remove.setAttribute('aria-label', `Убрать ${index + 1} слот`);
      remove.onclick = () => {
        if ((lesson.subject || lesson.room || lesson.teacher || lesson.type) && !confirm('Удалить последний слот вместе с данными о занятии?')) return;
        lessons.pop(); save(); renderRows(); digest();
      };
      content.append(remove);
    }
    return row;
  });
  $('rows').replaceChildren(...rows);
  $('add-class').disabled = lessons.length >= slots.length;
  $('add-class').textContent = lessons.length >= slots.length ? `Добавлены все ${slots.length} слотов` : '＋ Добавить слот пары';
}
function digest() {
  const date = selectedDate();
  const classes = availableClasses(selectedLessons());
  const relative = relativeDate(date);
  $('greeting').textContent = relative === dateLabel(date) ? 'План на день' : `План · ${relative.toLowerCase()}`;
  $('plan-date').textContent = `${dayNames[selectedDay]}, ${dateLabel(date)} · ${weekNames[weekType(date)]}`;
  $('summary').textContent = classes.length ? classes.map(lesson => `${lesson.index + 1} пара · ${slots[lesson.index]} · ${lesson.subject}${lesson.room ? ' · ' + (/^\d/.test(lesson.room) ? 'ауд. ' : '') + lesson.room : ''}`).join('\n') : 'На выбранный день занятий нет.';
  const duration = Number(data.journeyMinutes);
  const validDuration = Number.isInteger(duration) && duration >= 1 && duration <= 360;
  const target = classes.find(lesson => !/^дистант/i.test(lesson.room.trim()));
  if (target && validDuration) {
    const leave = departureFor(date, target.index, duration);
    $('leave').textContent = leave.time;
    $('leave-status').textContent = '';
  } else {
    $('leave').textContent = '—';
    $('leave-status').textContent = target ? 'Укажите время в пути.' : classes.length ? 'Занятия дистанционно' : 'Нет занятий';
  }
}
function render() { renderHeader(); renderRows(); digest(); }
$('group-select').onchange = () => chooseGroup($('group-select').value);
$('delete-group').onclick = () => {
  const group = activeGroup();
  if (!group || !confirm(`Удалить группу «${group.name}» и её расписание из этого браузера?`)) return;
  data.groups = data.groups.filter(item => item.id !== group.id);
  $('group-form').hidden = true;
  chooseGroup('personal');
  $('group-status').textContent = `Группа «${group.name}» удалена.`;
};
$('restore-preset').onclick = () => {
  if (data.groups.some(group => group.id === presetId)) return;
  addGroup(uniqueGroupName(presetName), makePresetSchedules(), presetName, presetId);
  $('group-form').hidden = true;
  $('group-status').textContent = 'Готовое расписание добавлено.';
};
$('create-group').onclick = () => {
  $('group-form').hidden = false;
  $('share-panel').hidden = true;
  $('group-name').value = '';
  $('group-name').focus();
};
$('cancel-group').onclick = () => { $('group-form').hidden = true; $('create-group').focus(); };
$('group-form').onsubmit = event => {
  event.preventDefault();
  const name = cleanGroupName($('group-name').value);
  if (!name) { $('group-status').textContent = 'Введите название группы.'; return; }
  if (groupByName(name)) { $('group-status').textContent = 'Группа с таким названием уже есть.'; return; }
  addGroup(name);
  $('group-form').hidden = true;
  $('group-status').textContent = 'Группа создана. Заполните расписание.';
};
$('share-group').onclick = async () => {
  try { await shareGroup(); }
  catch { $('group-status').textContent = 'Не удалось создать ссылку. Попробуйте ещё раз.'; }
};
$('close-share').onclick = () => { $('share-panel').hidden = true; };
$('copy-share').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('share-link').value);
    $('share-status').textContent = 'Ссылка скопирована.';
  } catch {
    $('share-link').focus(); $('share-link').select();
    $('share-status').textContent = 'Скопируйте выделенную ссылку вручную.';
  }
};
$('add-class').onclick = () => {
  const lessons = selectedLessons();
  if (lessons.length < slots.length) { lessons.push(blankLesson()); save(); renderRows(); digest(); }
};
$('previous-week').onclick = () => { selectedMonday = addDays(selectedMonday, -7); render(); recordThemeSequence('previous'); };
$('next-week').onclick = () => { selectedMonday = addDays(selectedMonday, 7); render(); recordThemeSequence('next'); };
$('go-today').onclick = () => { secretThemeProgress = 0; const date = todayDate(); selectedMonday = monday(date); selectedDay = dayIndex(date); render(); };
for (const type of ['above', 'below']) {
  $('week-' + type).onclick = () => {
    secretThemeProgress = 0;
    if (weekType(selectedMonday) !== type) selectedMonday = addDays(selectedMonday, 7);
    render();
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
  if (data.journeyMinutes !== 67) secretThemeProgress = 0;
  save(); digest();
};
let secretThemeUnlocked = false;
let secretThemeProgress = 0;
let savedTheme = 'light';
try {
  secretThemeUnlocked = localStorage.getItem('para-secret-theme-unlocked') === 'true';
  savedTheme = localStorage.getItem('para-theme') || 'light';
} catch {}
const secretThemeSequence = ['next', 'previous', 'next', 'previous'];
function recordThemeSequence(direction) {
  if (secretThemeUnlocked || data.journeyMinutes !== 67) {
    secretThemeProgress = 0;
    return;
  }
  secretThemeProgress = direction === secretThemeSequence[secretThemeProgress] ? secretThemeProgress + 1 : (direction === 'next' ? 1 : 0);
  if (secretThemeProgress !== secretThemeSequence.length) return;
  secretThemeProgress = 0;
  secretThemeUnlocked = true;
  try { localStorage.setItem('para-secret-theme-unlocked', 'true'); } catch {}
  applyTheme('burgundy');
  $('group-status').textContent = 'Секретная тема «Чёрная вишня» открыта. Теперь она доступна в меню тем.';
}
function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('theme-toggle').hidden = secretThemeUnlocked;
  $('theme-picker').hidden = !secretThemeUnlocked;
  $('theme-select').value = document.documentElement.dataset.theme;
  $('theme-toggle').setAttribute('aria-pressed', String(dark));
  $('theme-toggle').setAttribute('aria-label', dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  $('theme-icon').textContent = dark ? '☀' : '☾';
  $('theme-label').textContent = dark ? 'Светлая тема' : 'Тёмная тема';
}
function applyTheme(theme) {
  const allowed = theme === 'light' || theme === 'dark' || (theme === 'burgundy' && secretThemeUnlocked);
  document.documentElement.dataset.theme = allowed ? theme : 'light';
  $('theme-color').setAttribute('content', { light: '#41715e', dark: '#141d18', burgundy: '#0d0509' }[document.documentElement.dataset.theme]);
  try { localStorage.setItem('para-theme', document.documentElement.dataset.theme); } catch {}
  updateThemeButton();
}
$('theme-toggle').onclick = () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
};
$('theme-select').onchange = () => applyTheme($('theme-select').value);
applyTheme(savedTheme);
const weatherCodes = {
  0: 'Ясно', 1: 'Преимущественно ясно', 2: 'Переменная облачность', 3: 'Пасмурно',
  45: 'Туман', 48: 'Изморозь', 51: 'Слабая морось', 53: 'Морось', 55: 'Сильная морось',
  56: 'Ледяная морось', 57: 'Ледяная морось', 61: 'Небольшой дождь', 63: 'Дождь', 65: 'Сильный дождь',
  66: 'Ледяной дождь', 67: 'Ледяной дождь', 71: 'Небольшой снег', 73: 'Снег', 75: 'Сильный снег',
  77: 'Снежная крупа', 80: 'Небольшой ливень', 81: 'Ливень', 82: 'Сильный ливень',
  85: 'Снежный заряд', 86: 'Сильный снежный заряд', 95: 'Гроза', 96: 'Гроза с градом', 97: 'Сильная гроза', 99: 'Гроза с градом'
};
function weatherScene(code, night) {
  if (!Object.hasOwn(weatherCodes, code)) return '';
  const snow = [71,73,75,77,85,86].includes(code);
  const storm = code >= 95;
  const fog = code === 45 || code === 48;
  const level = [51,56,61,66,71,77,80,85].includes(code) ? 1 :
    [53,63,73,81,95,96].includes(code) ? 2 : code >= 51 ? 3 : 0;
  const layers = [];
  if (code <= 2) {
    const rays = Array.from({length: 12}, (_, i) =>
      `<path transform="rotate(${i*30} 32 32)" d="M32 5v5"/>`).join('');
    const orb = night
      ? `<path fill="#ffda88" stroke="#eba74b" d="M39 8A24 24 0 1 0 56 41A23 23 0 0 1 39 8"/>
         <path class="star" fill="var(--mist)" d="M51 7l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM65 23l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>`
      : `<g class="rays" stroke="#f6a82a" stroke-width="3.5" stroke-linecap="round">${rays}</g>
         <circle cx="32" cy="32" r="17" fill="url(#sunlight)"/>`;
    layers.push(`<g transform="${code ? 'translate(2 1) scale(.8)' : 'translate(10 3)'}">${orb}</g>`);
  }
  const cloud = 'M15 34a11 11 0 1 1 1-22A16 16 0 0 1 47 14a10 10 0 1 1 1 20Z';
  if (code === 3 || level || fog) {
    layers.push(`<g class="far"><path transform="translate(30 ${level ? 1 : 7}) scale(.8)" fill="var(--mist)" d="${cloud}"/></g>`);
  }
  if (code) {
    const position = code === 1 ? 'translate(30 34) scale(.73)' : code === 2 ? 'translate(15 24)' : level ? 'translate(9 4)' : fog ? 'translate(9 6)' : 'translate(9 18)';
    layers.push(`<g class="drift"><path transform="${position}" fill="url(#vapor)" stroke="#97b1c8" d="${cloud}"/></g>`);
  }
  if (fog) layers.push('<g stroke="var(--mist)" stroke-linecap="round" stroke-width="4"><path class="far" d="M13 47h49M19 61h39"/><path class="drift" d="M28 54h42"/></g>');
  if (level) {
    const seconds = (snow ? [0,3.2,2.1,1.25] : [0,1.25,.78,.45])[level];
    for (let i=0; i<level*5; i++) {
      const x = 20 + i*17 % 45;
      const duration = seconds * (1 + i%3 * .08);
      const style = `animation-duration:${duration}s;animation-delay:-${duration*((i*7)%17+1)/18}s`;
      const ice = snow || ([96,99].includes(code) && i%2);
      layers.push(ice
        ? `<circle class="flake" style="${style}" cx="${x}" cy="36" r="${1.6+i%3*.45}" fill="var(--ice)"/>`
        : `<path class="drop" style="${style}" d="M${x} 34l-2 8" stroke="var(--water)" stroke-linecap="round" stroke-width="2.6"/>`);
    }
    if (storm) layers.push('<path class="bolt" d="M40 27h13L43 43h10L32 65l6-17h-9Z" fill="#ffcb42" stroke="#de9622"/>');
  }
  return `<svg class="sky" viewBox="0 0 84 72" aria-hidden="true"><defs>
    <linearGradient id="sunlight" x2="0" y2="1"><stop stop-color="#ffe76b"/><stop offset="1" stop-color="#ff9724"/></linearGradient>
    <linearGradient id="vapor" x2="0" y2="1"><stop stop-color="${storm ? '#aec3da' : '#f8fcff'}"/><stop offset="1" stop-color="${storm ? '#647d9f' : '#b9d1ea'}"/></linearGradient>
    </defs>${layers.join('')}</svg>`;
}

function renderTemperatureRange(current, daily) {
  const degrees = value => String(Math.round(value)).replace('-', '−') + '°';
  const detail = $('weather-detail');
  detail.textContent = '';
  if (Number.isFinite(current.apparent_temperature)) {
    const value = document.createElement('strong');
    value.textContent = degrees(current.apparent_temperature);
    detail.append('Ощущается как ', value);
  }
  const low = daily?.temperature_2m_min?.[0];
  const high = daily?.temperature_2m_max?.[0];
  const range = $('weather-range');
  range.hidden = !Number.isFinite(low) || !Number.isFinite(high) || low > high;
  if (range.hidden) return;
  const now = current.temperature_2m;
  const fraction = high === low ? 0.5 : Math.max(0, Math.min(1, (now-low)/(high-low)));
  $('weather-low').textContent = degrees(low);
  $('weather-high').textContent = degrees(high);
  $('temperature-marker').style.left = `${fraction*100}%`;
  range.title = `Сегодня от ${degrees(low)} до ${degrees(high)}. Кружок — текущая температура ${degrees(now)}.`;
  range.setAttribute('aria-label', range.title);
}

async function loadWeather() {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=56.85&longitude=53.2&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FSamara&forecast_days=1';
    const response = await fetch(url);
    if (!response.ok) throw new Error('weather');
    const weather = await response.json();
    const current = weather.current;
    if (!Number.isFinite(current?.temperature_2m)) throw new Error('weather');
    const description = weatherCodes[current.weather_code] || 'Погода сейчас';
    $('weather').innerHTML = weatherScene(current.weather_code, current.is_day === 0) + `<span>${Math.round(current.temperature_2m)} °C</span>`;
    $('weather-condition').textContent = description;
    renderTemperatureRange(current, weather.daily);
  } catch {
    $('weather').textContent = 'Нет данных';
    $('weather-range').hidden = true;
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
renderGroups(); render(); save(); updateClock(); loadWeather();
if (typeof location !== 'undefined' && location.hash) importSharedGroup();
setInterval(updateClock, 1000);
setInterval(() => { renderHeader(); digest(); }, 60000);
setInterval(loadWeather, 15 * 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { updateClock(); renderHeader(); digest(); loadWeather(); }
});
