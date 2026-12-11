import { MAP_GRID, ZONE_ALIASES, ZONE_COORDS } from './worldClockData';

export type Coords = readonly [lat: number, lon: number];

export interface City {
  zone: string;
  name: string;
  coords?: Coords;
}

export type Availability = 'online' | 'maybe' | 'asleep';
export type Daylight = 'day' | 'twilight' | 'night';

export const STATUS_DOT: Record<Availability, string> = {
  online: 'bg-brand',
  maybe: 'bg-btop-cpu',
  asleep: 'bg-zinc-600',
};

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
}

export const HOME: City = { zone: 'Asia/Ho_Chi_Minh', name: 'Ho Chi Minh City' };

export const DEFAULT_CITIES: readonly City[] = [
  { zone: 'Europe/Helsinki', name: 'Helsinki' },
  { zone: 'America/Los_Angeles', name: 'San Jose', coords: [37.34, -121.89] },
  { zone: 'Europe/Amsterdam', name: 'Amsterdam' },
  { zone: 'Asia/Tokyo', name: 'Tokyo' },
  { zone: 'Australia/Melbourne', name: 'Melbourne' },
  { zone: 'Europe/Madrid', name: 'Barcelona', coords: [41.39, 2.17] },
];

export const MAX_CITIES = 24;
export const WORK_HOURS = { start: 9, end: 18 } as const;
export const BUSINESS_HOURS = { start: 9, end: 17 } as const;
const SLEEP_HOURS = { start: 23, end: 7 } as const;
const TWILIGHT_ALTITUDE = -12;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(zone: string) {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    });
    formatters.set(zone, formatter);
  }
  return formatter;
}

export function isValidZone(zone: unknown): zone is string {
  if (typeof zone !== 'string' || zone.length === 0 || zone.length > 64) return false;
  try {
    partsFormatter(zone);
    return true;
  } catch {
    return false;
  }
}

export function zonedParts(zone: string, date: Date | number): ZonedParts {
  const values: Record<string, number> = {};
  for (const part of partsFormatter(zone).formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  const year = values.year ?? 1970;
  const month = values.month ?? 1;
  const day = values.day ?? 1;
  return {
    year,
    month,
    day,
    hour: (values.hour ?? 0) % 24,
    minute: values.minute ?? 0,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
  };
}

/** UTC offset of `zone` at `date`, in minutes (UTC+7 → 420). */
export function offsetMinutes(zone: string, date: Date | number): number {
  const time = typeof date === 'number' ? date : date.getTime();
  const p = zonedParts(zone, time);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return Math.round((asUtc - (time - (((time % MINUTE) + MINUTE) % MINUTE))) / MINUTE);
}

function hoursAndMinutes(minutes: number) {
  const abs = Math.abs(minutes);
  return { sign: minutes < 0 ? '−' : '+', h: Math.floor(abs / 60), m: abs % 60 };
}

export function formatUtcOffset(minutes: number) {
  const { sign, h, m } = hoursAndMinutes(minutes);
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}

export function formatDiff(minutes: number) {
  if (minutes === 0) return '±0h';
  const { sign, h, m } = hoursAndMinutes(minutes);
  return `${sign}${h}h${m ? ` ${m}m` : ''}`;
}

const isWeekday = (p: ZonedParts) => p.weekday >= 1 && p.weekday <= 5;

export function isWorkingHour(p: ZonedParts) {
  return isWeekday(p) && p.hour >= WORK_HOURS.start && p.hour < WORK_HOURS.end;
}

export function isBusinessHour(p: ZonedParts) {
  return isWeekday(p) && p.hour >= BUSINESS_HOURS.start && p.hour < BUSINESS_HOURS.end;
}

export function availability(p: ZonedParts): Availability {
  if (p.hour >= SLEEP_HOURS.start || p.hour < SLEEP_HOURS.end) return 'asleep';
  return isWorkingHour(p) ? 'online' : 'maybe';
}

export function canonicalZone(zone: string) {
  return ZONE_ALIASES[zone] ?? zone;
}

export function cityCoords(city: City): Coords | undefined {
  return city.coords ?? ZONE_COORDS[canonicalZone(city.zone)];
}

export function cityNameFromZone(zone: string) {
  return (zone.split('/').pop() ?? zone).replaceAll('_', ' ');
}

const displayFormatters = new Map<string, Intl.DateTimeFormat>();

function displayFormatter(key: string, locale: string, options: Intl.DateTimeFormatOptions) {
  let formatter = displayFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    displayFormatters.set(key, formatter);
  }
  return formatter;
}

