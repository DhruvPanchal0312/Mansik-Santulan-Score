'use strict';
const API_BASE = 'https://mansik-santulan-score-kdyw.onrender.com';
const API_URL = `${API_BASE}/predict`;
const TIMEOUT_MS = 15000;
const NUMBERS = ['Age', 'Avg_Daily_Usage_Hours', 'Daily_Unlocks', 'Study_Hours', 'Physical_Activity_Hours', 'Sleep_Hours_Per_Night'];
const INTEGERS = ['Age', 'Daily_Unlocks'];
const SECTION_FIELDS = [
  ['Age', 'Gender', 'Country', 'Academic_Level'],
  ['Most_Used_Platform', 'Purpose_Of_Use', 'Avg_Daily_Usage_Hours', 'Daily_Unlocks'],
  ['Study_Hours', 'Physical_Activity_Hours', 'Sleep_Hours_Per_Night'],
  ['Stress_Level']
];
const SAMPLE_POOLS = {
  Gender: ['Male', 'Female'],
  Country: ['India', 'USA', 'Canada', 'Australia', 'UK', 'Germany', 'Mexico', 'Turkey', 'France', 'Other'],
  Academic_Level: ['High School', 'Undergraduate', 'Graduate'],
  Most_Used_Platform: ['Facebook', 'LinkedIn', 'Instagram', 'Snapchat', 'Twitter', 'YouTube', 'TikTok', 'LINE', 'KakaoTalk', 'VKontakte', 'WhatsApp', 'WeChat'],
  Purpose_Of_Use: ['Networking', 'Education', 'Entertainment', 'News'],
  Stress_Level: ['Low', 'Medium', 'High', 'Very High']
};
const seenSampleKeys = new Set();
let lastSample = null;

function pickDifferent(list, prevVal) {
  const candidates = list.length > 1 && prevVal !== undefined
    ? list.filter((item) => item !== prevVal)
    : list;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function randStep(min, max, step = 0.5, prevVal) {
  const count = Math.round((max - min) / step);
  for (let i = 0; i < 6; i += 1) {
    const val = Number((min + Math.floor(Math.random() * (count + 1)) * step).toFixed(1));
    if (val !== prevVal) return val;
  }
  return Number((min + Math.floor(Math.random() * (count + 1)) * step).toFixed(1));
}

function generateUniqueSample() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const academic = pickDifferent(SAMPLE_POOLS.Academic_Level, lastSample?.Academic_Level);
    const ageRange = academic === 'High School' ? [15, 18] : academic === 'Undergraduate' ? [18, 23] : [22, 28];
    const sample = {
      Age: randStep(ageRange[0], ageRange[1], 1, lastSample?.Age),
      Gender: pickDifferent(SAMPLE_POOLS.Gender, lastSample?.Gender),
      Country: pickDifferent(SAMPLE_POOLS.Country, lastSample?.Country),
      Academic_Level: academic,
      Most_Used_Platform: pickDifferent(SAMPLE_POOLS.Most_Used_Platform, lastSample?.Most_Used_Platform),
      Purpose_Of_Use: pickDifferent(SAMPLE_POOLS.Purpose_Of_Use, lastSample?.Purpose_Of_Use),
      Avg_Daily_Usage_Hours: randStep(1.0, 9.0, 0.5, lastSample?.Avg_Daily_Usage_Hours),
      Daily_Unlocks: randStep(40, 260, 1, lastSample?.Daily_Unlocks),
      Study_Hours: randStep(0.5, 8.5, 0.5, lastSample?.Study_Hours),
      Physical_Activity_Hours: randStep(0.0, 4.0, 0.5, lastSample?.Physical_Activity_Hours),
      Sleep_Hours_Per_Night: randStep(4.0, 9.5, 0.5, lastSample?.Sleep_Hours_Per_Night),
      Stress_Level: pickDifferent(SAMPLE_POOLS.Stress_Level, lastSample?.Stress_Level)
    };
    const key = JSON.stringify(sample);
    if (!seenSampleKeys.has(key)) {
      seenSampleKeys.add(key);
      lastSample = sample;
      return sample;
    }
  }
  return lastSample;
}

const $ = (id) => document.getElementById(id);
const form = $('form'), result = $('result'), status = $('status'), go = $('go');
const names = [...new Set([...form.elements].map((el) => el.name).filter(Boolean))];
const value = (name) => String(new FormData(form).get(name) ?? '').trim();
const control = (name) => form.querySelector(`[name="${name}"]`);
const wrapper = (name) => control(name).closest('.field');
let busy = false;

