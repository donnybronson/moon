// Moon Unit: page behaviour. No framework; the page is small.
import {
  scaleFor, checkHeight, feetInchesToM, mToFeetInches,
  formatLength, formatHeight, roundThing, tallThing, walkTime, pitches,
  type System, type Scaled,
} from './scale';

interface Unit {
  name: string;
  heightM: number;
  system: System;
}

const STEPS = ['intro', 'form', 'result', 'real'] as const;
type Step = (typeof STEPS)[number];
const PXMM_KEY = 'moon-unit:px-per-mm';
const SVG_NS = 'http://www.w3.org/2000/svg';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

let current: Unit | null = null;

export function initApp() {
  const form = $<HTMLFormElement>('unit-form');

  // Navigation buttons.
  document.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => show(btn.dataset.go as Step));
  });

  // Metric / imperial toggle.
  form.querySelectorAll<HTMLInputElement>('input[name=system]').forEach((r) => {
    r.addEventListener('change', () => setSystem(r.value as System));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const unit = readForm();
    if (!unit) return;
    current = unit;
    history.replaceState(null, '', toQuery(unit));
    show('result');
    render(unit);
  });

  $('share').addEventListener('click', share);
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => current && !$('result').hidden && render(current), 150);
  });
  setupRealSize();

  // A shared link goes straight to the results.
  const shared = fromQuery(location.search);
  if (shared) {
    current = shared;
    fillForm(shared);
    show('result', false);
    render(shared);
  }
}

// ---------- steps ----------

