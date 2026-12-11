import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  DEFAULT_CITIES,
  HOME,
  MAX_CITIES,
  canonicalZone,
  cityNameFromZone,
  isValidZone,
  parseCities,
  type City,
} from '../data/worldClock';
import { ZONE_COORDS } from '../data/worldClockData';

const CITIES_KEY = 'portfolio-clock-cities';
const HOUR12_KEY = 'portfolio-clock-hour12';

interface ClockPrefs {
  cities: readonly City[];
  hour12: boolean;
}

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function defaultHour12() {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ?? false;
  } catch {
    return false;
  }
}

function readPrefs(): ClockPrefs {
  const hour12 = readStorage(HOUR12_KEY);
  return {
    cities: parseCities(readStorage(CITIES_KEY)),
    hour12: hour12 === null ? defaultHour12() : hour12 === 'true',
  };
}

let prefs = readPrefs();
const listeners = new Set<() => void>();

function setPrefs(next: ClockPrefs) {
  prefs = next;
  writeStorage(CITIES_KEY, JSON.stringify(next.cities));
  writeStorage(HOUR12_KEY, String(next.hour12));
  listeners.forEach((listener) => listener());
}

function syncStorage(event: StorageEvent) {
  if (event.key !== CITIES_KEY && event.key !== HOUR12_KEY && event.key !== null) return;
  prefs = readPrefs();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', syncStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', syncStorage);
  };
}

export function useClockPrefs() {
  const current = useSyncExternalStore(subscribe, () => prefs);
  return {
    ...current,
    setHour12: (hour12: boolean) => setPrefs({ ...prefs, hour12 }),
    addZone: (zone: string) => {
      if (!isValidZone(zone) || prefs.cities.length >= MAX_CITIES) return;
      const listed = [HOME, ...prefs.cities].map((city) => canonicalZone(city.zone));
      if (listed.includes(canonicalZone(zone))) return;
      setPrefs({ ...prefs, cities: [...prefs.cities, { zone, name: cityNameFromZone(zone) }] });
    },
    removeZone: (zone: string) => setPrefs({ ...prefs, cities: prefs.cities.filter((city) => city.zone !== zone) }),
    resetCities: () => setPrefs({ ...prefs, cities: [...DEFAULT_CITIES] }),
  };
}

/** Current time, re-rendered on each wall-clock minute boundary. */
export function useMinuteClock() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      window.clearTimeout(timer);
      tick();
    };
    timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return now;
}

let zoneList: string[] | null = null;

export function allZones() {
  if (!zoneList) {
    const supported = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
    zoneList = supported.length ? supported : Object.keys(ZONE_COORDS).sort();
  }
  return zoneList;
}

export function visitorZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