/* Custom dropdown built over the native select, which stays the source of truth */
function enhanceSelect(select) {
  if (!select) return;
  const uid = select.id || select.name || 'sel';
  const triggerId = `${uid}-trigger`;
  const menuId = `${uid}-menu`;
  const label = select.labels[0];
  const options = [...select.options].slice(1);
  const box = document.createElement('div');
  box.className = 'drop';
  box.innerHTML = `<button type="button" class="trigger" id="${triggerId}" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menuId}"></button>
    <ul class="menu" id="${menuId}" role="listbox" hidden>${options.map((o, i) => `<li role="option" id="${uid}-opt${i}">${o.value}</li>`).join('')}</ul>`;
  select.after(box);
  select.hidden = true;
  if (label) label.htmlFor = triggerId;
  const [trigger, menu] = box.children;
  const items = [...menu.children];
  let active = 0;

  const render = () => {
    trigger.textContent = select.value || 'Choose';
    items.forEach((li) => li.setAttribute('aria-selected', li.textContent === select.value));
  };
  const toggle = (open) => {
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', open);
    if (open) highlight(Math.max(0, select.selectedIndex - 1));
    else trigger.removeAttribute('aria-activedescendant');
  };
  const highlight = (i) => {
    active = (i + items.length) % items.length;
    items.forEach((li, n) => li.classList.toggle('active', n === active));
    trigger.setAttribute('aria-activedescendant', `${uid}-opt${active}`);
    items[active]?.scrollIntoView({ block: 'nearest' });
  };
  const choose = (i) => {
    select.value = options[i].value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    render();
    toggle(false);
  };

  trigger.addEventListener('click', () => toggle(menu.hidden));
  trigger.addEventListener('blur', () => toggle(false));
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => { const i = items.indexOf(e.target); if (i > -1) choose(i); });
  trigger.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); menu.hidden ? toggle(true) : highlight(active + step); }
    else if (!menu.hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') toggle(false);
    else if (e.key.length === 1 && e.key !== ' ') {
      const i = options.findIndex((o) => o.value.toLowerCase().startsWith(e.key.toLowerCase()));
      if (i > -1) { toggle(true); highlight(i); }
    }
  });
  select.addEventListener('change', render);
  form.addEventListener('reset', () => setTimeout(render));
  render();
}

function setError(name, message = '') {
  const field = wrapper(name);
  field.querySelector('.msg')?.remove();
  field.classList.toggle('invalid', Boolean(message));
  if (message) field.insertAdjacentHTML('beforeend', `<span class="msg">${message}</span>`);
  field.querySelectorAll('input, .trigger').forEach((el) => el.setAttribute('aria-invalid', Boolean(message)));
}

function validate(name) {
  const el = control(name);
  const raw = value(name);
  if (el.validity.badInput) return 'Enter a number.';
  if (!raw) return el.type === 'radio' || el.tagName === 'SELECT' ? 'Choose one option.' : 'This field is required.';
  if (!NUMBERS.includes(name)) return '';
  const n = Number(raw);
  if (el.min !== '' && n < Number(el.min)) return `Must be at least ${el.min}.`;
  if (el.max !== '' && n > Number(el.max)) return `Must be no more than ${el.max}.`;
  if (INTEGERS.includes(name) && !Number.isInteger(n)) return 'Use a whole number.';
  return '';
}

function updateLens() {
  const done = names.filter((n) => !validate(n)).length;
  const pct = Math.round((done / names.length) * 100);
  $('count').textContent = done;
  $('lens').style.setProperty('--p', done);
  $('lens').classList.toggle('is-ready', done === names.length);
  $('lens').setAttribute('aria-label', `${done} of 12 answered`);

  const pctEl = $('asidePct');
  const stateEl = $('asideStateText');
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (stateEl) {
    stateEl.textContent = done === names.length
      ? 'All 12 inputs ready — click Generate Prediction below.'
      : done === 0
        ? 'Share your screen habits, routine and stress level to generate your score.'
        : `${names.length - done} more ${names.length - done === 1 ? 'input' : 'inputs'} left to complete your profile.`;
  }

  const rail = $('railBar');
  if (rail) rail.style.width = `${(done / names.length) * 100}%`;

  SECTION_FIELDS.forEach((fields, idx) => {
    const secDone = fields.filter((f) => !validate(f)).length;
    const pill = document.querySelector(`[data-sec-pill="${idx}"]`);
    if (pill) {
      const complete = secDone === fields.length;
      pill.textContent = complete ? `${secDone} / ${fields.length} ✓` : `${secDone} / ${fields.length}`;
      pill.classList.toggle('is-done', complete);
    }
    const barFill = document.querySelector(`.mini-bar[data-bar="${idx}"] i`);
    if (barFill) {
      barFill.style.width = `${(secDone / fields.length) * 100}%`;
    }
  });
}

