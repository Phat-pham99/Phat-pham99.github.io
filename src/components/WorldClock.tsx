import { useId, useMemo, useState } from 'react';
import { Moon, Sun, Sunset, X } from 'lucide-react';
import BtopPanel from './BtopPanel';
import AsciiWorldMap, { type MapPin } from './AsciiWorldMap';
import {
  HOME,
  MAX_CITIES,
  STATUS_DOT,
  availability,
  canonicalZone,
  cityCoords,
  daylight,
  formatClock,
  formatDay,
  formatDiff,
  formatUtcOffset,
  isBusinessHour,
  offsetMinutes,
  subsolarPoint,
  sunAltitude,
  zonedParts,
  type City,
  type Coords,
} from '../data/worldClock';
import { allZones, useClockPrefs, useMinuteClock, visitorZone } from '../hooks/useWorldClock';
import { useI18n } from '../i18n/I18nContext';
import { localeTag } from '../i18n/messages';

const PIN_GLYPHS = '123456789abcdefghijklmnopqrstuvwxyz';
const DAYLIGHT_ICON = { day: Sun, twilight: Sunset, night: Moon };
const FOCUS = 'focus-visible:outline focus-visible:outline-1 focus-visible:outline-brand';

interface Row {
  city: City;
  offset: number;
  glyph: string;
  home: boolean;
}

