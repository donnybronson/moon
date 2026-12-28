// Moon Unit: the maths.
// One "unit" = the user's height = the average Earth–Moon distance.
// Everything else is scaled by the same factor.

/** Real sizes, in metres. Sources: NASA planetary fact sheets. */
export const REAL = {
  moonDistance: 384_400e3, // mean Earth–Moon distance, centre to centre
  earthDiameter: 12_742e3,
  moonDiameter: 3_474.8e3,
  sunDiameter: 1_391_400e3,
  sunDistance: 149_597_871e3, // 1 astronomical unit
  issAltitude: 408e3, // International Space Station, above the surface
  lightSpeed: 299_792_458, // metres per second
} as const;

export type System = 'metric' | 'imperial';

export interface Scaled {
  /** Metres on the user's scale. */
  earth: number;
  moon: number;
  sun: number;
  sunDistance: number;
  iss: number;
  /** Real-world km that one unit stands for. */
  kmPerUnit: number;
}

export function scaleFor(heightM: number): Scaled {
  const k = heightM / REAL.moonDistance;
  return {
    earth: REAL.earthDiameter * k,
    moon: REAL.moonDiameter * k,
    sun: REAL.sunDiameter * k,
    sunDistance: REAL.sunDistance * k,
    iss: REAL.issAltitude * k,
    kmPerUnit: REAL.moonDistance / 1000,
  };
}

// ---------- input ----------

export const HEIGHT_MIN_M = 0.3;
export const HEIGHT_MAX_M = 3;

export function feetInchesToM(feet: number, inches: number): number {
  return (feet * 12 + inches) * 0.0254;
}

export function mToFeetInches(m: number): { feet: number; inches: number } {
  const total = Math.round(m / 0.0254);
  return { feet: Math.floor(total / 12), inches: total % 12 };
}

/** Returns an error message, or null when the height is usable. */
export function checkHeight(m: number): string | null {
  if (!Number.isFinite(m) || m <= 0) return 'Enter your height as a number.';
  if (m < HEIGHT_MIN_M) return 'That seems very short. Check the number?';
  if (m > HEIGHT_MAX_M) return 'Taller than anyone who has ever lived. Check the number?';
  return null;
}

// ---------- formatting ----------

function round(n: number, sig = 2): string {
  if (n === 0) return '0';
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(n))));
  return n.toLocaleString('en-GB', {
    maximumFractionDigits: Math.min(digits, 2),
    minimumFractionDigits: 0,
  });
}

/** A length in metres, in a unit that suits its size. */
export function formatLength(m: number, system: System): string {
  if (system === 'metric') {
    if (m < 0.01) return `${round(m * 1000)} mm`;
    if (m < 1) return `${round(m * 100)} cm`;
    if (m < 1000) return `${round(m)} m`;
    return `${round(m / 1000)} km`;
  }
  const inches = m / 0.0254;
  if (inches < 36) return `${round(inches)} in`;
  const feet = inches / 12;
  if (feet < 1000) return `${round(feet)} ft`;
  const yards = feet / 3;
  if (yards < 1760) return `${round(yards)} yards`;
  return `${round(yards / 1760)} miles`;
}

export function formatHeight(m: number, system: System): string {
  if (system === 'metric') return `${Math.round(m * 100)} cm`;
  const { feet, inches } = mToFeetInches(m);
  return `${feet} ft ${inches} in`;
}

// ---------- everyday comparisons ----------

interface Thing {
  /** Typical size in metres. */
  size: number;
  /** Phrase that completes "about the size of …" or "about as tall as …". */
  label: string;
}

/** Round things, by diameter. */
const ROUND_THINGS: Thing[] = [
  { size: 0.002, label: 'a grain of sand (a big one)' },
  { size: 0.005, label: 'a peppercorn' },
  { size: 0.008, label: 'a pea' },
  { size: 0.012, label: 'a blueberry' },
  { size: 0.016, label: 'a marble' },
  { size: 0.021, label: 'a grape' },
  { size: 0.03, label: 'a walnut' },
  { size: 0.04, label: 'a ping-pong ball' },
  { size: 0.0427, label: 'a golf ball' },
  { size: 0.067, label: 'a tennis ball' },
  { size: 0.08, label: 'an orange' },
  { size: 0.11, label: 'a grapefruit' },
  { size: 0.22, label: 'a football' },
  { size: 0.4, label: 'a beach ball' },
];

/** Tall things, by height or length. */
const TALL_THINGS: Thing[] = [
  { size: 1, label: 'a kitchen table' },
  { size: 2, label: 'a front door' },
  { size: 3, label: 'a room, floor to ceiling' },
  { size: 4.4, label: 'a double-decker bus' },
  { size: 5.5, label: 'a giraffe' },
  { size: 8, label: 'a two-storey house' },
  { size: 11, label: 'a double-decker bus, end to end' },
  { size: 25, label: 'a blue whale, nose to tail' },
];

function nearest(things: Thing[], m: number): Thing {
  let best = things[0];
  for (const t of things) {
    if (Math.abs(Math.log(t.size / m)) < Math.abs(Math.log(best.size / m))) best = t;
  }
  return best;
}

/** How m compares with t: -1 smaller, 0 about the same, 1 bigger. */
function relation(m: number, t: Thing): -1 | 0 | 1 {
  const r = m / t.size;
  return r < 0.9 ? -1 : r > 1.1 ? 1 : 0;
}

/** "about the size of a marble", "a bit smaller than a tennis ball". */
export function roundThing(m: number): string {
  const t = nearest(ROUND_THINGS, m);
  return ['a bit smaller than ', 'about the size of ', 'a bit bigger than '][relation(m, t) + 1] + t.label;
}

/** "about as tall as a giraffe", "a bit taller than a giraffe". */
export function tallThing(m: number): string {
  const t = nearest(TALL_THINGS, m);
  return ['a bit shorter than ', 'about as tall as ', 'a bit taller than '][relation(m, t) + 1] + t.label;
}

/** Walking time at 5 km/h, as words. */
export function walkTime(m: number): string {
  const minutes = Math.round(m / (5000 / 60));
  if (minutes < 1) return 'less than a minute on foot';
  if (minutes === 1) return 'about a minute on foot';
  if (minutes < 90) return `about ${minutes} minutes on foot`;
  const hours = Math.round(minutes / 6) / 10;
  return `about ${hours} hours on foot`;
}

/** Football pitches (105 m) end to end. */
export function pitches(m: number): string {
  const n = m / 105;
  if (n < 1.5) return 'about one football pitch';
  return `about ${Math.round(n)} football pitches end to end`;
}

/** Seconds light takes to cross one unit (the real Earth–Moon distance). */
export const LIGHT_SECONDS = REAL.moonDistance / REAL.lightSpeed;
