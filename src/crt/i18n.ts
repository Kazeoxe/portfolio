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
    "readme_text": "Salut, moi c'est Samuel, developpeur full stack en region parisienne.\n\nBientot 4 ans a construire des produits web de bout en bout, du cadrage jusqu'au deploiement. Front : React, Next.js, TypeScript. Back : Node.js, Python, PostgreSQL, MongoDB. Docker et AWS pour la prod.\n\nJ'aime les projets ou l'architecture compte autant que le detail qui rend l'outil agreable a utiliser. A cote : vision par ordinateur (YOLOv8) et 3D.\n\nEn recherche de CDI, disponible des maintenant.",
    "download_cv": "[ telecharger CV.pdf ]",
    "back_list": "< retour",
    "exp_confidential": "// projet confidentiel",
    "exp_soon": "// captures a venir",

    // Diploma
    "formation": "FORMATION",

    // Projects
    "portfolio_link": "> portfolio 2020-25",

    // Contact
    "to": "a:",
    "from": "de:",
    "object": "objet:",
    "message": "message:",
    "send": "[ envoyer ]",
    "ph_your_email": "ton email",
    "ph_subject": "sujet du message",
    "ph_message": "ecris ton message ici...",
    "hint_enter": "entree = nouvelle ligne",
    "err_email": "! email invalide",
    "err_message": "! message vide",
    "sent_title": "TRANSMISSION ENVOYEE",
    "sent_desc": "ton client mail s'est ouvert.",
    "sent_fallback": "pas de client mail ?",
    "copy_addr": "[ copier l'adresse ]",
    "copied": "adresse copiee !",
    "new_msg": "[ nouveau message ]",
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

    "readme_text": "Hi, I'm Samuel, a full stack developer based in the Paris area.\n\nNearly 4 years building web products end to end, from framing to deployment. Front: React, Next.js, TypeScript. Back: Node.js, Python, PostgreSQL, MongoDB. Docker and AWS for shipping.\n\nI like projects where the architecture matters as much as the detail that makes a tool nice to use. On the side: computer vision (YOLOv8) and 3D.\n\nLooking for a full-time position, available now.",
    "download_cv": "[ download CV.pdf ]",
    "back_list": "< back",
    "exp_confidential": "// confidential project",
    "exp_soon": "// screenshots soon",

    "formation": "EDUCATION",

    "portfolio_link": "> portfolio 2020-25",

    "to": "to:",
    "from": "from:",
    "object": "subject:",
    "message": "message:",
    "send": "[ send ]",
    "ph_your_email": "your email",
    "ph_subject": "message subject",
    "ph_message": "write your message here...",
    "hint_enter": "enter = new line",
    "err_email": "! invalid email",
    "err_message": "! empty message",
    "sent_title": "TRANSMISSION SENT",
    "sent_desc": "your mail client has opened.",
    "sent_fallback": "no mail client?",
    "copy_addr": "[ copy address ]",
    "copied": "address copied!",
    "new_msg": "[ new message ]",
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

    "readme_text": "Hola, soy Samuel, desarrollador full stack en la region de Paris.\n\nCasi 4 anos construyendo productos web de principio a fin, del encuadre al despliegue. Front: React, Next.js, TypeScript. Back: Node.js, Python, PostgreSQL, MongoDB. Docker y AWS para la produccion.\n\nMe gustan los proyectos donde la arquitectura importa tanto como el detalle que hace agradable usar la herramienta. Ademas: vision por computador (YOLOv8) y 3D.\n\nEn busqueda de un puesto fijo, disponible desde ya.",
    "download_cv": "[ descargar CV.pdf ]",
    "back_list": "< volver",
    "exp_confidential": "// proyecto confidencial",
    "exp_soon": "// capturas proximamente",

    "formation": "FORMACION",

    "portfolio_link": "> portafolio 2020-25",

    "to": "a:",
    "from": "de:",
    "object": "asunto:",
    "message": "mensaje:",
    "send": "[ enviar ]",
    "ph_your_email": "tu email",
    "ph_subject": "asunto del mensaje",
    "ph_message": "escribe tu mensaje aqui...",
    "hint_enter": "enter = nueva linea",
    "err_email": "! email invalido",
    "err_message": "! mensaje vacio",
    "sent_title": "TRANSMISION ENVIADA",
    "sent_desc": "tu cliente de correo se ha abierto.",
    "sent_fallback": "sin cliente de correo?",
    "copy_addr": "[ copiar direccion ]",
    "copied": "direccion copiada !",
    "new_msg": "[ nuevo mensaje ]",
  },
};

export function t(key: string, lang: LangKey): string {
  return T[lang]?.[key] ?? T["en"]?.[key] ?? key;
}