const buildPayload = () =>
  Object.fromEntries(names.map((n) => [n, NUMBERS.includes(n) ? Number(value(n)) : value(n)]));

class ApiError extends Error { }

async function requestPrediction(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (res.status === 422) {
      const { detail } = await res.json().catch(() => ({}));
      (Array.isArray(detail) ? detail : []).forEach((d) => {
        const name = d.loc?.at(-1);
        if (names.includes(name)) setError(name, 'The server did not accept this value.');
      });
      throw new ApiError('The server rejected some answers (422). Check the highlighted fields.');
    }
    if (res.status >= 500) throw new ApiError(`The model could not process this request (${res.status}). Check the FastAPI terminal.`);
    if (!res.ok) throw new ApiError(`The request failed (${res.status}).`);
    const data = await res.json().catch(() => null);
    const score = data?.predicted_mental_health_socre; // backend's spelling
    if (typeof score !== 'number' || !Number.isFinite(score)) throw new ApiError('The server sent a response without a valid score.');
    return score;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') throw new ApiError('The server took too long to respond. Try again.');
    throw new ApiError('Cannot reach the backend. Check that FastAPI is running on 127.0.0.1:8000 and allows CORS.');
  } finally {
    clearTimeout(timer);
  }
}

function animateScore(target) {
  const el = $('score');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    el.textContent = Number(target.toFixed(2));
    return;
  }
  const start = performance.now();
  const duration = 680;
  function step(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = (target * eased).toFixed(2);
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = Number(target.toFixed(2));
  }
  requestAnimationFrame(step);
}

function buildPersonalizedSolutions(payload) {
  const tips = [];
  const age = payload.Age;
  const isTeen = age <= 17;
  const isYoungAdult = age >= 18 && age <= 24;
  const stage = isTeen ? `teen (${age} yrs)` : isYoungAdult ? `${payload.Academic_Level.toLowerCase()} (${age} yrs)` : `adult (${age} yrs)`;

  // 1. Screen & Platform habit
  if (payload.Avg_Daily_Usage_Hours >= 6) {
    tips.push({
      tag: 'SCREEN REDUCTION',
      tone: 'orange',
      title: `Trim ${payload.Most_Used_Platform} time by ~1 hr/day`,
      summary: `${payload.Avg_Daily_Usage_Hours} hrs/day of ${payload.Purpose_Of_Use.toLowerCase()} use can add mental fatigue for a ${stage}.`,
      steps: [
        `Set a daily app limit at ${Math.max(1, payload.Avg_Daily_Usage_Hours - 1).toFixed(1)} hrs on ${payload.Most_Used_Platform}.`,
        'Keep the first 30 mins after waking completely screen-free.'
      ]
    });
  } else {
    tips.push({
      tag: 'SCREEN HYGIENE',
      tone: 'sky',
      title: `Protect your ${payload.Avg_Daily_Usage_Hours}h screen boundary`,
      summary: `Your ${payload.Most_Used_Platform} time is moderate for a ${stage}; keeping evening cutoffs prevents creep.`,
      steps: [
        'Enable a 45-min phone-free wind-down before sleep.',
        'Turn off autoplay so sessions end naturally.'
      ]
    });
  }

  // 2. Unlocks & Focus
  if (payload.Daily_Unlocks >= 50) {
    tips.push({
      tag: 'FOCUS & UNLOCKS',
      tone: 'sky',
      title: `Lower your ${payload.Daily_Unlocks} daily phone pickups`,
      summary: `Frequent pickups interrupt deep focus across your ${payload.Study_Hours} study hours.`,
      steps: [
        `Mute non-urgent ${payload.Most_Used_Platform} push notifications.`,
        'Keep your phone out of reach during 50-min study blocks.'
      ]
    });
  } else {
    tips.push({
      tag: 'STUDY FOCUS',
      tone: 'sky',
      title: `Pair ${payload.Study_Hours}h study with clean breaks`,
      summary: `Keeping ${payload.Daily_Unlocks} unlocks/day low helps protect concentration.`,
      steps: [
        'Take a 10-min off-screen break every 50 mins of study.',
        'Avoid checking feeds between study tasks.'
      ]
    });
  }

  // 3. Sleep & Recovery
  const sleepTarget = isTeen ? 8 : 7.5;
  if (payload.Sleep_Hours_Per_Night < sleepTarget) {
    tips.push({
      tag: 'SLEEP RECOVERY',
      tone: 'emerald',
      title: `Build sleep from ${payload.Sleep_Hours_Per_Night}h toward ${sleepTarget}–${sleepTarget + 1}h`,
      summary: `At age ${age}, short rest amplifies daily stress and lowers recovery.`,
      steps: [
        'Shift bedtime 20 mins earlier every 3 nights.',
        'Charge your phone outside arm’s reach overnight.'
      ]
    });
  } else {
    tips.push({
      tag: 'SLEEP CONSISTENCY',
      tone: 'emerald',
      title: `Maintain your ${payload.Sleep_Hours_Per_Night}h sleep rhythm`,
      summary: `Solid rest supports mood stability for a ${stage}.`,
      steps: [
        'Keep wake time within a 30-min window even on weekends.',
        'Get 10–15 mins of morning daylight after waking.'
      ]
    });
  }

  // 4. Movement & Stress
  if (payload.Stress_Level === 'High' || payload.Stress_Level === 'Very High' || payload.Physical_Activity_Hours < 1.5) {
    tips.push({
      tag: payload.Stress_Level === 'High' || payload.Stress_Level === 'Very High' ? 'STRESS RELIEF' : 'MOVEMENT RESET',
      tone: payload.Stress_Level === 'High' || payload.Stress_Level === 'Very High' ? 'orange' : 'emerald',
      title: payload.Physical_Activity_Hours < 1
        ? `Boost physical movement above ${payload.Physical_Activity_Hours}h/day`
        : `Ease ${payload.Stress_Level.toLowerCase()} daily strain`,
      summary: `Balancing ${payload.Study_Hours}h study and ${payload.Stress_Level.toLowerCase()} stress works best with physical release.`,
      steps: [
        'Add a brisk 25–30 min walk or stretch after study hours.',
        'Use 5 mins of slow breathing or talk with a friend when overloaded.'
      ]
    });
  } else {
    tips.push({
      tag: 'ROUTINE ANCHOR',
      tone: 'emerald',
      title: 'Keep daily stress & activity balanced',
      summary: `Your ${payload.Physical_Activity_Hours}h activity and ${payload.Stress_Level.toLowerCase()} stress level form a steady baseline.`,
      steps: [
        'Keep a short evening check-in to spot stress spikes early.',
        'Protect offline social or hobby time away from screens.'
      ]
    });
  }

  return tips.slice(0, 4);
}

