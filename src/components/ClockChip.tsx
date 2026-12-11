import { NavLink } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { HOME, STATUS_DOT, availability, formatClock, zonedParts } from '../data/worldClock';
import { useClockPrefs, useMinuteClock } from '../hooks/useWorldClock';
import { useI18n } from '../i18n/I18nContext';
import { localeTag } from '../i18n/messages';

export default function ClockChip() {
  const { t, lang } = useI18n();
  const now = useMinuteClock();
  const { hour12 } = useClockPrefs();
  const { full } = formatClock(now, HOME.zone, localeTag(lang), hour12);
  const status = availability(zonedParts(HOME.zone, now));
  const label = t.clock.chip(full, t.clock.statusShort[status]);

  return (
    <NavLink
      to="/clock"
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        `inline-flex h-11 items-center gap-1.5 border-l border-zinc-800 px-3 font-mono text-xs transition-colors hover:text-brand focus-visible:outline focus-visible:outline-1 focus-visible:outline-brand ${
          isActive ? 'bg-zinc-900 text-brand' : 'text-zinc-500'
        }`
      }
    >
      <Clock className="h-4 w-4" aria-hidden="true" />
      {/* Icon-only where the section links need the room (<sm and md) */}
      <span className="hidden whitespace-nowrap tabular-nums sm:inline md:hidden lg:inline" aria-hidden="true">{full}</span>
      <span className={`hidden h-1.5 w-1.5 shrink-0 sm:inline-block md:hidden lg:inline-block ${STATUS_DOT[status]}`} aria-hidden="true" />
    </NavLink>
  );
}