function ClockRow({
  row,
  now,
  sun,
  viewerOffset,
  locale,
  hour12,
  onActive,
  onRemove,
}: {
  row: Row;
  now: number;
  sun: Coords;
  viewerOffset: number;
  locale: string;
  hour12: boolean;
  onActive: (zone: string | null) => void;
  onRemove: (zone: string) => void;
}) {
  const { t } = useI18n();
  const { city, offset, glyph, home } = row;
  const parts = zonedParts(city.zone, now);
  const { clock, period } = formatClock(now, city.zone, locale, hour12);
  const coords = cityCoords(city);
  const light = coords ? daylight(sunAltitude(coords, sun)) : parts.hour >= 6 && parts.hour < 18 ? 'day' : 'night';
  const LightIcon = DAYLIGHT_ICON[light];
  const open = isBusinessHour(parts);

  return (
    <li
      onMouseEnter={() => onActive(city.zone)}
      onMouseLeave={() => onActive(null)}
      className={`border-b border-zinc-800/60 px-4 py-3 font-mono last:border-0 ${home ? 'bg-zinc-900/40' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span
          aria-hidden="true"
          className={`w-5 shrink-0 text-center text-xs font-bold text-btop-bg ${home ? 'bg-btop-net' : 'bg-btop-cpu'}`}
        >
          {glyph}
        </span>
        <span title={t.clock.daylight[light]} className="shrink-0 text-zinc-500">
          <LightIcon className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{t.clock.daylight[light]}</span>
        </span>
        <span className="min-w-[7.5rem] shrink-0 text-2xl font-bold tabular-nums text-zinc-100">
          {clock}
          {period ? <span className="ml-1 text-xs font-normal text-zinc-500">{period}</span> : null}
        </span>
        <span className="min-w-0 flex-1 basis-40">
          <span className="block truncate text-sm text-zinc-200">
            {city.name}
            {home ? <span className="ml-2 text-xs text-btop-net">[{t.clock.home}]</span> : null}
          </span>
          <span className="block truncate text-xs text-zinc-600">
            {city.zone} · {formatUtcOffset(offset)}
          </span>
        </span>
        <span className="text-xs text-zinc-500">
          {formatDay(now, city.zone, locale)} · <span className="text-zinc-300">{formatDiff(offset - viewerOffset)}</span> {t.clock.vsYou}
        </span>
        <span className={`w-20 text-xs ${open ? 'text-brand' : 'text-zinc-600'}`}>[{open ? t.clock.open : t.clock.closed}]</span>
        {home ? (
          <span className="w-6" aria-hidden="true" />
        ) : (
          <button
            type="button"
            onClick={() => onRemove(city.zone)}
            onFocus={() => onActive(city.zone)}
            onBlur={() => onActive(null)}
            aria-label={t.clock.remove(city.name)}
            title={t.clock.remove(city.name)}
            className={`inline-flex h-6 w-6 items-center justify-center text-zinc-600 transition-colors hover:text-btop-temp ${FOCUS}`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
}

function AddZone({ existing, full, onAdd }: { existing: ReadonlySet<string>; full: boolean; onAdd: (zone: string) => void }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const inputId = useId();
  const trimmed = query.trim();
  const matches = useMemo(() => {
    const needle = trimmed.toLowerCase().replaceAll(' ', '_');
    if (!needle) return [];
    return allZones()
      .filter((zone) => !existing.has(canonicalZone(zone)) && zone.toLowerCase().includes(needle))
      .slice(0, 8);
  }, [trimmed, existing]);

  function add(zone: string) {
    onAdd(zone);
    setQuery('');
  }

  return (
    <div className="border-t border-zinc-800 bg-zinc-900/20 px-4 py-3 font-mono text-sm sm:text-xs">
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (matches[0]) add(matches[0]);
        }}
      >
        <label htmlFor={inputId} className="shrink-0 text-zinc-500">
          <span className="text-brand">$</span> tz add<span className="sr-only"> — {t.clock.addLabel}</span>
        </label>
        <input
          id={inputId}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          disabled={full}
          placeholder={full ? t.clock.full(MAX_CITIES) : t.clock.addPlaceholder}
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          className="min-w-0 flex-1 border-b border-zinc-800 bg-transparent py-1 text-base text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-brand disabled:cursor-not-allowed sm:text-xs"
        />
      </form>
      {trimmed ? (
        matches.length ? (
          <ul className="mt-2 flex flex-wrap gap-1">
            {matches.map((zone) => (
              <li key={zone}>
                <button
                  type="button"
                  onClick={() => add(zone)}
                  className={`border border-zinc-800 px-2 py-1 text-zinc-400 transition-colors hover:border-brand hover:text-brand ${FOCUS}`}
                >
                  {zone}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-zinc-600">{t.clock.noMatch}</p>
        )
      ) : null}
    </div>
  );
}

export default function WorldClock() {
  const { t, lang } = useI18n();
  const locale = localeTag(lang);
  const now = useMinuteClock();
  const { cities, hour12, setHour12, addZone, removeZone, resetCities } = useClockPrefs();
  const [active, setActive] = useState<string | null>(null);
  const viewerZone = useMemo(() => visitorZone(), []);
  const viewerOffset = offsetMinutes(viewerZone, now);
  const sun = useMemo(() => subsolarPoint(now), [now]);

  const rows = useMemo<Row[]>(() => {
    const others = cities
      .map((city) => ({ city, offset: offsetMinutes(city.zone, now) }))
      .sort((a, b) => a.offset - b.offset || a.city.name.localeCompare(b.city.name));
    return [
      { city: { ...HOME, name: t.clock.homeCity }, offset: offsetMinutes(HOME.zone, now), glyph: '@', home: true },
      ...others.map((row, i) => ({ ...row, glyph: PIN_GLYPHS[i] ?? '+', home: false })),
    ];
  }, [cities, now, t]);

  const pins = useMemo<MapPin[]>(
    () => rows.map(({ city, glyph, home }) => ({ glyph, home, zone: city.zone, name: city.name, coords: cityCoords(city) })),
    [rows],
  );
  const existing = useMemo(() => new Set(rows.map((row) => canonicalZone(row.city.zone))), [rows]);

  const homeClock = formatClock(now, HOME.zone, locale, hour12);
  const status = availability(zonedParts(HOME.zone, now));

  return (
    <section id="clock" aria-label={t.clock.title} className="mx-auto max-w-content">
      <BtopPanel title={t.clock.statusTitle} titleRight={HOME.zone} accent="net">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-4 py-4 font-mono">
          <div>
            <p className="text-xs text-zinc-500">
              <span className="text-brand">$</span> TZ={HOME.zone} date
            </p>
            <p className="mt-1 text-4xl font-bold tabular-nums text-zinc-100">
              {homeClock.clock}
              {homeClock.period ? <span className="ml-2 text-base font-normal text-zinc-500">{homeClock.period}</span> : null}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {t.clock.myTime} · {formatDay(now, HOME.zone, locale)} · {formatUtcOffset(rows[0]?.offset ?? 0)}
            </p>
          </div>
          <div className="space-y-1 text-xs text-zinc-500">
            <p className="flex items-center gap-2 text-sm text-zinc-200">
              <span className={`h-2 w-2 shrink-0 ${STATUS_DOT[status]}`} aria-hidden="true" />
              {t.clock.status[status]}
            </p>
            <p>{t.clock.workingHours}</p>
            <p>
              {t.clock.yourTime}: <span className="text-zinc-300">{formatClock(now, viewerZone, locale, hour12).full}</span> · {viewerZone} ·{' '}
              {formatUtcOffset(viewerOffset)}
            </p>
          </div>
        </div>
      </BtopPanel>

      <BtopPanel title={t.clock.mapTitle} titleRight={`${rows.length} pins`} accent="cpu" className="border-t-0">
        <AsciiWorldMap now={now} pins={pins} active={active} label={t.clock.mapLabel} />
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-zinc-800 px-4 py-2 font-mono text-xs text-zinc-500" aria-hidden="true">
          <span><span className="text-brand">#</span> {t.clock.daylight.day}</span>
          <span><span className="text-brand/50">#</span> {t.clock.daylight.twilight}</span>
          <span><span className="text-zinc-700">#</span> {t.clock.daylight.night}</span>
          <span><span className="bg-btop-net px-0.5 font-bold text-btop-bg">@</span> {t.clock.home}</span>
          <span><span className="bg-btop-cpu px-0.5 font-bold text-btop-bg">1</span> {t.clock.zones(rows.length - 1)}</span>
        </div>
      </BtopPanel>

      <BtopPanel
        title={t.clock.title}
        titleRight={t.clock.zones(rows.length)}
        accent="brand"
        className="border-t-0"
        titleActions={
          <>
            <span role="group" aria-label={t.clock.format} className="flex border border-zinc-800">
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={hour12 === value}
                  onClick={() => setHour12(value)}
                  className={`px-1.5 ${FOCUS} ${hour12 === value ? 'bg-btop-cpu/20 text-btop-cpu' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {value ? '12h' : '24h'}
                </button>
              ))}
            </span>
            <button
              type="button"
              onClick={resetCities}
              aria-label={t.clock.resetLabel}
              title={t.clock.resetLabel}
              className={`text-zinc-500 hover:text-brand ${FOCUS}`}
            >
              [{t.clock.reset}]
            </button>
          </>
        }
      >
        <ul>
          {rows.map((row) => (
            <ClockRow
              key={row.city.zone}
              row={row}
              now={now}
              sun={sun}
              viewerOffset={viewerOffset}
              locale={locale}
              hour12={hour12}
              onActive={setActive}
              onRemove={removeZone}
            />
          ))}
        </ul>
        <AddZone existing={existing} full={cities.length >= MAX_CITIES} onAdd={addZone} />
      </BtopPanel>
    </section>
  );
}
