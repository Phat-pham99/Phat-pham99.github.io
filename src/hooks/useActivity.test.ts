import { describe, expect, it } from 'vitest';
import { ACTIVITY_SAMPLES, COFFEE_HEARTBEAT, COFFEE_MAX, HEARTBEAT, IDLE_MAX, advanceActivity, createActivity } from './useActivity';

function runCycle(coffeeOn: boolean, length: number) {
  let activity = createActivity();
  const cycle: number[] = [];
  for (let tick = 0; tick < length; tick += 1) {
    activity = advanceActivity(activity, coffeeOn, 0.5);
    cycle.push(activity.samples.at(-1) ?? -1);
  }
  return { activity, cycle };
}

describe('useActivity', () => {
  it('starts with a full, calm idle history', () => {
    const activity = createActivity();
    expect(activity.samples).toHaveLength(ACTIVITY_SAMPLES);
    expect(activity.samples.every((value) => value >= 2 && value <= IDLE_MAX)).toBe(true);
    expect(Math.max(...activity.samples)).toBe(IDLE_MAX);
  });

  it('scrolls existing history by one sample without rewriting or mutating it', () => {
    const activity = createActivity();
    const original = [...activity.samples];
    const next = advanceActivity(activity, false, 0.5);
    expect(next.samples).toHaveLength(ACTIVITY_SAMPLES);
    expect(next.samples.slice(0, -1)).toEqual(original.slice(1));
    expect(activity.samples).toEqual(original);
    expect(next.tick).toBe(activity.tick + 1);
  });

  it('coffee mode has a shorter cycle with far hotter peaks than idle', () => {
    expect(COFFEE_HEARTBEAT.length).toBeLessThan(HEARTBEAT.length);
    expect(Math.max(...HEARTBEAT)).toBe(1);
    expect(Math.max(...COFFEE_HEARTBEAT)).toBe(COFFEE_MAX);
    expect(COFFEE_HEARTBEAT.filter((value) => value > IDLE_MAX).length).toBeGreaterThan(COFFEE_HEARTBEAT.length / 3);
  });

  it('idle beat scales the heartbeat shape to IDLE_MAX with a main and secondary peak', () => {
    const { activity, cycle } = runCycle(false, HEARTBEAT.length);
    expect(cycle).toEqual(HEARTBEAT.map((shape) => Math.round(Math.max(2, shape * IDLE_MAX))));
    expect(cycle.filter((value) => value === IDLE_MAX)).toHaveLength(1);
    const secondary = HEARTBEAT.indexOf(0.83);
    expect(cycle[secondary]).toBeGreaterThan(cycle[secondary - 2] ?? Infinity);
    expect(cycle[secondary]).toBeGreaterThan(cycle[secondary + 2] ?? Infinity);
    expect(activity.phase).toBe(0);
  });

  it('coffee beat follows the absolute coffee heartbeat values', () => {
    const { activity, cycle } = runCycle(true, COFFEE_HEARTBEAT.length);
    expect(cycle).toEqual([...COFFEE_HEARTBEAT]);
    expect(cycle.filter((value) => value === COFFEE_MAX)).toHaveLength(1);
    expect(activity.phase).toBe(0);
  });

  it('stays bounded and keeps fixed history length during sustained activity', () => {
    let activity = createActivity();
    for (let tick = 0; tick < 1000; tick += 1) {
      activity = advanceActivity(activity, tick % 2 === 0, tick % 3 === 0 ? 0 : 1);
      expect(activity.samples).toHaveLength(ACTIVITY_SAMPLES);
      expect(activity.samples.every((value) => value >= 0 && value <= COFFEE_MAX)).toBe(true);
    }
  });
});