function show(step: Step, focus = true) {
  for (const s of STEPS) $(s).hidden = s !== step;
  if (step === 'real') openRealSize();
  window.scrollTo({ top: 0 });
  if (focus) {
    const target = $(step).querySelector<HTMLElement>('h1, h2, input');
    if (target) {
      if (!target.matches('input')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }
}

// ---------- form ----------

function setSystem(system: System) {
  const form = $<HTMLFormElement>('unit-form');
  (form.querySelector('.height.metric') as HTMLElement).hidden = system !== 'metric';
  (form.querySelector('.height.imperial') as HTMLElement).hidden = system !== 'imperial';
  const radio = form.querySelector<HTMLInputElement>(`input[name=system][value=${system}]`);
  if (radio) radio.checked = true;
}

function num(id: string): number {
  const v = $<HTMLInputElement>(id).value.trim().replace(',', '.');
  return v === '' ? 0 : Number(v);
}

function readForm(): Unit | null {
  const form = $<HTMLFormElement>('unit-form');
  const error = $('error');
  const name = $<HTMLInputElement>('name').value.trim().replace(/\s+/g, ' ');
  const system = (new FormData(form).get('system') as System) ?? 'metric';
  const heightM = system === 'metric' ? num('cm') / 100 : feetInchesToM(num('ft'), num('in'));

  let message: string | null = null;
  if (!name) message = 'Give your unit a name.';
  else message = checkHeight(heightM);

  error.textContent = message ?? '';
  if (message) {
    (name ? (system === 'metric' ? $('cm') : $('ft')) : $('name')).focus();
    return null;
  }
  return { name, heightM, system };
}

function fillForm(u: Unit) {
  $<HTMLInputElement>('name').value = u.name;
  setSystem(u.system);
  $<HTMLInputElement>('cm').value = String(Math.round(u.heightM * 1000) / 10);
  const { feet, inches } = mToFeetInches(u.heightM);
  $<HTMLInputElement>('ft').value = String(feet);
  $<HTMLInputElement>('in').value = String(inches);
}

// ---------- share links ----------

function toQuery(u: Unit): string {
  const p = new URLSearchParams({ n: u.name, h: String(Math.round(u.heightM * 1000) / 10) });
  if (u.system === 'imperial') p.set('u', 'imp');
  return `?${p}`;
}

function fromQuery(search: string): Unit | null {
  const p = new URLSearchParams(search);
  const name = (p.get('n') ?? '').trim().slice(0, 30);
  const heightM = Number(p.get('h')) / 100;
  if (!name || checkHeight(heightM)) return null;
  return { name, heightM, system: p.get('u') === 'imp' ? 'imperial' : 'metric' };
}

async function share() {
  if (!current) return;
  const url = new URL(toQuery(current), location.href).href;
  const status = $('share-status');
  try {
    await navigator.clipboard.writeText(url);
    status.textContent = 'Link copied. Send it to someone taller.';
  } catch {
    status.textContent = url;
  }
}

// ---------- results ----------

function setText(id: string, text: string) {
  $(id).textContent = text;
}

function render(u: Unit) {
  const s = scaleFor(u.heightM);
  const f = (m: number) => formatLength(m, u.system);

  document.querySelectorAll('[data-name]').forEach((el) => (el.textContent = u.name));
  document.title = `1 ${u.name} = 384,400 km · Moon Unit`;

  setText('earth-size', f(s.earth));
  setText('earth-like', capitalise(roundThing(s.earth)));
  setText('moon-size', f(s.moon));
  setText('moon-like', capitalise(roundThing(s.moon)));
  setText('try-earth', `a ${f(s.earth)} ball`);
  setText('try-moon', `a ${f(s.moon)} ball`);
  setText('try-gap', formatHeight(u.heightM, u.system));
  setText('sun-size', f(s.sun));
  setText('sun-like', tallThing(s.sun));
  setText('sun-distance', f(s.sunDistance));
  setText('sun-walk', walkTime(s.sunDistance));
  setText('sun-pitches', pitches(s.sunDistance));
  setText('iss', f(s.iss));

  drawDiagram(u, s);
}

function capitalise(t: string) {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// ---------- diagram ----------

function el(tag: string, attrs: Record<string, string | number>, parent?: Element) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent?.appendChild(node);
  return node;
}

function drawDiagram(u: Unit, s: Scaled) {
  const svg = $('diagram') as unknown as SVGSVGElement;
  svg.replaceChildren();

  // Narrow screens get a narrower drawing, so the labels stay readable.
  const W = Math.round(Math.min(1000, Math.max(520, svg.clientWidth || 1000)));
  svg.setAttribute('viewBox', `0 0 ${W} 240`);
  const margin = 40;
  const axisY = 130;
  const earthR = s.earth / 2;
  const moonR = s.moon / 2;
  const px = (W - 2 * margin) / (earthR + u.heightM + moonR); // pixels per metre
  const ex = margin + earthR * px;
  const mx = ex + u.heightM * px;

  const defs = el('defs', {}, svg);
  const eg = el('radialGradient', { id: 'g-earth', cx: '35%', cy: '35%', r: '70%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#9fd3ff' }, eg);
  el('stop', { offset: '45%', 'stop-color': '#2f6fd1' }, eg);
  el('stop', { offset: '100%', 'stop-color': '#0b2a66' }, eg);
  const mg = el('radialGradient', { id: 'g-moon', cx: '35%', cy: '35%', r: '70%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#f4f1e8' }, mg);
  el('stop', { offset: '100%', 'stop-color': '#7c7a73' }, mg);

  // The person, lying down from the Earth's centre to the Moon's.
  drawPerson(svg, ex, mx, axisY - 62);
  el('line', { x1: ex, y1: axisY - 62, x2: ex, y2: axisY, class: 'guide' }, svg);
  el('line', { x1: mx, y1: axisY - 62, x2: mx, y2: axisY, class: 'guide' }, svg);

  // Earth and Moon.
  el('circle', { cx: ex, cy: axisY, r: earthR * px, fill: 'url(#g-earth)' }, svg);
  el('circle', { cx: mx, cy: axisY, r: Math.max(moonR * px, 1.5), fill: 'url(#g-moon)' }, svg);

  // Ruler.
  const ry = axisY + 52;
  el('line', { x1: ex, y1: ry, x2: mx, y2: ry, class: 'ruler' }, svg);
  el('line', { x1: ex, y1: ry - 8, x2: ex, y2: ry + 8, class: 'ruler' }, svg);
  el('line', { x1: mx, y1: ry - 8, x2: mx, y2: ry + 8, class: 'ruler' }, svg);
  const label = el('text', { x: (ex + mx) / 2, y: ry + 32, class: 'ruler-label', 'text-anchor': 'middle' }, svg);
  label.textContent = `1 ${u.name} · ${formatHeight(u.heightM, u.system)} · 384,400 km`;

  const eLabel = el('text', { x: ex, y: axisY + earthR * px + 22, class: 'body-label', 'text-anchor': 'middle' }, svg);
  eLabel.textContent = 'Earth';
  const mLabel = el('text', { x: mx, y: axisY + 22, class: 'body-label', 'text-anchor': 'middle' }, svg);
  mLabel.textContent = 'Moon';
}

/** A simple figure lying on its back, feet at x0, top of head at x1. */
function drawPerson(svg: SVGSVGElement, x0: number, x1: number, y: number) {
  const L = x1 - x0;
  const g = el('g', { class: 'person' }, svg);
  const headR = L * 0.06;
  const neck = x1 - headR * 2.1;
  const shoulder = neck - L * 0.02;
  const hip = x0 + L * 0.48;
  const w = L * 0.045; // half the shoulder width
  el('circle', { cx: x1 - headR, cy: y, r: headR }, g);
  el('rect', { x: hip, y: y - w * 0.8, width: shoulder - hip, height: w * 1.6, rx: w * 0.6 }, g); // body
  el('line', { x1: hip, y1: y - w * 0.4, x2: x0, y2: y - w * 0.5 }, g); // legs
  el('line', { x1: hip, y1: y + w * 0.4, x2: x0, y2: y + w * 0.5 }, g);
  el('line', { x1: shoulder, y1: y - w, x2: hip - L * 0.03, y2: y - w * 1.15 }, g); // arms
  el('line', { x1: shoulder, y1: y + w, x2: hip - L * 0.03, y2: y + w * 1.15 }, g);
}

// ---------- real size ----------

function getPxPerMm(): number {
  const saved = Number(localStorage.getItem(PXMM_KEY));
  return saved > 0 ? saved : 96 / 25.4; // CSS reference pixel: right on many desktops, often not on phones
}

function setupRealSize() {
  const range = $<HTMLInputElement>('pxmm');
  const outline = $('card-outline');
  const apply = () => {
    const pxmm = Number(range.value);
    outline.style.width = `${85.6 * pxmm}px`;
    outline.style.height = `${53.98 * pxmm}px`;
  };
  range.value = String(getPxPerMm());
  range.addEventListener('input', apply);
  apply();

  $('calibrated').addEventListener('click', () => {
    localStorage.setItem(PXMM_KEY, range.value);
    showActual();
  });
  $('recalibrate').addEventListener('click', () => {
    $('actual').hidden = true;
    $('calibrate').hidden = false;
  });
}

function openRealSize() {
  const calibrated = localStorage.getItem(PXMM_KEY) !== null;
  $('calibrate').hidden = calibrated;
  $('actual').hidden = !calibrated;
  if (calibrated) showActual();
}

function showActual() {
  if (!current) return;
  const s = scaleFor(current.heightM);
  const pxmm = getPxPerMm();
  const size = (id: string, m: number) => {
    const d = `${m * 1000 * pxmm}px`;
    Object.assign($(id).style, { width: d, height: d });
  };
  size('real-earth', s.earth);
  size('real-moon', s.moon);
  setText('real-gap', formatHeight(current.heightM, current.system));
  $('calibrate').hidden = true;
  $('actual').hidden = false;
}
