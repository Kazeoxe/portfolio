import type { LangKey } from "../i18n";

// ─────────────────────────────────────────────────────────────────────────────
//  EXPERIENCES — affichees dans la fenetre experience.exe (liste -> fiche).
//  `images` = chemins de captures dans /public (filtrees "ecran retro" a la volee).
//  `confidential: true` -> pas de visuel, on affiche une mention a la place.
//  Pour ajouter des captures : depose les PNG bruts dans /public/exp et liste-les ici.
// ─────────────────────────────────────────────────────────────────────────────

export type Experience = {
  id: string;
  company: string;
  role: string;
  period: string;
  type: string;      // alternance / stage / CDI / freelance...
  stack: string[];
  images: string[];
  confidential?: boolean;
  desc: Partial<Record<LangKey, string>>;
};

export const EXPERIENCES: Experience[] = [
  {
    id: "freelance-medical",
    company: "Freelance",
    role: "Developpeur Full-Stack",
    period: "2026",
    type: "freelance",
    stack: ["Electron", "React", "TypeScript", "SQLite", "DDD"],
    images: [], // captures a fausses donnees a venir
    desc: {
      fr: "Application desktop de gestion de cabinet medical, concue et livree en autonomie complete, du cadrage au deploiement. Architecture local-first, donnees chiffrees, generation de PDF, agenda.",
      en: "Desktop app for managing a medical practice, designed and shipped end to end on my own, from scoping to deployment. Local-first architecture, encrypted data, PDF generation, scheduling.",
      es: "Aplicacion de escritorio para la gestion de un consultorio medico, disenada y entregada de forma autonoma. Arquitectura local-first, datos cifrados, generacion de PDF, agenda.",
    },
  },
  {
    id: "comst-edition",
    company: "Comst Edition",
    role: "Developpeur Full-Stack",
    period: "2024-2025",
    type: "CDI",
    stack: ["React", "Next.js", "Node.js", "MongoDB"],
    images: [],
    confidential: true, // outils metiers internes : pas de visuel diffusable
    desc: {
      fr: "Developpement et optimisation d'outils metiers pour une solution SaaS. Conception d'un module de data-visualisation de bout en bout (front + API) : agregation cote base, indexation et pagination pour rester fluide sur de gros volumes.",
      en: "Built and optimized business tools for a SaaS product. Designed a data-visualization module end to end (front + API): database-side aggregation, indexing and pagination to stay smooth on large datasets.",
      es: "Desarrollo y optimizacion de herramientas de negocio para un SaaS. Diseno de un modulo de visualizacion de datos de extremo a extremo: agregacion en base, indexacion y paginacion para mantener la fluidez con grandes volumenes.",
    },
  },
  {
    id: "korper",
    company: "Korper",
    role: "Developpeur Front-End",
    period: "2022-2023",
    type: "alternance",
    stack: ["React", "Next.js", "Node.js", "MongoDB"],
    images: ["/exp/korper-pc_1.png", "/exp/korper-pc_2.png", "/exp/korper-pc_3.png"],
    desc: {
      fr: "Evolution de la plateforme web et de l'application interne de coaching sportif. Refonte du tunnel de conversion, developpement de fonctionnalites coach-client (messages vocaux, programmes personnalises) et d'un module de publication d'articles pour le dashboard admin.",
      en: "Evolved the web platform and internal app of a sports-coaching product. Reworked the conversion funnel, built coach-client features (voice messages, custom programs) and an article-publishing module for the admin dashboard.",
      es: "Evolucion de la plataforma web y la aplicacion interna de coaching deportivo. Rediseno del embudo de conversion, funcionalidades coach-cliente (mensajes de voz, programas personalizados) y un modulo de publicacion de articulos para el panel de administracion.",
    },
  },
  {
    id: "belle-epoque",
    company: "Belle Epoque",
    role: "Developpeur React",
    period: "2022",
    type: "stage",
    stack: ["React", "Next.js"],
    images: ["/exp/jealty-pc_1.png"],
    desc: {
      fr: "Integration de composants, developpement de parcours d'onboarding et creation de plusieurs mises en page d'accueil pour un projet en beta (Jealty).",
      en: "Component integration, onboarding flows and several homepage layouts for a beta-stage project (Jealty).",
      es: "Integracion de componentes, flujos de onboarding y varias maquetaciones de inicio para un proyecto en beta (Jealty).",
    },
  },
];

export function experienceDesc(e: Experience, lang: LangKey): string {
  return e.desc[lang] ?? e.desc.en ?? e.desc.fr ?? "";
}

export const ALL_EXPERIENCE_IMAGES: string[] = EXPERIENCES.flatMap(e => e.images);
