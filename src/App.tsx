import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { usePrefersReducedMotion } from './hooks/useTypewriter';
import { isSection } from './data/site';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Experience from './components/Experience';
import Skills from './components/Skills';
import Projects from './components/Projects';
import Contact from './components/Contact';
import Footer from './components/Footer';
import WorldClock from './components/WorldClock';
import { I18nProvider, useI18n } from './i18n/I18nContext';

function Layout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-btop-bg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:border focus:border-brand focus:bg-btop-bg focus:px-3 focus:py-2 focus:font-mono focus:text-sm focus:text-brand"
      >
        {t.app.skip}
      </a>
      <Navbar />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}

function ClockPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <Layout>
      <WorldClock />
    </Layout>
  );
}

function Page() {
  const { section } = useParams();
  const reduced = usePrefersReducedMotion();
  const valid = !section || isSection(section);

  useEffect(() => {
    if (!isSection(section)) return;
    document.getElementById(section)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }, [section, reduced]);

  if (!valid) return <Navigate to="/" replace />;

  return (
    <Layout>
      <Hero />
      <About />
      <Experience />
      <Skills />
      <Projects />
      <Contact />
    </Layout>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Page />} />
          <Route path="/clock" element={<ClockPage />} />
          <Route path="/:section" element={<Page />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  );
}
