import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CITIES,
  HOME,
  availability,
  cityCoords,
  formatDiff,
  formatUtcOffset,
  gridCell,
  offsetMinutes,
  parseCities,
  subsolarPoint,
  sunAltitude,
  zonedParts,
} from './worldClock';
import { LAND_ROWS, MAP_GRID } from './worldClockData';

describe('time zone math', () => {
  it('computes UTC offsets including DST and half-hour zones', () => {
    const winter = Date.UTC(2026, 0, 15, 12);
    const summer = Date.UTC(2026, 6, 15, 12);
    expect(offsetMinutes('Asia/Ho_Chi_Minh', winter)).toBe(420);
    expect(offsetMinutes('Europe/Helsinki', winter)).toBe(120);
    expect(offsetMinutes('Europe/Helsinki', summer)).toBe(180);
    expect(offsetMinutes('America/Los_Angeles', summer)).toBe(-420);
    expect(offsetMinutes('Asia/Kolkata', winter)).toBe(330);
  });

  it('formats offsets and differences', () => {
    expect(formatUtcOffset(420)).toBe('UTC+7');
    expect(formatUtcOffset(-210)).toBe('UTC−3:30');
    expect(formatDiff(0)).toBe('±0h');
    expect(formatDiff(-420)).toBe('−7h');
    expect(formatDiff(330)).toBe('+5h 30m');
  });

  it('derives availability from home working hours', () => {
    // Wed 2026-12-09 in Ho Chi Minh City (UTC+7)
    expect(availability(zonedParts(HOME.zone, Date.UTC(2026, 11, 9, 3)))).toBe('online'); // 10:00
    expect(availability(zonedParts(HOME.zone, Date.UTC(2026, 11, 9, 13)))).toBe('maybe'); // 20:00
    expect(availability(zonedParts(HOME.zone, Date.UTC(2026, 11, 9, 18)))).toBe('asleep'); // 01:00
    // Sat 2026-12-12 10:00
    expect(availability(zonedParts(HOME.zone, Date.UTC(2026, 11, 12, 3)))).toBe('maybe');
  });

});

describe('sun position', () => {
  it('tracks declination across the seasons', () => {
    expect(subsolarPoint(Date.UTC(2026, 5, 21, 12))[0]).toBeCloseTo(23.44, 0);
    expect(subsolarPoint(Date.UTC(2026, 11, 21, 12))[0]).toBeCloseTo(-23.44, 0);
    expect(Math.abs(subsolarPoint(Date.UTC(2026, 2, 20, 12))[0])).toBeLessThan(1);
  });

  it('puts the subsolar longitude near noon meridian', () => {
    expect(Math.abs(subsolarPoint(Date.UTC(2026, 3, 15, 12))[1])).toBeLessThan(5);
    expect(Math.abs(subsolarPoint(Date.UTC(2026, 3, 15, 0))[1])).toBeGreaterThan(175);
  });

  it('reports day at noon and night at midnight', () => {
    const sun = subsolarPoint(Date.UTC(2026, 11, 9, 5)); // 12:00 in Ho Chi Minh City
    const hcmc = cityCoords(HOME);
    expect(hcmc).toBeDefined();
    expect(sunAltitude(hcmc!, sun)).toBeGreaterThan(30);
    expect(sunAltitude([40.7, -74], sun)).toBeLessThan(-12);
  });
});

describe('cities and map data', () => {
  it('resolves coordinates for defaults and legacy aliases', () => {
    for (const city of [HOME, ...DEFAULT_CITIES]) expect(cityCoords(city)).toBeDefined();
    expect(cityCoords({ zone: 'Asia/Saigon', name: 'Saigon' })).toEqual(cityCoords(HOME));
  });

  it('keeps the land grid rectangular and pins in bounds', () => {
    expect(LAND_ROWS).toHaveLength(MAP_GRID.rows);
    for (const row of LAND_ROWS) expect(row).toHaveLength(MAP_GRID.cols);
    expect(gridCell([89, 179.9])).toEqual({ row: 0, col: MAP_GRID.cols - 1 });
    expect(gridCell([-89, -180])).toEqual({ row: MAP_GRID.rows - 1, col: 0 });
  });

  it('parses stored cities defensively', () => {
    expect(parseCities(null)).toEqual(DEFAULT_CITIES);
    expect(parseCities('{bad json')).toEqual(DEFAULT_CITIES);
    expect(parseCities('[]')).toEqual([]);
    const parsed = parseCities(
      JSON.stringify([
        { zone: 'Asia/Tokyo', name: '  Tokyo  ' },
        { zone: 'Asia/Tokyo', name: 'dupe' },
        { zone: HOME.zone, name: 'home dupe' },
        { zone: 'Asia/Saigon', name: 'alias dupe' },
        { zone: 'Not/AZone', name: 'x' },
        { zone: 'America/New_York', coords: [999, 0] },
        { zone: 'Europe/Madrid', name: 'Barcelona', coords: [41.39, 2.17] },
        'junk',
      ]),
    );
    expect(parsed).toEqual([
      { zone: 'Asia/Tokyo', name: 'Tokyo' },
      { zone: 'America/New_York', name: 'New York' },
      { zone: 'Europe/Madrid', name: 'Barcelona', coords: [41.39, 2.17] },
    ]);
  });
});
