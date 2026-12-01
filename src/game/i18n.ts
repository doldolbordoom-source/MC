import { Difficulty, LanguageCode, PlayerSkinId } from './types';

export interface AppSettings {
  language: LanguageCode;
  skinId: PlayerSkinId;
  defaultDifficulty: Difficulty;
}

const SETTINGS_KEY = 'craftlands_settings';

export function loadAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { language: 'en', skinId: 'steve', defaultDifficulty: 'normal' };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      language: parsed.language === 'es' || parsed.language === 'fr' ? parsed.language : 'en',
      skinId:
        parsed.skinId === 'alex' ||
        parsed.skinId === 'knight' ||
        parsed.skinId === 'explorer' ||
        parsed.skinId === 'shadow' ||
        parsed.skinId === 'cherry'
          ? parsed.skinId
          : 'steve',
      defaultDifficulty:
        parsed.defaultDifficulty === 'peaceful' ||
        parsed.defaultDifficulty === 'easy' ||
        parsed.defaultDifficulty === 'hard'
          ? parsed.defaultDifficulty
          : 'normal',
    };
  } catch {
    return { language: 'en', skinId: 'steve', defaultDifficulty: 'normal' };
  }
}

export function saveAppSettings(next: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures
  }
}

const DICT = {
  en: {
    play: 'Play',
    singleplayer: 'Singleplayer',
    multiplayer: 'Multiplayer',
    hostServer: 'Host Server',
    settings: 'Settings',
    controls: 'Controls',
    credits: 'Credits',
    language: 'Language',
    difficulty: 'Difficulty',
    gameMode: 'Game Mode',
    survival: 'Survival',
    creative: 'Creative',
    adventure: 'Adventure',
    spectator: 'Spectator',
    peaceful: 'Peaceful',
    easy: 'Easy',
    normal: 'Normal',
    hard: 'Hard',
    resume: 'Resume Game',
    saveWorld: 'Save World',
    quit: 'Save & Quit to Title',
    respawn: 'Respawn',
    inventory: 'Inventory',
    crafting: 'Crafting',
    weather: 'Weather',
    clear: 'Clear',
    rain: 'Rain',
    snow: 'Snow',
    thunder: 'Thunder',
    skin: 'Player Skin',
    day: 'Day',
    sunrise: 'Sunrise',
    sunset: 'Sunset',
    night: 'Night',
    overworld: 'Overworld',
    nether: 'The Nether',
    theEnd: 'The End',
    exit: 'Reset Preferences',
  },
  es: {
    play: 'Jugar',
    singleplayer: 'Un Jugador',
    multiplayer: 'Multijugador',
    hostServer: 'Crear Servidor',
    settings: 'Ajustes',
    controls: 'Controles',
    credits: 'Créditos',
    language: 'Idioma',
    difficulty: 'Dificultad',
    gameMode: 'Modo de Juego',
    survival: 'Supervivencia',
    creative: 'Creativo',
    adventure: 'Aventura',
    spectator: 'Espectador',
    peaceful: 'Pacífico',
    easy: 'Fácil',
    normal: 'Normal',
    hard: 'Difícil',
    resume: 'Reanudar',
    saveWorld: 'Guardar Mundo',
    quit: 'Guardar y Salir',
    respawn: 'Reaparecer',
    inventory: 'Inventario',
    crafting: 'Fabricación',
    weather: 'Clima',
    clear: 'Despejado',
    rain: 'Lluvia',
    snow: 'Nieve',
    thunder: 'Tormenta',
    skin: 'Aspecto',
    day: 'Día',
    sunrise: 'Amanecer',
    sunset: 'Atardecer',
    night: 'Noche',
    overworld: 'Superficie',
    nether: 'El Nether',
    theEnd: 'El End',
    exit: 'Restablecer Ajustes',
  },
  fr: {
    play: 'Jouer',
    singleplayer: 'Solo',
    multiplayer: 'Multijoueur',
    hostServer: 'Héberger',
    settings: 'Paramètres',
    controls: 'Contrôles',
    credits: 'Crédits',
    language: 'Langue',
    difficulty: 'Difficulté',
    gameMode: 'Mode de Jeu',
    survival: 'Survie',
    creative: 'Créatif',
    adventure: 'Aventure',
    spectator: 'Spectateur',
    peaceful: 'Paisible',
    easy: 'Facile',
    normal: 'Normal',
    hard: 'Difficile',
    resume: 'Reprendre',
    saveWorld: 'Sauvegarder',
    quit: 'Sauvegarder et Quitter',
    respawn: 'Réapparaître',
    inventory: 'Inventaire',
    crafting: 'Artisanat',
    weather: 'Météo',
    clear: 'Clair',
    rain: 'Pluie',
    snow: 'Neige',
    thunder: 'Orage',
    skin: 'Apparence',
    day: 'Jour',
    sunrise: 'Aube',
    sunset: 'Crépuscule',
    night: 'Nuit',
    overworld: 'Surface',
    nether: 'Le Nether',
    theEnd: "L'End",
    exit: 'Réinitialiser',
  },
} as const;

export type I18nKey = keyof (typeof DICT)['en'];

export function t(key: I18nKey, lang: LanguageCode = 'en'): string {
  return DICT[lang]?.[key] ?? DICT.en[key];
}
