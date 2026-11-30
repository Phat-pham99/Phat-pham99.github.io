export const SITE = {
  name: 'Phat Pham',
  domain: 'https://phatpham.work',
  email: 'hphat99@gmail.com',
  github: 'https://github.com/Phat-pham99',
  githubRepo: 'https://github.com/Phat-pham99/Phat-pham99.github.io',
  linkedin: 'https://www.linkedin.com/in/phatphamdev',
  facebook: 'https://www.facebook.com/PhatHongPham31415',
  resumeUrl: 'https://gitconnected.com/phat-pham99/resume',
} as const;

export const SECTIONS = ['about', 'experience', 'skills', 'projects', 'contact'] as const;

export type Section = (typeof SECTIONS)[number];

export function isSection(value: string | undefined): value is Section {
  return SECTIONS.some((section) => section === value);
}