function showResult(score, payload) {
  form.hidden = true;
  result.hidden = false;
  animateScore(score);

  const arc = $('dialArc');
  if (arc) {
    const circumference = 477.52;
    arc.style.strokeDashoffset = String(circumference);
    const ratio = Math.max(0.18, Math.min(0.86, Math.abs(score) / (Math.abs(score) + 5)));
    requestAnimationFrame(() => {
      arc.style.strokeDashoffset = String(circumference * (1 - ratio));
    });
  }

  const chips = $('resultChips');
  if (chips) {
    const labels = [
      `${payload.Age} yrs`,
      payload.Most_Used_Platform,
      `${payload.Avg_Daily_Usage_Hours}h screen`,
      `${payload.Sleep_Hours_Per_Night}h sleep`,
      `${payload.Study_Hours}h study`,
      `${payload.Stress_Level} stress`
    ];
    chips.innerHTML = '';
    labels.forEach((txt, idx) => {
      const span = document.createElement('span');
      span.className = 'result-chip';
      span.style.setProperty('--cd', `${0.08 + idx * 0.055}s`);
      span.textContent = txt;
      chips.appendChild(span);
    });
  }

  const solGrid = $('solutionsGrid');
  const solTag = $('solutionsTag');
  if (solGrid) {
    const items = buildPersonalizedSolutions(payload);
    if (solTag) solTag.textContent = `Age ${payload.Age} · ${payload.Stress_Level} stress`;
    solGrid.innerHTML = '';
    items.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = 'sol-card';
      card.dataset.tone = item.tone;
      card.style.setProperty('--sd', `${0.12 + idx * 0.08}s`);

      const tag = document.createElement('span');
      tag.className = 'sol-tag';
      tag.textContent = item.tag;

      const h4 = document.createElement('h4');
      h4.textContent = item.title;

      const summary = document.createElement('p');
      summary.className = 'sol-why';
      summary.textContent = item.summary;

      const ul = document.createElement('ul');
      ul.className = 'sol-steps';
      item.steps.forEach((stepText, sIdx) => {
        const li = document.createElement('li');
        li.style.setProperty('--ld', `${0.24 + idx * 0.09 + sIdx * 0.07}s`);
        li.textContent = stepText;
        ul.appendChild(li);
      });

      card.append(tag, h4, summary, ul);
      solGrid.appendChild(card);
    });
  }

  $('summary').textContent = `Based on your 12 answers, including ${payload.Avg_Daily_Usage_Hours} hours of daily use (mostly ${payload.Most_Used_Platform}), ${payload.Sleep_Hours_Per_Night} hours of sleep and a ${payload.Stress_Level.toLowerCase()} stress level.`;
  result.focus({ preventScroll: true });
  result.scrollIntoView({ block: 'start' });
}

