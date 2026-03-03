export type LangKey = "fr" | "en" | "es";

export const LANGUAGES: { key: LangKey; label: string }[] = [
  { key: "fr", label: "Français" },
  { key: "en", label: "English" },
  { key: "es", label: "Español" },
];

const T: Record<LangKey, Record<string, string>> = {
  fr: {
    // Main menu
    "title": "SAM",
    "start": "commencer",
    "options": "options",
    "quit": "quitter",

    // Window titles
    "sam_os": "sam_OS",
    "portfolio": "portfolio",

    // Options
    "volume": "Volume",
    "master": "master",
    "graphics": "Graphismes",
    "fullscreen": "plein ecran",
    "crt_effect": "effet CRT",
    "glow": "glow",
    "scanlines": "scanlines",
    "controls": "Controles",
    "select": "selection",
    "confirm_back": "confirmer/retour",
    "arrows_mouse": "ZQSD / souris",
    "enter_escape": "entrer / echap",
    "finger": "doigt",

    // Portfolio
    "readme": "README",
    "diploma": "diplomes",
    "projects": "projets",
    "contact": "contacter",

    // README content
    "readme_text": "Bonjour, je suis un developpeur web base a Paris avec un fort interet pour la creation d'experiences numeriques reflechies et a fort impact. Je suis passionne par la creation d'applications web modernes qui combinent performance, utilisabilite et design creatif. Toujours curieux et desireux de m'ameliorer, je suis constamment a la recherche de nouveaux defis pour affiner mes competences et elargir ma perspective dans le developpement web.",
    "download_cv": "[ telecharger CV.pdf ]",

    // Diploma
    "formation": "FORMATION",

    // Projects
    "portfolio_link": "> portfolio 2020-25",

    // Contact
    "to": "a:",
    "object": "objet:",
    "message": "message:",
    "send": "[ envoyer ]",
  },
  en: {
    "title": "SAM",
    "start": "start",
    "options": "options",
    "quit": "quit",

    "sam_os": "sam_OS",
    "portfolio": "portfolio",

    "volume": "Volume",
    "master": "master",
    "graphics": "Graphics",
    "fullscreen": "fullscreen",
    "crt_effect": "CRT effect",
    "glow": "glow",
    "scanlines": "scanlines",
    "controls": "Controls",
    "select": "select",
    "confirm_back": "confirm/back",
    "arrows_mouse": "ZQSD / mouse",
    "enter_escape": "enter / escape",
    "finger": "finger",

    "readme": "README",
    "diploma": "diplomes",
    "projects": "projects",
    "contact": "contact",

    "readme_text": "Hello, I'm a web developer based in Paris with a strong interest in building thoughtful, high-impact digital experiences. I'm passionate about creating modern web applications that combine performance, usability, and creative design. Always curious and eager to improve, I'm constantly learning and looking for new challenges to sharpen my skills and expand my perspective in web development.",
    "download_cv": "[ download CV.pdf ]",

    "formation": "EDUCATION",

    "portfolio_link": "> portfolio 2020-25",

    "to": "to:",
    "object": "subject:",
    "message": "message:",
    "send": "[ send ]",
  },
  es: {
    "title": "SAM",
    "start": "comenzar",
    "options": "opciones",
    "quit": "salir",

    "sam_os": "sam_OS",
    "portfolio": "portafolio",

    "volume": "Volumen",
    "master": "master",
    "graphics": "Graficos",
    "fullscreen": "pantalla completa",
    "crt_effect": "efecto CRT",
    "glow": "glow",
    "scanlines": "scanlines",
    "controls": "Controles",
    "select": "seleccionar",
    "confirm_back": "confirmar/volver",
    "arrows_mouse": "ZQSD / raton",
    "enter_escape": "enter / escape",
    "finger": "dedo",

    "readme": "README",
    "diploma": "diplomes",
    "projects": "proyectos",
    "contact": "contactar",

    "readme_text": "Hola, soy un desarrollador web con sede en Paris con un fuerte interes en crear experiencias digitales reflexivas y de alto impacto. Me apasiona crear aplicaciones web modernas que combinan rendimiento, usabilidad y diseno creativo. Siempre curioso y con ganas de mejorar, estoy constantemente buscando nuevos desafios para perfeccionar mis habilidades y ampliar mi perspectiva en el desarrollo web.",
    "download_cv": "[ descargar CV.pdf ]",

    "formation": "FORMACION",

    "portfolio_link": "> portafolio 2020-25",

    "to": "a:",
    "object": "asunto:",
    "message": "mensaje:",
    "send": "[ enviar ]",
  },
};

export function t(key: string, lang: LangKey): string {
  return T[lang]?.[key] ?? T["en"]?.[key] ?? key;
}
