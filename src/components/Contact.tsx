import BtopPanel from './BtopPanel';
import { GitHubIcon, LinkedInIcon, MailIcon, DownloadIcon, type IconComponent } from './Icons';
import { SITE } from '../data/site';
import usePortfolio from '../hooks/usePortfolio';
import { useI18n } from '../i18n/I18nContext';

const ICON_MAP: Record<string, IconComponent> = {
  GitHub: GitHubIcon,
  LinkedIn: LinkedInIcon,
};

interface Channel {
  label: string;
  href: string;
  display: string;
  Icon: IconComponent | null;
  external: boolean;
}

export default function Contact() {
  const { data } = usePortfolio();
  const { t } = useI18n();
  const basics = data?.basics;

  const channels: Channel[] = [
    { label: 'email', href: `mailto:${basics?.email || SITE.email}`, display: basics?.email || SITE.email, Icon: MailIcon, external: false },
    ...(basics?.profiles || [])
      .filter((p) => p.network.toLowerCase() !== 'gitconnected')
      .map((p) => ({
        label: p.network.toLowerCase(),
        href: p.url,
        display: p.username || p.network,
        Icon: ICON_MAP[p.network] || null,
        external: true,
      })),
    { label: t.contact.resume, href: SITE.resumeUrl, display: 'Phat_Resume', Icon: DownloadIcon, external: true },
  ];

  return (
    <section id="contact" className="mx-auto max-w-content border-x border-b border-zinc-800 scroll-mt-14">
      <BtopPanel
        title={t.contact.title}
        titleRight="ESTABLISHED"
        accent="net"
        fullHeight
      >
        <div className="grid grid-cols-[2fr_4fr_3.5rem] gap-2 border-b border-zinc-800 bg-zinc-900/40 px-4 py-2 font-mono text-xs uppercase tracking-wider text-zinc-500 sm:grid-cols-[2fr_3fr_4rem] sm:py-1.5 sm:text-[10px]">
          <span>proto</span>
          <span>address / endpoint</span>
          <span className="text-right">state</span>
        </div>

        <div className="font-mono text-sm sm:text-xs">
          {channels.map(({ label, href, display, Icon, external }) => (
            <a
              key={label}
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
              className="btop-row grid grid-cols-[2fr_4fr_3.5rem] gap-2 border-b border-zinc-800/40 px-4 py-4 last:border-0 sm:grid-cols-[2fr_3fr_4rem] sm:py-3"
            >
              <span className="inline-flex items-center gap-2 text-zinc-400">
                {Icon ? <Icon className="h-4 w-4" /> : <span className="inline-block h-4 w-4 text-zinc-600">?</span>}
                <span className="uppercase">{label}</span>
              </span>
              <span className="truncate text-zinc-200 transition-colors group-hover:text-brand">
                {display}
              </span>
              <span className="text-right text-btop-net">
                <span className="inline-block h-2 w-2 bg-btop-net" />
                {' '}ESTAB
              </span>
            </a>
          ))}
        </div>

        <div className="border-t border-zinc-800 bg-zinc-900/20 px-4 py-4 sm:py-3">
          <p className="font-mono text-sm text-zinc-500 sm:text-xs">
            <span className="text-brand">$</span> ping -c 1 phat
            <span className="ml-4 text-zinc-400">{t.contact.tagline}</span>
          </p>
        </div>
      </BtopPanel>
    </section>
  );
}