/** Localized wall-clock time, with the AM/PM marker split out so it can be styled separately. */
export function formatClock(time: number, zone: string, locale: string, hour12: boolean) {
  const formatter = displayFormatter(`t|${locale}|${zone}|${hour12}`, locale, {
    timeZone: zone,
    hour: hour12 ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: hour12 ? 'h12' : 'h23',
  });
  let clock = '';
  let period = '';
  for (const part of formatter.formatToParts(time)) {
    if (part.type === 'dayPeriod') period += part.value;
    else clock += part.value;
  }
  return { clock: clock.trim(), period: period.trim(), full: formatter.format(time) };
}

export function formatDay(time: number, zone: string, locale: string) {
  return displayFormatter(`d|${locale}|${zone}`, locale, { timeZone: zone, weekday: 'short', month: 'short', day: 'numeric' }).format(time);
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const wrap180 = (value: number) => ((((value + 180) % 360) + 360) % 360) - 180;

/** Approximate subsolar point (±0.5°), from the NOAA/USNO low-precision solar formulas. */
export function subsolarPoint(date: Date | number): Coords {
  const time = typeof date === 'number' ? date : date.getTime();
  const d = time / 86_400_000 - 10_957.5;
  const g = rad(357.529 + 0.98560028 * d);
  const q = 280.459 + 0.98564736 * d;
  const lambda = rad(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const epsilon = rad(23.439 - 0.00000036 * d);
  const declination = deg(Math.asin(Math.sin(epsilon) * Math.sin(lambda)));
  const rightAscension = deg(Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda)));
  const equationOfTime = wrap180(q - rightAscension);
  const utcHours = (((time % 86_400_000) + 86_400_000) % 86_400_000) / HOUR;
  return [declination, wrap180(-15 * (utcHours - 12) - equationOfTime)];
}

export function sunAltitude([lat, lon]: Coords, [sunLat, sunLon]: Coords) {
  const sinAlt =
    Math.sin(rad(lat)) * Math.sin(rad(sunLat)) + Math.cos(rad(lat)) * Math.cos(rad(sunLat)) * Math.cos(rad(lon - sunLon));
  return deg(Math.asin(Math.max(-1, Math.min(1, sinAlt))));
}

export function daylight(altitude: number): Daylight {
  if (altitude > 0) return 'day';
  return altitude > TWILIGHT_ALTITUDE ? 'twilight' : 'night';
}

export function gridCell([lat, lon]: Coords) {
  const clamp = (value: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor(value)));
  return {
    row: clamp((MAP_GRID.latTop - lat) / MAP_GRID.latStep, MAP_GRID.rows),
    col: clamp((wrap180(lon) + 180) / MAP_GRID.lonStep, MAP_GRID.cols),
  };
}

export function cellCenter(row: number, col: number): Coords {
  return [MAP_GRID.latTop - (row + 0.5) * MAP_GRID.latStep, -180 + (col + 0.5) * MAP_GRID.lonStep];
}

export function parseCities(raw: string | null): City[] {
  if (raw === null) return [...DEFAULT_CITIES];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [...DEFAULT_CITIES];
  }
  if (!Array.isArray(data)) return [...DEFAULT_CITIES];
  const seen = new Set<string>([HOME.zone]);
  const cities: City[] = [];
  for (const item of data as unknown[]) {
    if (cities.length >= MAX_CITIES) break;
    if (typeof item !== 'object' || item === null) continue;
    const { zone, name, coords } = item as Record<string, unknown>;
    if (!isValidZone(zone) || seen.has(canonicalZone(zone))) continue;
    const label = typeof name === 'string' && name.trim() ? name.trim().slice(0, 64) : cityNameFromZone(zone);
    const validCoords =
      Array.isArray(coords) &&
      coords.length === 2 &&
      typeof coords[0] === 'number' &&
      typeof coords[1] === 'number' &&
      Math.abs(coords[0]) <= 90 &&
      Math.abs(coords[1]) <= 180;
    seen.add(canonicalZone(zone));
    cities.push(validCoords ? { zone, name: label, coords: [coords[0], coords[1]] } : { zone, name: label });
  }
  return cities;
}