function setBusy(state) {
  busy = go.disabled = state;
  go.textContent = state ? 'Reading your answers…' : 'Generate Prediction';
  form.setAttribute('aria-busy', state);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  status.textContent = '';
  const invalid = names.filter((n) => { const msg = validate(n); setError(n, msg); return msg; });
  if (invalid.length) {
    status.textContent = `${invalid.length} ${invalid.length === 1 ? 'answer needs' : 'answers need'} attention.`;
    wrapper(invalid[0]).querySelector('.trigger, input').focus();
    return;
  }
  const payload = buildPayload();
  setBusy(true);
  try {
    showResult(await requestPrediction(payload), payload);
  } catch (err) {
    status.textContent = err.message;
  } finally {
    setBusy(false);
  }
});

const onEdit = (e) => {
  if (!e.target.name) return;
  if (wrapper(e.target.name).classList.contains('invalid')) setError(e.target.name, validate(e.target.name));
  updateLens();
};
form.addEventListener('input', onEdit);
form.addEventListener('change', onEdit);

const goHome = () => {
  result.hidden = true;
  form.hidden = false;
  status.textContent = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
const backToForm = () => {
  result.hidden = true;
  form.hidden = false;
  status.textContent = '';
  control('Age').focus();
};
$('again').addEventListener('click', backToForm);
$('homeBtn')?.addEventListener('click', goHome);
$('brandHome')?.addEventListener('click', (e) => {
  e.preventDefault();
  goHome();
});
$('resultHomeBtn')?.addEventListener('click', goHome);
$('clear').addEventListener('click', () => {
  form.reset();
  names.forEach((n) => setError(n));
  backToForm();
  setTimeout(updateLens);
});

enhanceSelect($('country'));
enhanceSelect($('platform'));
updateLens();

/* Reveal sections smoothly on scroll */
const blocks = [...document.querySelectorAll('.block')];
blocks.forEach((block) => {
  block.querySelectorAll('.field').forEach((f, idx) => {
    f.style.setProperty('--fd', `${0.05 + idx * 0.06}s`);
  });
  const moveCardSpot = (clientX, clientY) => {
    const r = block.getBoundingClientRect();
    block.style.setProperty('--mx', `${clientX - r.left}px`);
    block.style.setProperty('--my', `${clientY - r.top}px`);
  };
  block.addEventListener('pointermove', (e) => moveCardSpot(e.clientX, e.clientY), { passive: true });
  block.addEventListener('touchstart', (e) => {
    if (e.touches[0]) moveCardSpot(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  block.addEventListener('touchmove', (e) => {
    if (e.touches[0]) moveCardSpot(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
});

/* Live 24h micro-meter under daily hour inputs */
['Avg_Daily_Usage_Hours', 'Study_Hours', 'Physical_Activity_Hours', 'Sleep_Hours_Per_Night'].forEach((name) => {
  const input = control(name);
  if (!input) return;
  const meter = document.createElement('div');
  meter.className = 'hour-meter';
  meter.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('div');
  fill.className = 'hour-meter-fill';
  meter.appendChild(fill);
  input.after(meter);
  const syncMeter = () => {
    const n = Number(input.value);
    const pct = Number.isFinite(n) && n > 0 ? Math.min(100, (n / 24) * 100) : 0;
    fill.style.width = `${pct}%`;
  };
  input.addEventListener('input', syncMeter);
  form.addEventListener('reset', () => setTimeout(syncMeter));
});

/* Light / Dark Theme Toggle (persisted) */
const themeBtn = $('themeToggle');
const themeLabel = $('themeLabel');
function applyTheme(mode) {
  const isDark = mode === 'dark';
  document.documentElement.dataset.theme = mode;
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', String(isDark));
    themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  if (themeLabel) themeLabel.textContent = isDark ? 'Light' : 'Dark';
  try { localStorage.setItem('mindscope_theme', mode); } catch (_) { }
}
const savedTheme = (() => { try { return localStorage.getItem('mindscope_theme'); } catch (_) { return null; } })();
applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });
}

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  blocks.forEach((b) => io.observe(b));
} else {
  blocks.forEach((b) => b.classList.add('is-visible'));
}

/* One-click unique sample fill with staggered cascade animation */
const fillBtn = $('fillSample');
if (fillBtn) {
  let fillTimers = [];
  fillBtn.addEventListener('click', () => {
    fillTimers.forEach((id) => clearTimeout(id));
    fillTimers = [];
    const sample = generateUniqueSample();
    const entries = Object.entries(sample);

    const applyField = (k, v) => {
      const el = control(k);
      if (!el) return;
      if (el.type === 'radio') {
        const radio = form.querySelector(`input[name="${k}"][value="${v}"]`);
        if (radio) radio.checked = true;
      } else {
        el.value = v;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (['Avg_Daily_Usage_Hours', 'Study_Hours', 'Physical_Activity_Hours', 'Sleep_Hours_Per_Night'].includes(k)) {
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      setError(k);
      const wrap = wrapper(k);
      if (wrap) {
        wrap.classList.remove('is-filled-flash');
        void wrap.offsetWidth;
        wrap.classList.add('is-filled-flash');
      }
      updateLens();
    };

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      entries.forEach(([k, v]) => applyField(k, v));
    } else {
      entries.forEach(([k, v], idx) => {
        const tid = setTimeout(() => applyField(k, v), idx * 35);
        fillTimers.push(tid);
      });
    }
    status.textContent = '';
  });
}

/* Magnetic hover pull on primary & nav buttons (desktop) */
(() => {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touchOnly = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (reduced || touchOnly) return;

  document.querySelectorAll('#go, #again, #homeBtn, #fillSample, #themeToggle').forEach((btn) => {
    btn.classList.add('is-magnetic');
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = ((e.clientX - r.left) / r.width - 0.5) * 8;
      const dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }, { passive: true });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
})();

/* Scroll-to-Top Floating Button */
(() => {
  const fab = $('backToTop');
  if (!fab) return;
  const syncFab = () => {
    fab.classList.toggle('is-shown', window.scrollY > 340);
  };
  window.addEventListener('scroll', syncFab, { passive: true });
  syncFab();
  fab.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

/* Cursor-reactive outer tick ring on result dial (desktop + mobile touch) */
(() => {
  const ticks = document.querySelector('.dial .ticks');
  const dial = document.querySelector('.dial');
  if (!ticks || !dial) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  let currentAngle = 0;
  let targetAngle = 0;
  let curX = 0;
  let curY = 0;
  let tgtX = 0;
  let tgtY = 0;
  let hasMoved = false;

  const updateDialPointer = (clientX, clientY) => {
    if (result.hidden) return;
    const rect = dial.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;

    const nextAngle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    if (!hasMoved) {
      currentAngle = nextAngle;
      targetAngle = nextAngle;
      hasMoved = true;
    } else {
      const delta = ((nextAngle - targetAngle + 540) % 360) - 180;
      targetAngle += delta;
    }

    const dist = Math.hypot(dx, dy) || 1;
    const strength = Math.min(1, dist / 320) * 7;
    tgtX = (dx / dist) * strength;
    tgtY = (dy / dist) * strength;
  };

  window.addEventListener('pointermove', (e) => updateDialPointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchstart', (e) => {
    if (e.touches[0]) updateDialPointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.touches[0]) updateDialPointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  result.addEventListener('pointerleave', () => {
    tgtX = 0;
    tgtY = 0;
  });

  function tick() {
    if (!result.hidden) {
      if (!hasMoved) {
        targetAngle += 0.14;
      }
      currentAngle += (targetAngle - currentAngle) * 0.12;
      curX += (tgtX - curX) * 0.12;
      curY += (tgtY - curY) * 0.12;
      ticks.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) rotate(${currentAngle.toFixed(2)}deg)`;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

/* Full-bleed Seamless Horizon Wave Canvas blended into UI background (desktop + phone touch) */
(() => {
  const canvas = $('heroCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchOnly = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  let width = 0;
  let height = 0;
  let dpr = 1;

  const pointer = { x: 0.5, y: 0.48, tx: 0.5, ty: 0.48, active: false, energy: 0 };
  const clickWaves = [];
  const ringPulses = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const setPointerFromXY = (x, y) => {
    pointer.tx = Math.max(0, Math.min(1, x / (width || 1)));
    pointer.ty = Math.max(0, Math.min(1, y / (height || 1)));
    pointer.active = true;
  };

  window.addEventListener('pointermove', (e) => setPointerFromXY(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (!t) return;
    setPointerFromXY(t.clientX, t.clientY);
    if (!e.target.closest('button, a, input, select, label, .menu')) {
      clickWaves.push({ x: t.clientX / (width || 1), age: 0, amp: 30 });
      ringPulses.push({ x: t.clientX, y: t.clientY, r: 8, alpha: 0.78 });
    }
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.touches[0]) setPointerFromXY(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    if (e.target.closest('button, a, input, select, label, .menu')) return;
    const nx = e.clientX / (width || 1);
    clickWaves.push({ x: nx, age: 0, amp: 28 });
    ringPulses.push({ x: e.clientX, y: e.clientY, r: 8, alpha: 0.72 });
  });

  function curveY(t, nowSec) {
    const scrollShift = Math.min(height * 0.25, window.scrollY * 0.12);
    const baseY = height * 0.64 - scrollShift;
    const arch = Math.min(height * 0.22, 165) * Math.sin(Math.PI * t);
    const idleWave = reduced ? 0 : Math.sin(t * 6 + nowSec * 1.1) * 5 + Math.cos(t * 3.5 - nowSec * 0.8) * 3.5;

    const dist = t - pointer.x;
    const influence = Math.exp(-(dist * dist) / 0.022);
    const mousePull = (pointer.y - 0.5) * 64 * influence * pointer.energy;

    let waveOffset = 0;
    for (let i = 0; i < clickWaves.length; i += 1) {
      const w = clickWaves[i];
      const travel = w.age * 0.65;
      const d = Math.abs(t - w.x);
      const envelope = Math.exp(-Math.pow((d - travel) / 0.095, 2)) * Math.max(0, 1 - w.age * 0.65);
      waveOffset += Math.sin((d - travel) * 36) * w.amp * envelope;
    }

    return baseY - arch + idleWave + mousePull + waveOffset;
  }

  function render(ts) {
    const nowSec = ts * 0.001;
    ctx.clearRect(0, 0, width, height);

    if (isTouchOnly && !pointer.active && !reduced) {
      pointer.tx = 0.5 + Math.sin(nowSec * 0.55) * 0.34;
      pointer.ty = 0.45 + Math.cos(nowSec * 0.4) * 0.12;
    }

    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;
    const targetEnergy = pointer.active ? 1 : (isTouchOnly ? 0.55 : 0.25);
    pointer.energy += (targetEnergy - pointer.energy) * 0.06;

    for (let i = clickWaves.length - 1; i >= 0; i -= 1) {
      clickWaves[i].age += 0.017;
      if (clickWaves[i].age > 1.7) clickWaves.splice(i, 1);
    }
    for (let i = ringPulses.length - 1; i >= 0; i -= 1) {
      const rp = ringPulses[i];
      rp.r += 4.6;
      rp.alpha *= 0.935;
      if (rp.alpha < 0.03) ringPulses.splice(i, 1);
    }

    const isDark = document.documentElement.dataset.theme === 'dark';
    const steps = 110;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      pts.push({ x: t * width, y: curveY(t, nowSec) });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, height);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(width, height);
    ctx.closePath();
    const fillGrad = ctx.createLinearGradient(0, height * 0.35, 0, height);
    if (isDark) {
      fillGrad.addColorStop(0, 'rgba(232, 96, 46, 0.14)');
      fillGrad.addColorStop(0.45, 'rgba(217, 70, 239, 0.07)');
      fillGrad.addColorStop(1, 'rgba(11, 13, 14, 0)');
    } else {
      fillGrad.addColorStop(0, 'rgba(232, 96, 46, 0.09)');
      fillGrad.addColorStop(0.45, 'rgba(255, 148, 102, 0.04)');
      fillGrad.addColorStop(1, 'rgba(245, 245, 245, 0)');
    }
    ctx.fillStyle = fillGrad;
    ctx.fill();
    ctx.restore();

    const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
    if (isDark) {
      lineGrad.addColorStop(0, 'rgba(232, 96, 46, 0)');
      lineGrad.addColorStop(0.15, 'rgba(232, 96, 46, 0.45)');
      lineGrad.addColorStop(Math.max(0.15, Math.min(0.85, pointer.x)), '#ff6b9d');
      lineGrad.addColorStop(0.85, 'rgba(168, 85, 247, 0.45)');
      lineGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    } else {
      lineGrad.addColorStop(0, 'rgba(232, 96, 46, 0)');
      lineGrad.addColorStop(0.15, 'rgba(232, 96, 46, 0.32)');
      lineGrad.addColorStop(Math.max(0.15, Math.min(0.85, pointer.x)), '#e8602e');
      lineGrad.addColorStop(0.85, 'rgba(244, 63, 94, 0.32)');
      lineGrad.addColorStop(1, 'rgba(232, 96, 46, 0)');
    }

    ctx.save();
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = isDark ? 22 : 16;
    ctx.globalAlpha = isDark ? 0.32 : 0.18;
    ctx.filter = 'blur(12px)';
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = isDark ? 2.2 : 1.8;
    ctx.globalAlpha = isDark ? 0.88 : 0.65;
    ctx.shadowColor = isDark ? '#ff5a9e' : '#e8602e';
    ctx.shadowBlur = isDark ? 16 : 8;
    ctx.stroke();
    ctx.restore();

    const spotX = pointer.x * width;
    const spotY = curveY(pointer.x, nowSec);
    const spotGrad = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, 130);
    spotGrad.addColorStop(0, isDark ? 'rgba(255, 138, 180, 0.28)' : 'rgba(232, 96, 46, 0.16)');
    spotGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.arc(spotX, spotY, 130, 0, Math.PI * 2);
    ctx.fill();

    ringPulses.forEach((rp) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? `rgba(255, 120, 175, ${rp.alpha})` : `rgba(232, 96, 46, ${rp.alpha})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    });

    if (!reduced) {
      requestAnimationFrame(render);
    }
  }

  requestAnimationFrame(render);
})();

/* Cursor-tracked + Touch-reactive gradient glow on every heading text */
(() => {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const isTouchOnly = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const headingGroups = [
    { host: document.querySelector('h1'), targets: [...document.querySelectorAll('h1 .w-reveal, h1 .roller-track span')] },
    ...[...document.querySelectorAll('.head h2, #rtitle, .solutions-title')].map((el) => ({ host: el, targets: [el] }))
  ].filter((g) => g.host && g.targets.length);

  let touchHoldUntil = 0;

  headingGroups.forEach(({ host, targets }) => {
    targets.forEach((t) => t.classList.add('glow-text'));
    host.style.cursor = 'default';

    const updateSpotlight = (clientX, clientY, cls = 'is-lit') => {
      targets.forEach((t) => {
        const r = t.getBoundingClientRect();
        t.style.setProperty('--hx', `${clientX - r.left}px`);
        t.style.setProperty('--hy', `${clientY - r.top}px`);
        t.classList.add(cls);
      });
    };

    host.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') updateSpotlight(e.clientX, e.clientY, 'is-lit');
    });
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') updateSpotlight(e.clientX, e.clientY, 'is-lit');
    }, { passive: true });
    host.addEventListener('pointerleave', () => {
      targets.forEach((t) => t.classList.remove('is-lit'));
    });

    host.addEventListener('touchstart', (e) => {
      touchHoldUntil = performance.now() + 2000;
      if (e.touches[0]) updateSpotlight(e.touches[0].clientX, e.touches[0].clientY, 'is-touch-lit');
    }, { passive: true });
    host.addEventListener('touchmove', (e) => {
      touchHoldUntil = performance.now() + 2000;
      if (e.touches[0]) updateSpotlight(e.touches[0].clientX, e.touches[0].clientY, 'is-touch-lit');
    }, { passive: true });
  });

  // Gentle automatic sweep across visible headings on touch devices when idle
  if (isTouchOnly) {
    function sweepHeadings(ts) {
      if (performance.now() > touchHoldUntil) {
        const phase = (ts * 0.00055) % 1;
        headingGroups.forEach(({ host, targets }, idx) => {
          const hr = host.getBoundingClientRect();
          if (hr.bottom < 0 || hr.top > window.innerHeight || hr.width === 0) return;
          const p = (phase + idx * 0.18) % 1;
          const sweepX = hr.left + hr.width * (-0.15 + p * 1.3);
          const sweepY = hr.top + hr.height * 0.5;
          targets.forEach((t) => {
            const r = t.getBoundingClientRect();
            t.style.setProperty('--hx', `${sweepX - r.left}px`);
            t.style.setProperty('--hy', `${sweepY - r.top}px`);
            t.classList.add('is-touch-lit');
          });
        });
      }
      requestAnimationFrame(sweepHeadings);
    }
    requestAnimationFrame(sweepHeadings);
  }
})();

/* Restrict text selection, drag, and copy/cut actions (right-click context menu enabled) */
(() => {
  const blockEvent = (e) => {
    e.preventDefault();
    if (e.clipboardData) {
      try { e.clipboardData.setData('text/plain', ''); } catch (_) { }
    }
    return false;
  };

  document.addEventListener('copy', blockEvent);
  document.addEventListener('cut', blockEvent);
  document.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener('selectstart', (e) => {
    if (!e.target.closest('input, textarea')) {
      e.preventDefault();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    const inInput = Boolean(e.target.closest('input, textarea'));
    if (key === 'c' || key === 'x' || key === 'u' || key === 's' || (key === 'a' && !inInput)) {
      e.preventDefault();
    }
  });
})();
