import { describe, expect, it } from 'vitest';
import { LOCALES, MESSAGES } from './messages';

// Lookup tables translate API values, so only some languages need entries.
const FREE_FORM = new Set(['languageNames', 'fluency']);

function shapeErrors(reference: unknown, candidate: unknown, path: string): string[] {
  if (reference === null || candidate === null) {
    return candidate === null || typeof candidate === 'string' ? [] : [`${path} must be null or a string`];
  }
  if (typeof candidate !== typeof reference) return [`${path} type differs`];
  if (Array.isArray(reference)) {
    return (candidate as unknown[]).length === reference.length ? [] : [`${path} length differs`];
  }
  if (typeof reference !== 'object') return [];
  const ref = reference as Record<string, unknown>;
  const cand = candidate as Record<string, unknown>;
  if (Object.keys(cand).sort().join() !== Object.keys(ref).sort().join()) return [`${path} keys differ`];
  return Object.keys(ref)
    .filter((key) => !FREE_FORM.has(key))
    .flatMap((key) => shapeErrors(ref[key], cand[key], `${path}.${key}`));
}

describe('i18n messages', () => {
  it('every picker locale has a dictionary and vice versa', () => {
    expect(LOCALES.map((locale) => locale.code).sort()).toEqual(Object.keys(MESSAGES).sort());
  });

  it('every language defines the same message keys as English', () => {
    const errors = Object.entries(MESSAGES).flatMap(([lang, messages]) => shapeErrors(MESSAGES.en, messages, lang));
    expect(errors).toEqual([]);
  });

  it('interpolated messages return non-empty strings', () => {
    const failures: string[] = [];
    for (const [lang, messages] of Object.entries(MESSAGES)) {
      for (const [section, entries] of Object.entries(messages as Record<string, Record<string, unknown>>)) {
        for (const [key, value] of Object.entries(entries)) {
          if (typeof value !== 'function') continue;
          const result: unknown = value(2, 'x');
          if (typeof result !== 'string' || result.length === 0) failures.push(`${lang}.${section}.${key}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
