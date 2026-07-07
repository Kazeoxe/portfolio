import type { LangKey } from "../i18n";

// ─────────────────────────────────────────────────────────────────────────────
//  DONNÉES PROJETS — c'est ici que tu ajoutes / modifies tes projets.
//  Chaque entrée devient un "fichier" dans la fenêtre projects.old, et s'ouvre
//  sur une fiche détaillée. `desc` est traduit par langue (fr/en/es) ; si une
//  langue manque, on retombe sur l'anglais puis le français.
//
//  Pour ajouter un projet : copie un bloc, change les champs. `stack` = badges,
//  `links` = boutons cliquables (github / live). `year` s'affiche à droite.
//  Mets `featured: true` sur tes 2-3 meilleurs (ils remontent en haut, marqués ★).
// ─────────────────────────────────────────────────────────────────────────────

export type ProjectLink = { label: string; url: string };

export type Project = {
  id: string;
  name: string;          // nom du "fichier"
  ext: string;           // extension (déco)
  year: string;
  featured?: boolean;
  stack: string[];
  links: ProjectLink[];
  desc: Partial<Record<LangKey, string>>;
};

export const PROJECTS: Project[] = [
  {
    id: "portfolio-exe",
    name: "portfolio",
    ext: ".exe",
    year: "2026",
    featured: true,
    stack: ["React", "TypeScript", "Canvas 2D", "WebGL", "GLSL", "Vite"],
    links: [],
    desc: {
      fr: "Le site sur lequel tu te trouves : un portfolio interactif presente comme un vieil ordinateur, avec son ecran CRT, son menu de demarrage et son bureau a explorer.",
      en: "The site you are on: an interactive portfolio presented as an old computer, with its CRT screen, boot menu and desktop to explore.",
      es: "El sitio en el que estas: un portafolio interactivo presentado como un ordenador antiguo, con su pantalla CRT, su menu de inicio y su escritorio para explorar.",
    },
  },
  {
    id: "human-tracker",
    name: "human_tracker",
    ext: ".ai",
    year: "2025",
    featured: true,
    stack: ["Python", "YOLOv8", "Raspberry Pi", "React", "Node.js", "PostgreSQL", "K3s"],
    links: [{ label: "github", url: "https://github.com/Kazeoxe/human-tracker" }],
    desc: {
      fr: "Systeme de comptage de personnes en temps reel pour l'evacuation de batiments : detection YOLOv8 embarquee sur Raspberry Pi, sans stockage d'images, et dashboard de supervision par zones. Architecture hybride edge-cloud, deployee sur Kubernetes (K3s).",
      en: "Real-time people counting system for building evacuations: YOLOv8 detection running on Raspberry Pi, no image storage, and a zone-based monitoring dashboard. Hybrid edge-cloud architecture, deployed on Kubernetes (K3s).",
      es: "Sistema de conteo de personas en tiempo real para evacuaciones de edificios: deteccion YOLOv8 en Raspberry Pi, sin almacenar imagenes, y un panel de supervision por zonas. Arquitectura hibrida edge-cloud, desplegada en Kubernetes (K3s).",
    },
  },
  {
    id: "cabinet-medical",
    name: "cabinet_med",
    ext: ".app",
    year: "2026",
    featured: true,
    stack: ["Electron", "React", "TypeScript", "SQLite", "Tailwind", "DDD"],
    links: [],
    desc: {
      fr: "Application desktop de gestion de cabinet medical, concue et livree en autonomie complete, du cadrage des besoins au deploiement. Architecture local-first : donnees medicales chiffrees, sauvegarde automatique, generation et remplissage de formulaires PDF, agenda avec gestion des disponibilites. Modelisation rigoureuse (DDD) pour garantir l'integrite de donnees sensibles.",
      en: "Desktop app for managing a medical practice, designed and shipped end to end on my own, from scoping to deployment. Local-first architecture: encrypted medical data, automatic backups, PDF form generation and filling, scheduling with availability management. Rigorous domain modeling (DDD) to guarantee the integrity of sensitive data.",
      es: "Aplicacion de escritorio para la gestion de un consultorio medico, disenada y entregada de forma autonoma, desde el analisis hasta el despliegue. Arquitectura local-first: datos medicos cifrados, copias de seguridad automaticas, generacion y relleno de formularios PDF, agenda con gestion de disponibilidad. Modelado riguroso (DDD) para garantizar la integridad de datos sensibles.",
    },
  },
  {
    id: "old-portfolio",
    name: "portfolio",
    ext: ".old",
    year: "2020-25",
    stack: ["Web", "JavaScript"],
    links: [{ label: "live", url: "https://old-porfolio-lunion-sam.vercel.app" }],
    desc: {
      fr: "L'archive de mon precedent portfolio (2020-2025). Conserve ici comme un vieux fichier systeme : la ou j'ai commence, avant sam_OS.",
      en: "The archive of my previous portfolio (2020-2025). Kept here like an old system file: where I started, before sam_OS.",
      es: "El archivo de mi portafolio anterior (2020-2025). Conservado aqui como un viejo archivo de sistema: donde empece, antes de sam_OS.",
    },
  },
  // ── TEMPLATE ──
  // {
  //   id: "mon-projet",
  //   name: "mon_projet",
  //   ext: ".app",
  //   year: "2025",
  //   featured: true,
  //   stack: ["Next.js", "Postgres", "..."],
  //   links: [
  //     { label: "github", url: "https://github.com/..." },
  //     { label: "live",   url: "https://..." },
  //   ],
  //   desc: {
  //     fr: "Ce que fait le projet, le probleme resolu, ton role, l'impact.",
  //     en: "What it does, the problem solved, your role, the impact.",
  //   },
  // },
];

export function projectDesc(p: Project, lang: LangKey): string {
  return p.desc[lang] ?? p.desc.en ?? p.desc.fr ?? "";
}

// Featured d'abord, puis ordre du fichier.
export const PROJECTS_SORTED: Project[] = [...PROJECTS].sort(
  (a, b) => Number(b.featured ?? false) - Number(a.featured ?? false),
);
