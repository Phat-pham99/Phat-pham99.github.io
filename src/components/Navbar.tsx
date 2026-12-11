import { NavLink } from 'react-router-dom';
import { differenceInDays, differenceInYears, addYears } from 'date-fns';
import { Palette } from 'lucide-react';
import { GitHubIcon, MenuIcon, CloseIcon } from './Icons';
import { SITE, SECTIONS } from '../data/site';
import { useState, useMemo } from 'react';
import useTheme, { PALETTES, isPalette, isTheme } from '../hooks/useTheme';
import { useI18n } from '../i18n/I18nContext';
import LanguagePicker from './LanguagePicker';
import ClockChip from './ClockChip';

const BIRTH_DATE = new Date('1999-05-09');

function linkClass({ isActive }: { isActive: boolean }) {
  return `whitespace-nowrap px-3 py-1 font-mono text-xs transition-colors hover:text-brand focus-visible:outline focus-visible:outline-1 focus-visible:outline-brand ${
    isActive ? 'text-brand bg-zinc-900' : 'text-zinc-500'
  }`;
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { theme, palette, selectTheme } = useTheme();
  const { t } = useI18n();
  const paletteLabel = PALETTES.find((p) => p.id === palette)?.label;
  const modeLabel = theme === 'dark' ? t.nav.dark : t.nav.light;
  const uptime = useMemo(() => {
    const now = new Date();
    const years = differenceInYears(now, BIRTH_DATE);
    const days = differenceInDays(now, addYears(BIRTH_DATE, years));
    return `${years}y ${days}d`;
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-btop-bg">
      <nav aria-label={t.nav.primary} className="mx-auto flex max-w-content items-center justify-between border-x border-zinc-800 px-0">
        {/* Left status */}
        <div className="flex min-w-0 items-center">
          <div className="flex min-w-0 items-center gap-2 border-r border-zinc-800 bg-zinc-900/40 px-3 py-2">
            <span className="h-2 w-2 shrink-0 bg-brand" aria-hidden="true" />
            <span className="min-w-0 truncate font-mono text-xs text-zinc-400">
              <span className="text-brand">phat</span>@<span className="text-zinc-300">phatpham.work</span>
            </span>
          </div>
          <div className="hidden items-center gap-4 border-r border-zinc-800 px-3 py-2 font-mono text-xs text-zinc-600 xl:flex">
            <span>uptime: <span className="text-zinc-400">{uptime}</span></span>
            <span>load: <span className="text-btop-cpu">0.42</span> <span className="text-btop-mem">0.38</span> <span className="text-btop-disk">0.31</span></span>
          </div>
        </div>

        {/* Center nav */}
        <div className="hidden items-center md:flex">
          {SECTIONS.map((s) => (
            <NavLink key={s} to={`/${s}`} className={linkClass} onClick={() => setOpen(false)}>
              {t.nav.sections[s]}
            </NavLink>
          ))}
        </div>

        {/* Right */}
        <div className="flex shrink-0 items-center">
          <ClockChip />
          <LanguagePicker />
          {/* Transparent native select over the icon keeps keyboard and mobile pickers accessible */}
          <label
            title={`${t.nav.theme}: ${paletteLabel} · ${modeLabel}`}
            className="relative inline-flex h-11 w-11 items-center justify-center border-l border-zinc-800 text-zinc-500 transition-colors hover:text-brand has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-brand"
          >
            <Palette className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">{t.nav.theme}</span>
            <select
              value={`${palette}:${theme}`}
              onChange={(event) => {
                const [nextPalette, nextTheme] = event.target.value.split(':');
                if (isPalette(nextPalette) && isTheme(nextTheme)) selectTheme(nextPalette, nextTheme);
              }}
              className="absolute inset-0 cursor-pointer appearance-none opacity-0"
            >
              {PALETTES.map((p) => (
                <optgroup key={p.id} label={p.label}>
                  <option value={`${p.id}:dark`}>{p.label} {t.nav.dark}</option>
                  <option value={`${p.id}:light`}>{p.label} {t.nav.light}</option>
                </optgroup>
              ))}
            </select>
          </label>
          <a
            href={SITE.github}
            target="_blank"
            rel="noreferrer"
            aria-label={t.nav.githubProfile}
            className="border-l border-zinc-800 px-3 py-2 text-zinc-500 transition-colors hover:text-brand focus-visible:outline focus-visible:outline-1 focus-visible:outline-brand"
          >
            <GitHubIcon className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            className="border-l border-zinc-800 px-3 py-2 text-zinc-500 hover:text-brand focus-visible:outline focus-visible:outline-1 focus-visible:outline-brand md:hidden"
          >
            {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open ? (
        <div id="mobile-menu" className="border-b border-zinc-800 bg-btop-bg md:hidden">
          <div className="flex flex-col font-mono text-sm sm:text-xs">
            {SECTIONS.map((s) => (
              <NavLink key={s} to={`/${s}`} className={linkClass} onClick={() => setOpen(false)}>
                {t.nav.sections[s]}
              </NavLink>
            ))}
            <a
              href={SITE.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3 py-2.5 text-zinc-500 hover:text-brand sm:py-2"
            >
              <GitHubIcon className="h-4 w-4" /> GitHub
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
