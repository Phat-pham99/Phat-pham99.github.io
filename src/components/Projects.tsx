import { useMemo } from 'react';
import BtopPanel from './BtopPanel';
import ProjectCard from './ProjectCard';
import Skeleton from './Skeleton';
import usePortfolio from '../hooks/usePortfolio';
import useGitHubProjects from '../hooks/useGitHubProjects';
import { SITE } from '../data/site';
import { useI18n } from '../i18n/I18nContext';

function repoSlug(url: string) {
  try {
    return new URL(url).pathname.split('/').filter(Boolean).pop()?.toLowerCase() ?? '';
  } catch {
    return '';
  }
}

export default function Projects() {
  const { status, data } = usePortfolio();
  const { projects: ghProjects } = useGitHubProjects();
  const { t } = useI18n();
  const projects = data?.projects ?? [];

  const starsBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of ghProjects) map.set(p.repo.toLowerCase(), p.stars);
    return map;
  }, [ghProjects]);

  return (
    <section id="projects" className="mx-auto max-w-content border-x border-b border-zinc-800 scroll-mt-14">
      <BtopPanel
        title={t.projects.title}
        titleRight={status === 'loading' ? t.projects.loading : t.projects.items(projects.length)}
        accent="disk"
        fullHeight
      >
        {status === 'loading' ? (
          <div aria-busy="true" aria-label={t.projects.loadingLabel}>
            <Skeleton />
          </div>
        ) : status === 'error' ? (
          <div className="px-4 py-6 font-mono text-base text-btop-temp sm:text-sm">
            <span className="text-btop-temp">✗</span> {t.projects.error}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[1fr_6rem] gap-2 border-b border-zinc-800 bg-zinc-900/40 px-4 py-2 font-mono text-xs uppercase tracking-wider text-zinc-500 sm:py-1.5 sm:text-[10px]">
              <span>name / description</span>
              <span>lang</span>
            </div>
            <div className="grid grid-cols-1 gap-0 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <ProjectCard key={project.repo} project={project} stars={starsBySlug.get(repoSlug(project.url))} />
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-900/20 px-4 py-3 font-mono text-sm sm:py-2 sm:text-xs">
              <a
                className="text-brand underline-offset-2 hover:underline"
                href={SITE.github}
                target="_blank"
                rel="noreferrer"
              >
                {t.projects.seeAll}
              </a>
            </div>
          </>
        )}
      </BtopPanel>
    </section>
  );
}
