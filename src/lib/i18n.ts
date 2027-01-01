import type { Difficulty, Language } from '../types/game';

export const LANGUAGE_OPTIONS: Array<{ id: Language; label: string; short: string }> = [
  { id: 'fr', label: 'Français', short: 'FR' },
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'nl', label: 'Nederlands', short: 'NL' },
];

export const LOCALE_BY_LANG: Record<Language, string> = {
  fr: 'fr-FR',
  en: 'en-US',
  nl: 'nl-NL',
};

export interface Translations {
  // Common
  backToMenu: string;
  backToMenuShort: string;
  cancel: string;
  close: string;
  delete: string;
  reset: string;
  clearAll: string;
  import: string;
  export: string;
  save: string;
  play: string;
  menu: string;
  muteSfx: string;
  unmuteSfx: string;
  soundOnTitle: string;
  soundOffTitle: string;
  settings: string;
  notesWord: (count: number) => string;
  starsLabel: (count: number) => string;
  fileSizeUnits: { b: string; kb: string; mb: string };
  defaultNewChartTitle: string;
  defaultImportedChartTitle: string;
  defaultUntitledChartTitle: string;
  defaultQuickChartTitle: (label: string) => string;

  // Navigation / Tabs
  navModesAria: string;
  tabMaps: string;
  tabQuickPlay: string;

  // Main Menu
  menuSubtitle: string;
  menuPlay: string;
  menuModesMaps: string;
  menuEditor: string;
  menuSettings: string;
  menuKeyEnter: string;
  menuKeyHoldEnter: string;
  menuKeyEscape: string;
  menuHintPlay: string;
  menuHintNotes: string;
  menuHintHold: string;
  menuHintPause: string;

  // Difficulty
  difficulties: Record<Difficulty, { label: string; tag: string; description: string }>;

  // Quick Play
  quickPlaySubtitle: (layout: string) => string;
  keyboardLayoutAria: string;
  difficultyAria: string;
  approachSuffix: string;
  quickPlayRecord: (score: string, accuracy: string, grade: string) => string;
  quickPlayHint: string;
  openMapSelect: string;

  // Maps / Custom Library
  sourceLocalCreation: string;
  sourceImportedMap: string;
  sourceSavedShort: string;
  sourceImportedShort: string;
  durationPrefix: string;
  approachPrefix: string;
  personalBest: string;
  audioIncluded: string;
  noAudio: string;
  noRecordYet: string;
  keyboardLabel: string;
  audioTrackLabel: string;
  noExternalTrack: string;
  changeAudio: string;
  loadAudio: string;
  removeAudioAria: string;
  libraryCount: (count: number) => string;
  importJson: string;
  searchMapPlaceholder: string;
  sortMapsAria: string;
  sortStars: string;
  sortTitle: string;
  sortNotes: string;
  sortDuration: string;
  emptyLibrary: string;
  noSearchResults: (q: string) => string;
  newProject: string;
  random: string;
  exportMapAria: (title: string) => string;
  exportWithAudioTitle: string;
  exportOnlyTitle: string;
  editMapAria: (title: string) => string;
  editTitle: string;
  deleteMapAria: (title: string) => string;
  playMapAria: (title: string) => string;

  // Game Session
  score: string;
  combo: string;
  accuracy: string;
  changeLayoutTitle: string;
  pauseAria: string;
  pauseTitle: string;
  canvasGameAria: string;
  loadingAudio: string;
  getReady: (seconds: string) => string;
  judgePerfect: string;
  judgeGood: string;
  judgeMiss: string;
  judgeReleased: string;

  // Pause Modal
  pauseHeading: string;
  pauseSubtitle: string;
  resume: string;
  restart: string;
  backToEditor: string;
  quitSession: string;

  // Results Modal
  resultsHeading: string;
  newRecordSuffix: string;
  gradeAria: (grade: string) => string;
  maxCombo: string;
  replay: string;

  // Toast Container
  dismissToastAria: string;

  // Settings Modal
  closeSettingsAria: string;
  closeEscTitle: string;
  settingsSectionsAria: string;
  settingsTabGeneral: string;
  settingsTabData: string;
  settingsTabGuide: string;
  appearanceSection: string;
  languageLabel: string;
  languageDesc: string;
  darkThemeLabel: string;
  darkThemeDesc: string;
  darkThemeAria: string;
  wallpaperLabel: string;
  wallpaperEmptyDesc: string;
  wallpaperChange: string;
  wallpaperImport: string;
  wallpaperDeleteAria: string;
  opacityLabel: string;
  blurLabel: string;
  audioGameSection: string;
  keyboardLayoutLabel: string;
  keyboardLayoutDesc: string;
  sfxLabel: string;
  sfxDesc: string;
  sfxAria: string;
  sfxVolumeLabel: string;
  metronomeLabel: string;
  metronomeDesc: string;
  metronomeAria: string;
  tempoLabel: string;
  lightGuideLabel: string;
  lightGuideDesc: string;
  lightGuideAria: string;
  audioOffsetLabel: string;
  audioOffsetDesc: string;
  appSection: string;
  installAppTitle: string;
  appInstalledDesc: string;
  appInstallableDesc: string;
  appIosDesc: string;
  appFallbackDesc: string;
  installBtn: string;
  installIosBtn: string;
  iosHintStep1Pre: string;
  iosHintStep1Bold: string;
  iosHintStep1Post: string;
  iosHintStep2Pre: string;
  iosHintStep2Bold: string;
  iosHintStep2Post: string;
  localStorageSection: string;
  bestScoresLabel: string;
  bestScoresCount: (count: number) => string;
  wallpaperDataLabel: string;
  noSavedImage: string;
  resetAllDataLabel: string;
  resetAllDataDesc: string;
  timingWindowsHeading: string;
  timingWindowsDesc: string;
  perfectRule: string;
  goodRule: string;
  missRule: string;
  holdRule: string;
  shortcutsHeading: string;
  shortcuts: Array<[string, string]>;
  jsonFormatHeading: string;

  // Editor View
  editorTitleLabel: string;
  editorTitlePlaceholder: string;
  editorTitleAria: string;
  editorApproachLabel: string;
  editorApproachAria: string;
  editorStarsTitle: string;
  editorSettingsBtn: string;
  editorSettingsTitle: string;
  editorNewShort: string;
  editorNewTitle: string;
  editorImportTitle: string;
  editorExporting: string;
  editorSaveTitle: string;
  editorTestBtn: string;
  editorTestTitle: string;
  editorCanvasAria: string;
  editorHintPre: string;
  editorHintBold: string;
  editorHintPost: string;
  editorPlacedNotes: string;
  editorHoldDurationLabel: string;
  editorEmptyNotes: string;
  editorNoteKeyAria: (time: string) => string;
  editorNoteKeyTitle: string;
  editorDeleteNoteAria: (key: string) => string;
  editorDeleteNoteTitle: string;
  editorPlayAria: string;
  editorPauseAria: string;
  editorPlayTitle: string;
  editorPauseTitle: string;
  editorSpeedTitle: string;
  editorLoadAudioTitle: string;
  editorRemoveAudioAria: string;
  editorLastNotePrefix: string;
  editorBottomHint: string;
  editorTimelineAria: string;
  editorKeyPoolAria: string;
  editorUndoAria: string;
  editorTapBtn: string;
  editorTapHoldActive: string;
  editorTapTitle: string;
  editorMapSettingsTitle: string;
  editorSongNameLabel: string;
  editorSongNamePlaceholder: string;
  editorArtistLabel: string;
  editorArtistPlaceholder: string;
  editorDifficultyLabel: string;
  editorDifficultyAria: string;
  editorStarTooltip: (n: number) => string;
  editorApproachTimeLabel: string;
  editorNoteDeletedToast: string;
  editorClearedToast: string;
  editorNewProjectToast: string;
  editorClearAllTitle: string;
  editorClearAllMsg: string;
  editorNewProjectTitle: string;
  editorNewProjectMsg: string;

  // App toasts & confirm dialogs
  toastWallpaperUpdated: string;
  toastWallpaperError: string;
  toastWallpaperDeleted: string;
  confirmResetScoresTitle: string;
  confirmResetScoresMsg: string;
  toastScoresReset: string;
  confirmResetAllTitle: string;
  confirmResetAllMsg: string;
  toastAllReset: string;
  toastAudioLoaded: (name: string) => string;
  toastImportValidJsonFirst: string;
  toastNoNotesInChart: string;
  toastLoadedInEditor: (title: string) => string;
  toastNewProjectOpened: string;
  confirmNewProjectTitle: string;
  confirmNewProjectMsg: string;
  toastPlaceOneNoteToSave: string;
  toastSavedWithAudio: (title: string) => string;
  toastSavedChart: (title: string) => string;
  confirmDeleteMapTitle: (title: string) => string;
  confirmDeleteMapMsg: string;
  toastMapDeleted: string;
  toastPlaceOneNoteToTest: string;
  toastImportedWithAudio: (count: number) => string;
  toastImportedAudioUnreadable: (count: number) => string;
  toastImportedChart: (count: number) => string;
  toastJsonReadError: string;
  toastExportedWithAudio: (title: string) => string;
  toastExportedChart: (title: string) => string;
  toastExportedWithAudioJson: string;
  toastExportedJson: string;
  toastExportError: string;

  // Chart validation errors
  chartErrInvalidJson: string;
  chartErrUnrecognizedFormat: string;
  chartErrNoValidNotes: string;
}

const FR: Translations = {
  backToMenu: 'Menu principal',
  backToMenuShort: 'Menu',
  cancel: 'Annuler',
  close: 'Fermer',
  delete: 'Supprimer',
  reset: 'Réinitialiser',
  clearAll: 'Tout effacer',
  import: 'Importer',
  export: 'Exporter',
  save: 'Enregistrer',
  play: 'Jouer',
  menu: 'Menu',
  muteSfx: 'Couper les sons',
  unmuteSfx: 'Activer les sons',
  soundOnTitle: 'Son activé',
  soundOffTitle: 'Son coupé',
  settings: 'Paramètres',
  notesWord: (n) => (n > 1 ? 'notes' : 'note'),
  starsLabel: (n) => `${n} / 5 étoiles`,
  fileSizeUnits: { b: 'o', kb: 'Ko', mb: 'Mo' },
  defaultNewChartTitle: 'Nouvelle carte',
  defaultImportedChartTitle: 'Carte importée',
  defaultUntitledChartTitle: 'Carte sans titre',
  defaultQuickChartTitle: (label) => `Partie rapide · ${label}`,

  navModesAria: 'Modes et cartes',
  tabMaps: 'Cartes',
  tabQuickPlay: 'Partie rapide',

  menuSubtitle: 'Jeu de rythme au clavier',
  menuPlay: 'Jouer',
  menuModesMaps: 'Modes / Cartes',
  menuEditor: 'Éditeur de carte',
  menuSettings: 'Paramètres',
  menuKeyEnter: 'Entrée',
  menuKeyHoldEnter: 'Maint. Entrée',
  menuKeyEscape: 'Échap',
  menuHintPlay: 'Jouer',
  menuHintNotes: 'Notes',
  menuHintHold: 'Hold',
  menuHintPause: 'Pause',

  difficulties: {
    facile: { label: 'Facile', tag: 'Détente', description: 'Approche lente, lettres variées' },
    normal: { label: 'Normal', tag: 'Standard', description: 'Rythme soutenu, alphabet complet' },
    difficile: { label: 'Difficile', tag: 'Intense', description: 'Approche rapide, alphabet varié' },
  },

  quickPlaySubtitle: (layout) => `Sessions rythmées de 45 s sur clavier ${layout}.`,
  keyboardLayoutAria: 'Disposition clavier',
  difficultyAria: 'Niveau de difficulté',
  approachSuffix: 'approche',
  quickPlayRecord: (score, accuracy, grade) =>
    `Record : ${score} pts · ${accuracy}% · Grade ${grade}`,
  quickPlayHint: 'Parfait ±80 ms · Bien ±180 ms · Échap pour mettre en pause',
  openMapSelect: 'Ouvrir la sélection de cartes',

  sourceLocalCreation: 'Création locale',
  sourceImportedMap: 'Carte importée',
  sourceSavedShort: 'Enregistrée',
  sourceImportedShort: 'Importée',
  durationPrefix: 'Durée',
  approachPrefix: 'Approche',
  personalBest: 'Record personnel',
  audioIncluded: 'Audio inclus',
  noAudio: 'Sans audio',
  noRecordYet: 'Aucun record sur cette carte pour le moment.',
  keyboardLabel: 'Clavier',
  audioTrackLabel: 'Piste audio',
  noExternalTrack: 'Aucune piste externe',
  changeAudio: 'Changer',
  loadAudio: 'Charger',
  removeAudioAria: 'Retirer la piste audio',
  libraryCount: (n) => `${n} ${n > 1 ? 'cartes' : 'carte'} dans la bibliothèque`,
  importJson: 'Importer un JSON',
  searchMapPlaceholder: 'Rechercher une carte…',
  sortMapsAria: 'Trier les cartes',
  sortStars: 'Étoiles',
  sortTitle: 'Titre',
  sortNotes: 'Notes',
  sortDuration: 'Durée',
  emptyLibrary:
    'Aucune carte disponible pour le moment. Importez un fichier JSON ou créez une carte dans l’éditeur.',
  noSearchResults: (q) => `Aucune carte ne correspond à « ${q} ».`,
  newProject: 'Nouveau projet',
  random: 'Aléatoire',
  exportMapAria: (title) => `Exporter ${title}`,
  exportWithAudioTitle: 'Exporter la carte avec sa musique',
  exportOnlyTitle: 'Exporter la carte',
  editMapAria: (title) => `Ouvrir ${title} dans l’éditeur`,
  editTitle: 'Éditer',
  deleteMapAria: (title) => `Supprimer ${title}`,
  playMapAria: (title) => `Jouer ${title}`,

  score: 'Score',
  combo: 'Combo',
  accuracy: 'Précision',
  changeLayoutTitle: 'Changer la disposition clavier',
  pauseAria: 'Mettre en pause',
  pauseTitle: 'Pause (Échap)',
  canvasGameAria: 'Zone de jeu Dancing Dove',
  loadingAudio: 'Chargement de la piste audio…',
  getReady: (s) => `Préparez-vous · ${s} s`,
  judgePerfect: 'Parfait',
  judgeGood: 'Bien',
  judgeMiss: 'Raté',
  judgeReleased: 'Relâché',

  pauseHeading: 'Session en pause',
  pauseSubtitle: 'Appuyez sur Échap pour reprendre immédiatement.',
  resume: 'Reprendre',
  restart: 'Recommencer',
  backToEditor: 'Retour à l’éditeur',
  quitSession: 'Quitter la session',

  resultsHeading: 'Session terminée',
  newRecordSuffix: ' · Nouveau record',
  gradeAria: (g) => `Note ${g}`,
  maxCombo: 'Combo max',
  replay: 'Rejouer',

  dismissToastAria: 'Fermer la notification',

  closeSettingsAria: 'Fermer les paramètres',
  closeEscTitle: 'Fermer (Échap)',
  settingsSectionsAria: 'Sections des paramètres',
  settingsTabGeneral: 'Général',
  settingsTabData: 'Données',
  settingsTabGuide: 'Guide',
  appearanceSection: 'Apparence',
  languageLabel: 'Langue',
  languageDesc: 'Langue d’affichage de l’interface du jeu.',
  darkThemeLabel: 'Thème sombre',
  darkThemeDesc: 'Basculer entre les palettes sombre (#0B0F17) et claire (#F3F6FA).',
  darkThemeAria: 'Activer le thème sombre',
  wallpaperLabel: 'Fond d’écran personnalisé',
  wallpaperEmptyDesc: 'Image ou GIF stocké localement dans IndexedDB.',
  wallpaperChange: 'Changer',
  wallpaperImport: 'Importer',
  wallpaperDeleteAria: 'Supprimer le fond d’écran',
  opacityLabel: 'Opacité',
  blurLabel: 'Flou',
  audioGameSection: 'Audio et jeu',
  keyboardLayoutLabel: 'Disposition clavier',
  keyboardLayoutDesc: 'Agencement affiché dans la vue Clavier (AZERTY ou QWERTY).',
  sfxLabel: 'Effets sonores',
  sfxDesc: 'Clics de frappe et signal d’erreur synthétisés via Web Audio.',
  sfxAria: 'Activer les effets sonores',
  sfxVolumeLabel: 'Volume des effets',
  metronomeLabel: 'Métronome',
  metronomeDesc: 'Impulsion rythmique régulière pendant les parties sans audio.',
  metronomeAria: 'Activer le métronome',
  tempoLabel: 'Tempo',
  lightGuideLabel: 'Guide de lumière',
  lightGuideDesc: 'Une lueur fluide relie chaque lettre à la suivante pour guider le regard.',
  lightGuideAria: 'Afficher le guide de lumière',
  audioOffsetLabel: 'Compensation audio',
  audioOffsetDesc: 'Décale l’évaluation des notes pour les casques sans fil.',
  appSection: 'Application',
  installAppTitle: 'Installer Dancing Dove',
  appInstalledDesc: 'Déjà installée en mode autonome sur cet appareil.',
  appInstallableDesc: 'Ajoutez le jeu à votre écran d’accueil pour un accès hors ligne.',
  appIosDesc: 'Disponible via le menu Partager de Safari.',
  appFallbackDesc: 'Installation disponible sur les navigateurs compatibles PWA.',
  installBtn: 'Installer',
  installIosBtn: 'Installer sur iOS',
  iosHintStep1Pre: '1. Touchez le bouton ',
  iosHintStep1Bold: 'Partager',
  iosHintStep1Post: ' dans la barre Safari.',
  iosHintStep2Pre: '2. Faites défiler puis sélectionnez ',
  iosHintStep2Bold: 'Sur l’écran d’accueil',
  iosHintStep2Post: '.',
  localStorageSection: 'Stockage local',
  bestScoresLabel: 'Meilleurs scores',
  bestScoresCount: (n) => (n > 1 ? 'records enregistrés' : 'record enregistré') + ' localement.',
  wallpaperDataLabel: 'Fond d’écran',
  noSavedImage: 'Aucune image enregistrée.',
  resetAllDataLabel: 'Réinitialiser toutes les données',
  resetAllDataDesc:
    'Efface les réglages, les records, le brouillon d’éditeur et le fond d’écran.',
  timingWindowsHeading: 'Fenêtres de précision',
  timingWindowsDesc:
    'Frappez la touche affichée (ou touchez-la directement sur mobile) lorsque l’anneau extérieur rejoint exactement le bord du cercle.',
  perfectRule: '≤ ±80 ms · 300 pts × multiplicateur',
  goodRule: '≤ ±180 ms · 100 pts × multiplicateur',
  missRule: '> ±180 ms, note expirée ou mauvaise touche',
  holdRule: 'Maintenez la touche jusqu’à la fin de l’anneau',
  shortcutsHeading: 'Raccourcis clavier',
  shortcuts: [
    ['A–Z', 'Frapper une note en jeu ou placer une note dans l’éditeur'],
    ['Échap', 'Mettre en pause ou fermer une fenêtre'],
    ['Ctrl/Cmd + ,', 'Ouvrir ou fermer les paramètres'],
    ['Espace', 'Lecture / Pause dans l’éditeur de carte'],
    ['Entrée (maintenir)', 'Enregistrer une note HOLD (durée mesurée) dans l’éditeur'],
    ['Retour arrière', 'Supprimer la note sélectionnée dans l’éditeur'],
  ],
  jsonFormatHeading: 'Format JSON des cartes',

  editorTitleLabel: 'Titre',
  editorTitlePlaceholder: 'Nom de la carte',
  editorTitleAria: 'Titre de la carte',
  editorApproachLabel: 'Approche',
  editorApproachAria: 'Temps d’approche en secondes',
  editorStarsTitle: 'Modifier la difficulté et le nom de la chanson',
  editorSettingsBtn: 'Réglages',
  editorSettingsTitle: 'Réglages de la carte (nom de la chanson, difficulté)',
  editorNewShort: 'Nouveau',
  editorNewTitle: 'Repartir sur une carte vierge',
  editorImportTitle: 'Importer une carte JSON',
  editorExporting: 'Export…',
  editorSaveTitle: 'Enregistrer dans la bibliothèque de cartes',
  editorTestBtn: 'Tester',
  editorTestTitle: 'Tester la carte en jeu',
  editorCanvasAria: 'Zone de placement des notes',
  editorHintPre: 'Cliquez pour placer le viseur (A–Z), ou maintenez ',
  editorHintBold: 'Entrée',
  editorHintPost: ' pour un HOLD.',
  editorPlacedNotes: 'Notes placées',
  editorHoldDurationLabel: 'Durée HOLD',
  editorEmptyNotes: 'Aucune note pour le moment. Cliquez sur la zone et pressez une lettre A–Z.',
  editorNoteKeyAria: (time) => `Touche de la note à ${time}`,
  editorNoteKeyTitle: 'Cliquer et taper A–Z pour changer la lettre',
  editorDeleteNoteAria: (key) => `Supprimer la note ${key}`,
  editorDeleteNoteTitle: 'Supprimer (Retour arrière)',
  editorPlayAria: 'Lecture',
  editorPauseAria: 'Pause',
  editorPlayTitle: 'Lecture (Espace)',
  editorPauseTitle: 'Pause (Espace)',
  editorSpeedTitle: 'Vitesse de lecture',
  editorLoadAudioTitle: 'Charger une piste audio',
  editorRemoveAudioAria: 'Retirer l’audio',
  editorLastNotePrefix: 'Note',
  editorBottomHint: 'Espace Lecture · Entrée Hold · A–Z Placer',
  editorTimelineAria: 'Ligne temporelle',
  editorKeyPoolAria: 'Touches générées',
  editorUndoAria: 'Annuler la dernière note tapée',
  editorTapBtn: 'Taper le rythme',
  editorTapHoldActive: 'HOLD en cours…',
  editorTapTitle: 'Taper en rythme (maintenez Entrée pour un HOLD)',
  editorMapSettingsTitle: 'Réglages de la carte',
  editorSongNameLabel: 'Nom de la chanson',
  editorSongNamePlaceholder: 'Ex : Stratosphere',
  editorArtistLabel: 'Artiste (optionnel)',
  editorArtistPlaceholder: 'Ex : Creo',
  editorDifficultyLabel: 'Difficulté',
  editorDifficultyAria: 'Difficulté de 1 à 5 étoiles',
  editorStarTooltip: (n) => `${n} étoile${n > 1 ? 's' : ''}`,
  editorApproachTimeLabel: 'Temps d’approche',
  editorNoteDeletedToast: 'Note supprimée.',
  editorClearedToast: 'Éditeur vidé.',
  editorNewProjectToast: 'Nouveau projet créé.',
  editorClearAllTitle: 'Effacer toutes les notes ?',
  editorClearAllMsg: 'Cette action supprimera les notes actuellement présentes dans l’éditeur.',
  editorNewProjectTitle: 'Créer un nouveau projet ?',
  editorNewProjectMsg: 'Le brouillon actuel (notes, titre et piste audio chargée) sera réinitialisé.',

  toastWallpaperUpdated: 'Fond d’écran mis à jour.',
  toastWallpaperError: 'Impossible d’enregistrer le fond d’écran.',
  toastWallpaperDeleted: 'Fond d’écran supprimé.',
  confirmResetScoresTitle: 'Réinitialiser les meilleurs scores ?',
  confirmResetScoresMsg: 'Tous vos records locaux seront définitivement supprimés.',
  toastScoresReset: 'Meilleurs scores réinitialisés.',
  confirmResetAllTitle: 'Tout réinitialiser ?',
  confirmResetAllMsg:
    'Les réglages, les meilleurs scores, le brouillon d’éditeur et le fond d’écran seront effacés.',
  toastAllReset: 'Toutes les données locales ont été effacées.',
  toastAudioLoaded: (name) => `Audio chargé : ${name}`,
  toastImportValidJsonFirst: 'Importez d’abord une carte JSON valide.',
  toastNoNotesInChart: 'Cette carte ne contient aucune note.',
  toastLoadedInEditor: (title) => `${title} chargé dans l’éditeur.`,
  toastNewProjectOpened: 'Nouveau projet ouvert dans l’éditeur.',
  confirmNewProjectTitle: 'Créer un nouveau projet ?',
  confirmNewProjectMsg:
    'Le brouillon actuel de l’éditeur (notes et piste audio chargée) sera réinitialisé.',
  toastPlaceOneNoteToSave: 'Placez au moins une note avant d’enregistrer.',
  toastSavedWithAudio: (title) => `Carte et musique enregistrées : ${title}`,
  toastSavedChart: (title) => `Carte enregistrée : ${title}`,
  confirmDeleteMapTitle: (title) => `Supprimer « ${title} » ?`,
  confirmDeleteMapMsg: 'Cette carte sera retirée de votre bibliothèque locale.',
  toastMapDeleted: 'Carte supprimée de la bibliothèque.',
  toastPlaceOneNoteToTest: 'Placez au moins une note avant de tester.',
  toastImportedWithAudio: (count) => `Carte et musique importées : ${count} notes.`,
  toastImportedAudioUnreadable: (count) => `Carte importée (${count} notes), audio illisible.`,
  toastImportedChart: (count) => `Carte importée : ${count} notes.`,
  toastJsonReadError: 'Impossible de lire ce fichier JSON.',
  toastExportedWithAudio: (title) => `Carte et musique exportées : ${title}`,
  toastExportedChart: (title) => `Carte exportée : ${title}`,
  toastExportedWithAudioJson: 'Carte et musique exportées en JSON.',
  toastExportedJson: 'Carte exportée au format JSON.',
  toastExportError: 'Impossible d’exporter cette carte.',

  chartErrInvalidJson: 'Le fichier JSON est invalide ou mal formaté.',
  chartErrUnrecognizedFormat:
    'Format non reconnu : un tableau de notes { time, x, y, key } est attendu.',
  chartErrNoValidNotes:
    'Aucune note valide trouvée (time ≥ 0, x et y entre 0 et 1, touche A–Z).',
};

const EN: Translations = {
  backToMenu: 'Main menu',
  backToMenuShort: 'Menu',
  cancel: 'Cancel',
  close: 'Close',
  delete: 'Delete',
  reset: 'Reset',
  clearAll: 'Clear all',
  import: 'Import',
  export: 'Export',
  save: 'Save',
  play: 'Play',
  menu: 'Menu',
  muteSfx: 'Mute sound',
  unmuteSfx: 'Unmute sound',
  soundOnTitle: 'Sound on',
  soundOffTitle: 'Sound muted',
  settings: 'Settings',
  notesWord: (n) => (n === 1 ? 'note' : 'notes'),
  starsLabel: (n) => `${n} / 5 stars`,
  fileSizeUnits: { b: 'B', kb: 'KB', mb: 'MB' },
  defaultNewChartTitle: 'New chart',
  defaultImportedChartTitle: 'Imported chart',
  defaultUntitledChartTitle: 'Untitled chart',
  defaultQuickChartTitle: (label) => `Quick Play · ${label}`,

  navModesAria: 'Modes and maps',
  tabMaps: 'Maps',
  tabQuickPlay: 'Quick Play',

  menuSubtitle: 'Keyboard rhythm game',
  menuPlay: 'Play',
  menuModesMaps: 'Modes / Maps',
  menuEditor: 'Chart Editor',
  menuSettings: 'Settings',
  menuKeyEnter: 'Enter',
  menuKeyHoldEnter: 'Hold Enter',
  menuKeyEscape: 'Esc',
  menuHintPlay: 'Play',
  menuHintNotes: 'Notes',
  menuHintHold: 'Hold',
  menuHintPause: 'Pause',

  difficulties: {
    facile: { label: 'Easy', tag: 'Chill', description: 'Slow approach, varied keys' },
    normal: { label: 'Normal', tag: 'Standard', description: 'Steady pace, full alphabet' },
    difficile: { label: 'Hard', tag: 'Intense', description: 'Fast approach, full alphabet' },
  },

  quickPlaySubtitle: (layout) => `45-second rhythm sessions on ${layout} keyboard.`,
  keyboardLayoutAria: 'Keyboard layout',
  difficultyAria: 'Difficulty level',
  approachSuffix: 'approach',
  quickPlayRecord: (score, accuracy, grade) =>
    `Best: ${score} pts · ${accuracy}% · Grade ${grade}`,
  quickPlayHint: 'Perfect ±80 ms · Good ±180 ms · Esc to pause',
  openMapSelect: 'Open map selection',

  sourceLocalCreation: 'Local creation',
  sourceImportedMap: 'Imported map',
  sourceSavedShort: 'Saved',
  sourceImportedShort: 'Imported',
  durationPrefix: 'Length',
  approachPrefix: 'Approach',
  personalBest: 'Personal best',
  audioIncluded: 'Audio included',
  noAudio: 'No audio',
  noRecordYet: 'No record on this map yet.',
  keyboardLabel: 'Keyboard',
  audioTrackLabel: 'Audio track',
  noExternalTrack: 'No external track',
  changeAudio: 'Change',
  loadAudio: 'Load',
  removeAudioAria: 'Remove audio track',
  libraryCount: (n) => `${n} ${n === 1 ? 'map' : 'maps'} in library`,
  importJson: 'Import JSON',
  searchMapPlaceholder: 'Search a map…',
  sortMapsAria: 'Sort maps',
  sortStars: 'Stars',
  sortTitle: 'Title',
  sortNotes: 'Notes',
  sortDuration: 'Length',
  emptyLibrary:
    'No maps available yet. Import a JSON file or create a map in the editor.',
  noSearchResults: (q) => `No maps match “${q}”.`,
  newProject: 'New project',
  random: 'Random',
  exportMapAria: (title) => `Export ${title}`,
  exportWithAudioTitle: 'Export map with its audio',
  exportOnlyTitle: 'Export map',
  editMapAria: (title) => `Open ${title} in the editor`,
  editTitle: 'Edit',
  deleteMapAria: (title) => `Delete ${title}`,
  playMapAria: (title) => `Play ${title}`,

  score: 'Score',
  combo: 'Combo',
  accuracy: 'Accuracy',
  changeLayoutTitle: 'Switch keyboard layout',
  pauseAria: 'Pause',
  pauseTitle: 'Pause (Esc)',
  canvasGameAria: 'Dancing Dove playfield',
  loadingAudio: 'Loading audio track…',
  getReady: (s) => `Get ready · ${s} s`,
  judgePerfect: 'Perfect',
  judgeGood: 'Good',
  judgeMiss: 'Miss',
  judgeReleased: 'Released',

  pauseHeading: 'Session paused',
  pauseSubtitle: 'Press Esc to resume immediately.',
  resume: 'Resume',
  restart: 'Restart',
  backToEditor: 'Back to editor',
  quitSession: 'Quit session',

  resultsHeading: 'Session complete',
  newRecordSuffix: ' · New record',
  gradeAria: (g) => `Grade ${g}`,
  maxCombo: 'Max combo',
  replay: 'Replay',

  dismissToastAria: 'Dismiss notification',

  closeSettingsAria: 'Close settings',
  closeEscTitle: 'Close (Esc)',
  settingsSectionsAria: 'Settings sections',
  settingsTabGeneral: 'General',
  settingsTabData: 'Data',
  settingsTabGuide: 'Guide',
  appearanceSection: 'Appearance',
  languageLabel: 'Language',
  languageDesc: 'Display language for the game interface.',
  darkThemeLabel: 'Dark theme',
  darkThemeDesc: 'Switch between dark (#0B0F17) and light (#F3F6FA) palettes.',
  darkThemeAria: 'Toggle dark theme',
  wallpaperLabel: 'Custom wallpaper',
  wallpaperEmptyDesc: 'Image or GIF stored locally in IndexedDB.',
  wallpaperChange: 'Change',
  wallpaperImport: 'Import',
  wallpaperDeleteAria: 'Delete wallpaper',
  opacityLabel: 'Opacity',
  blurLabel: 'Blur',
  audioGameSection: 'Audio & gameplay',
  keyboardLayoutLabel: 'Keyboard layout',
  keyboardLayoutDesc: 'Layout shown in the keyboard view (AZERTY or QWERTY).',
  sfxLabel: 'Sound effects',
  sfxDesc: 'Hit clicks and miss feedback synthesized via Web Audio.',
  sfxAria: 'Enable sound effects',
  sfxVolumeLabel: 'Effects volume',
  metronomeLabel: 'Metronome',
  metronomeDesc: 'Steady beat pulse during sessions without audio.',
  metronomeAria: 'Enable metronome',
  tempoLabel: 'Tempo',
  lightGuideLabel: 'Light guide',
  lightGuideDesc: 'A smooth glow connects each letter to the next to guide your eyes.',
  lightGuideAria: 'Show light guide',
  audioOffsetLabel: 'Audio offset',
  audioOffsetDesc: 'Shifts note timing evaluation for wireless headphones.',
  appSection: 'Application',
  installAppTitle: 'Install Dancing Dove',
  appInstalledDesc: 'Already installed as a standalone app on this device.',
  appInstallableDesc: 'Add the game to your home screen for offline access.',
  appIosDesc: 'Available via Safari’s Share menu.',
  appFallbackDesc: 'Installable on PWA-compatible browsers.',
  installBtn: 'Install',
  installIosBtn: 'Install on iOS',
  iosHintStep1Pre: '1. Tap the ',
  iosHintStep1Bold: 'Share',
  iosHintStep1Post: ' button in Safari.',
  iosHintStep2Pre: '2. Scroll down and choose ',
  iosHintStep2Bold: 'Add to Home Screen',
  iosHintStep2Post: '.',
  localStorageSection: 'Local storage',
  bestScoresLabel: 'Best scores',
  bestScoresCount: (n) => (n === 1 ? 'record saved' : 'records saved') + ' locally.',
  wallpaperDataLabel: 'Wallpaper',
  noSavedImage: 'No image saved.',
  resetAllDataLabel: 'Reset all data',
  resetAllDataDesc:
    'Clears settings, records, editor draft, and custom wallpaper.',
  timingWindowsHeading: 'Timing windows',
  timingWindowsDesc:
    'Press the displayed key (or tap it directly on mobile) right as the note hits the strike bar and the ring aligns with the circle.',
  perfectRule: '≤ ±80 ms · 300 pts × multiplier',
  goodRule: '≤ ±180 ms · 100 pts × multiplier',
  missRule: '> ±180 ms, expired note, or wrong key',
  holdRule: 'Hold the key until the ring completes',
  shortcutsHeading: 'Keyboard shortcuts',
  shortcuts: [
    ['A–Z', 'Hit a note in-game or place a note in the editor'],
    ['Esc', 'Pause or close a modal'],
    ['Ctrl/Cmd + ,', 'Open or close settings'],
    ['Space', 'Play / Pause in the chart editor'],
    ['Enter (hold)', 'Record a HOLD note (measured duration) in the editor'],
    ['Backspace', 'Delete the selected note in the editor'],
  ],
  jsonFormatHeading: 'Chart JSON format',

  editorTitleLabel: 'Title',
  editorTitlePlaceholder: 'Chart name',
  editorTitleAria: 'Chart title',
  editorApproachLabel: 'Approach',
  editorApproachAria: 'Approach time in seconds',
  editorStarsTitle: 'Edit difficulty and song title',
  editorSettingsBtn: 'Settings',
  editorSettingsTitle: 'Chart settings (song title, difficulty)',
  editorNewShort: 'New',
  editorNewTitle: 'Start from a blank chart',
  editorImportTitle: 'Import a JSON chart',
  editorExporting: 'Exporting…',
  editorSaveTitle: 'Save to map library',
  editorTestBtn: 'Test',
  editorTestTitle: 'Playtest the chart',
  editorCanvasAria: 'Note placement area',
  editorHintPre: 'Click to place the crosshair (A–Z), or hold ',
  editorHintBold: 'Enter',
  editorHintPost: ' for a HOLD.',
  editorPlacedNotes: 'Placed notes',
  editorHoldDurationLabel: 'HOLD duration',
  editorEmptyNotes: 'No notes yet. Click on the canvas and press a letter A–Z.',
  editorNoteKeyAria: (time) => `Key for note at ${time}`,
  editorNoteKeyTitle: 'Click and type A–Z to change the letter',
  editorDeleteNoteAria: (key) => `Delete note ${key}`,
  editorDeleteNoteTitle: 'Delete (Backspace)',
  editorPlayAria: 'Play',
  editorPauseAria: 'Pause',
  editorPlayTitle: 'Play (Space)',
  editorPauseTitle: 'Pause (Space)',
  editorSpeedTitle: 'Playback speed',
  editorLoadAudioTitle: 'Load an audio track',
  editorRemoveAudioAria: 'Remove audio',
  editorLastNotePrefix: 'Note',
  editorBottomHint: 'Space Play · Enter Hold · A–Z Place',
  editorTimelineAria: 'Timeline',
  editorKeyPoolAria: 'Generated keys',
  editorUndoAria: 'Undo last tapped note',
  editorTapBtn: 'Tap rhythm',
  editorTapHoldActive: 'Recording HOLD…',
  editorTapTitle: 'Tap to the beat (hold Enter for a HOLD)',
  editorMapSettingsTitle: 'Chart settings',
  editorSongNameLabel: 'Song name',
  editorSongNamePlaceholder: 'e.g. Stratosphere',
  editorArtistLabel: 'Artist (optional)',
  editorArtistPlaceholder: 'e.g. Creo',
  editorDifficultyLabel: 'Difficulty',
  editorDifficultyAria: 'Difficulty from 1 to 5 stars',
  editorStarTooltip: (n) => `${n} star${n === 1 ? '' : 's'}`,
  editorApproachTimeLabel: 'Approach time',
  editorNoteDeletedToast: 'Note deleted.',
  editorClearedToast: 'Editor cleared.',
  editorNewProjectToast: 'New project created.',
  editorClearAllTitle: 'Clear all notes?',
  editorClearAllMsg: 'This will remove all notes currently in the editor.',
  editorNewProjectTitle: 'Create a new project?',
  editorNewProjectMsg: 'The current draft (notes, title, and loaded audio) will be reset.',

  toastWallpaperUpdated: 'Wallpaper updated.',
  toastWallpaperError: 'Unable to save wallpaper.',
  toastWallpaperDeleted: 'Wallpaper deleted.',
  confirmResetScoresTitle: 'Reset best scores?',
  confirmResetScoresMsg: 'All local records will be permanently deleted.',
  toastScoresReset: 'Best scores reset.',
  confirmResetAllTitle: 'Reset all data?',
  confirmResetAllMsg: 'Settings, records, editor draft, and wallpaper will be erased.',
  toastAllReset: 'All local data has been cleared.',
  toastAudioLoaded: (name) => `Audio loaded: ${name}`,
  toastImportValidJsonFirst: 'Import a valid JSON chart first.',
  toastNoNotesInChart: 'This chart has no notes.',
  toastLoadedInEditor: (title) => `${title} loaded in editor.`,
  toastNewProjectOpened: 'New project opened in editor.',
  confirmNewProjectTitle: 'Create a new project?',
  confirmNewProjectMsg: 'The current editor draft (notes and loaded audio) will be reset.',
  toastPlaceOneNoteToSave: 'Place at least one note before saving.',
  toastSavedWithAudio: (title) => `Chart and audio saved: ${title}`,
  toastSavedChart: (title) => `Chart saved: ${title}`,
  confirmDeleteMapTitle: (title) => `Delete “${title}”?`,
  confirmDeleteMapMsg: 'This map will be removed from your local library.',
  toastMapDeleted: 'Map removed from library.',
  toastPlaceOneNoteToTest: 'Place at least one note before testing.',
  toastImportedWithAudio: (count) => `Chart and audio imported: ${count} notes.`,
  toastImportedAudioUnreadable: (count) => `Chart imported (${count} notes), audio unreadable.`,
  toastImportedChart: (count) => `Chart imported: ${count} notes.`,
  toastJsonReadError: 'Unable to read this JSON file.',
  toastExportedWithAudio: (title) => `Chart and audio exported: ${title}`,
  toastExportedChart: (title) => `Chart exported: ${title}`,
  toastExportedWithAudioJson: 'Chart and audio exported as JSON.',
  toastExportedJson: 'Chart exported as JSON.',
  toastExportError: 'Unable to export this chart.',

  chartErrInvalidJson: 'The JSON file is invalid or malformed.',
  chartErrUnrecognizedFormat:
    'Unrecognized format: expected an array of notes { time, x, y, key }.',
  chartErrNoValidNotes:
    'No valid notes found (time ≥ 0, x and y between 0 and 1, key A–Z).',
};

const NL: Translations = {
  backToMenu: 'Hoofdmenu',
  backToMenuShort: 'Menu',
  cancel: 'Annuleren',
  close: 'Sluiten',
  delete: 'Verwijderen',
  reset: 'Resetten',
  clearAll: 'Alles wissen',
  import: 'Importeren',
  export: 'Exporteren',
  save: 'Opslaan',
  play: 'Spelen',
  menu: 'Menu',
  muteSfx: 'Geluid dempen',
  unmuteSfx: 'Geluid aanzetten',
  soundOnTitle: 'Geluid aan',
  soundOffTitle: 'Geluid gedempt',
  settings: 'Instellingen',
  notesWord: (n) => (n === 1 ? 'noot' : 'noten'),
  starsLabel: (n) => `${n} / 5 sterren`,
  fileSizeUnits: { b: 'B', kb: 'KB', mb: 'MB' },
  defaultNewChartTitle: 'Nieuwe chart',
  defaultImportedChartTitle: 'Geïmporteerde chart',
  defaultUntitledChartTitle: 'Naamloze chart',
  defaultQuickChartTitle: (label) => `Snelspel · ${label}`,

  navModesAria: 'Modi en maps',
  tabMaps: 'Maps',
  tabQuickPlay: 'Snelspel',

  menuSubtitle: 'Toetsenbord-ritmespel',
  menuPlay: 'Spelen',
  menuModesMaps: 'Modi / Maps',
  menuEditor: 'Chart-editor',
  menuSettings: 'Instellingen',
  menuKeyEnter: 'Enter',
  menuKeyHoldEnter: 'Enter vasth.',
  menuKeyEscape: 'Esc',
  menuHintPlay: 'Spelen',
  menuHintNotes: 'Noten',
  menuHintHold: 'Hold',
  menuHintPause: 'Pauze',

  difficulties: {
    facile: { label: 'Makkelijk', tag: 'Relaxt', description: 'Langzame aanpak, diverse toetsen' },
    normal: { label: 'Normaal', tag: 'Standaard', description: 'Vlot tempo, volledig alfabet' },
    difficile: { label: 'Moeilijk', tag: 'Intens', description: 'Snelle aanpak, volledig alfabet' },
  },

  quickPlaySubtitle: (layout) => `Ritmesessies van 45 s op ${layout}-toetsenbord.`,
  keyboardLayoutAria: 'Toetsenbordindeling',
  difficultyAria: 'Moeilijkheidsgraad',
  approachSuffix: 'nadering',
  quickPlayRecord: (score, accuracy, grade) =>
    `Record: ${score} ptn · ${accuracy}% · Graad ${grade}`,
  quickPlayHint: 'Perfect ±80 ms · Goed ±180 ms · Esc om te pauzeren',
  openMapSelect: 'Mapselectie openen',

  sourceLocalCreation: 'Lokale creatie',
  sourceImportedMap: 'Geïmporteerde map',
  sourceSavedShort: 'Opgeslagen',
  sourceImportedShort: 'Geïmporteerd',
  durationPrefix: 'Duur',
  approachPrefix: 'Nadering',
  personalBest: 'Persoonlijk record',
  audioIncluded: 'Audio inbegrepen',
  noAudio: 'Geen audio',
  noRecordYet: 'Nog geen record voor deze map.',
  keyboardLabel: 'Toetsenbord',
  audioTrackLabel: 'Audiospoor',
  noExternalTrack: 'Geen extern spoor',
  changeAudio: 'Wijzigen',
  loadAudio: 'Laden',
  removeAudioAria: 'Audiospoor verwijderen',
  libraryCount: (n) => `${n} ${n === 1 ? 'map' : 'maps'} in bibliotheek`,
  importJson: 'JSON importeren',
  searchMapPlaceholder: 'Zoek een map…',
  sortMapsAria: 'Maps sorteren',
  sortStars: 'Sterren',
  sortTitle: 'Titel',
  sortNotes: 'Noten',
  sortDuration: 'Duur',
  emptyLibrary:
    'Nog geen maps beschikbaar. Importeer een JSON-bestand of maak een map in de editor.',
  noSearchResults: (q) => `Geen maps gevonden voor “${q}”.`,
  newProject: 'Nieuw project',
  random: 'Willekeurig',
  exportMapAria: (title) => `${title} exporteren`,
  exportWithAudioTitle: 'Map met audio exporteren',
  exportOnlyTitle: 'Map exporteren',
  editMapAria: (title) => `${title} openen in de editor`,
  editTitle: 'Bewerken',
  deleteMapAria: (title) => `${title} verwijderen`,
  playMapAria: (title) => `${title} spelen`,

  score: 'Score',
  combo: 'Combo',
  accuracy: 'Nauwkeurigheid',
  changeLayoutTitle: 'Toetsenbordindeling wisselen',
  pauseAria: 'Pauzeren',
  pauseTitle: 'Pauze (Esc)',
  canvasGameAria: 'Dancing Dove speelveld',
  loadingAudio: 'Audiospoor laden…',
  getReady: (s) => `Klaarmaken · ${s} s`,
  judgePerfect: 'Perfect',
  judgeGood: 'Goed',
  judgeMiss: 'Mis',
  judgeReleased: 'Losgelaten',

  pauseHeading: 'Sessie gepauzeerd',
  pauseSubtitle: 'Druk op Esc om meteen door te gaan.',
  resume: 'Hervatten',
  restart: 'Opnieuw',
  backToEditor: 'Terug naar editor',
  quitSession: 'Sessie stoppen',

  resultsHeading: 'Sessie voltooid',
  newRecordSuffix: ' · Nieuw record',
  gradeAria: (g) => `Graad ${g}`,
  maxCombo: 'Max combo',
  replay: 'Opnieuw spelen',

  dismissToastAria: 'Melding sluiten',

  closeSettingsAria: 'Instellingen sluiten',
  closeEscTitle: 'Sluiten (Esc)',
  settingsSectionsAria: 'Instellingensecties',
  settingsTabGeneral: 'Algemeen',
  settingsTabData: 'Gegevens',
  settingsTabGuide: 'Gids',
  appearanceSection: 'Weergave',
  languageLabel: 'Taal',
  languageDesc: 'Weergavetaal van de spelinterface.',
  darkThemeLabel: 'Donker thema',
  darkThemeDesc: 'Schakel tussen donker (#0B0F17) en licht (#F3F6FA) palet.',
  darkThemeAria: 'Donker thema inschakelen',
  wallpaperLabel: 'Aangepaste achtergrond',
  wallpaperEmptyDesc: 'Afbeelding of GIF lokaal opgeslagen in IndexedDB.',
  wallpaperChange: 'Wijzigen',
  wallpaperImport: 'Importeren',
  wallpaperDeleteAria: 'Achtergrond verwijderen',
  opacityLabel: 'Dekking',
  blurLabel: 'Vervaging',
  audioGameSection: 'Audio en spel',
  keyboardLayoutLabel: 'Toetsenbordindeling',
  keyboardLayoutDesc: 'Indeling in de toetsenbordweergave (AZERTY of QWERTY).',
  sfxLabel: 'Geluidseffecten',
  sfxDesc: 'Aanslagklikken en foutsignalen via Web Audio.',
  sfxAria: 'Geluidseffecten inschakelen',
  sfxVolumeLabel: 'Effectvolume',
  metronomeLabel: 'Metronoom',
  metronomeDesc: 'Vaste maatpuls tijdens sessies zonder audio.',
  metronomeAria: 'Metronoom inschakelen',
  tempoLabel: 'Tempo',
  lightGuideLabel: 'Lichtgids',
  lightGuideDesc: 'Een vloeiende gloed verbindt elke letter met de volgende.',
  lightGuideAria: 'Lichtgids tonen',
  audioOffsetLabel: 'Audiocompensatie',
  audioOffsetDesc: 'Verschuift de timing voor draadloze koptelefoons.',
  appSection: 'Applicatie',
  installAppTitle: 'Dancing Dove installeren',
  appInstalledDesc: 'Al geïnstalleerd als app op dit apparaat.',
  appInstallableDesc: 'Voeg het spel toe aan je startscherm voor offline gebruik.',
  appIosDesc: 'Beschikbaar via het Deel-menu in Safari.',
  appFallbackDesc: 'Te installeren op PWA-compatibele browsers.',
  installBtn: 'Installeren',
  installIosBtn: 'Installeren op iOS',
  iosHintStep1Pre: '1. Tik op ',
  iosHintStep1Bold: 'Deel',
  iosHintStep1Post: ' in de Safari-balk.',
  iosHintStep2Pre: '2. Scroll en kies ',
  iosHintStep2Bold: 'Zet op beginscherm',
  iosHintStep2Post: '.',
  localStorageSection: 'Lokale opslag',
  bestScoresLabel: 'Topscores',
  bestScoresCount: (n) => (n === 1 ? 'record lokaal' : 'records lokaal') + ' opgeslagen.',
  wallpaperDataLabel: 'Achtergrond',
  noSavedImage: 'Geen afbeelding opgeslagen.',
  resetAllDataLabel: 'Alle gegevens wissen',
  resetAllDataDesc: 'Wist instellingen, records, editorconcept en achtergrond.',
  timingWindowsHeading: 'Timingvensters',
  timingWindowsDesc:
    'Druk op de getoonde toets (of tik erop op mobiel) zodra de noot de slaglijn bereikt en de ring samenvalt met de cirkel.',
  perfectRule: '≤ ±80 ms · 300 ptn × vermenigvuldiger',
  goodRule: '≤ ±180 ms · 100 ptn × vermenigvuldiger',
  missRule: '> ±180 ms, verlopen noot of foute toets',
  holdRule: 'Houd de toets ingedrukt tot de ring klaar is',
  shortcutsHeading: 'Sneltoetsen',
  shortcuts: [
    ['A–Z', 'Raak een noot in het spel of plaats een noot in de editor'],
    ['Esc', 'Pauzeren of een venster sluiten'],
    ['Ctrl/Cmd + ,', 'Instellingen openen of sluiten'],
    ['Spatie', 'Afspelen / Pauzeren in de chart-editor'],
    ['Enter (vasthouden)', 'HOLD-noot opnemen (gemeten duur) in de editor'],
    ['Backspace', 'Geselecteerde noot verwijderen in de editor'],
  ],
  jsonFormatHeading: 'JSON-formaat voor charts',

  editorTitleLabel: 'Titel',
  editorTitlePlaceholder: 'Naam van de chart',
  editorTitleAria: 'Charttitel',
  editorApproachLabel: 'Nadering',
  editorApproachAria: 'Naderingstijd in seconden',
  editorStarsTitle: 'Moeilijkheid en titel bewerken',
  editorSettingsBtn: 'Instellingen',
  editorSettingsTitle: 'Chartinstellingen (titel, moeilijkheid)',
  editorNewShort: 'Nieuw',
  editorNewTitle: 'Begin met een lege chart',
  editorImportTitle: 'JSON-chart importeren',
  editorExporting: 'Exporteren…',
  editorSaveTitle: 'Opslaan in mapbibliotheek',
  editorTestBtn: 'Testen',
  editorTestTitle: 'Chart testen in het spel',
  editorCanvasAria: 'Plaatsingsgebied voor noten',
  editorHintPre: 'Klik om het vizier te plaatsen (A–Z), of houd ',
  editorHintBold: 'Enter',
  editorHintPost: ' ingedrukt voor een HOLD.',
  editorPlacedNotes: 'Geplaatste noten',
  editorHoldDurationLabel: 'HOLD-duur',
  editorEmptyNotes: 'Nog geen noten. Klik op het veld en druk op een letter A–Z.',
  editorNoteKeyAria: (time) => `Toets voor noot op ${time}`,
  editorNoteKeyTitle: 'Klik en typ A–Z om de letter te wijzigen',
  editorDeleteNoteAria: (key) => `Noot ${key} verwijderen`,
  editorDeleteNoteTitle: 'Verwijderen (Backspace)',
  editorPlayAria: 'Afspelen',
  editorPauseAria: 'Pauze',
  editorPlayTitle: 'Afspelen (Spatie)',
  editorPauseTitle: 'Pauze (Spatie)',
  editorSpeedTitle: 'Afspeelsnelheid',
  editorLoadAudioTitle: 'Audiospoor laden',
  editorRemoveAudioAria: 'Audio verwijderen',
  editorLastNotePrefix: 'Noot',
  editorBottomHint: 'Spatie Afspelen · Enter Hold · A–Z Plaatsen',
  editorTimelineAria: 'Tijdlijn',
  editorKeyPoolAria: 'Gegenereerde toetsen',
  editorUndoAria: 'Laatste noot ongedaan maken',
  editorTapBtn: 'Ritme tikken',
  editorTapHoldActive: 'HOLD bezig…',
  editorTapTitle: 'Tik op de maat (houd Enter vast voor HOLD)',
  editorMapSettingsTitle: 'Chartinstellingen',
  editorSongNameLabel: 'Naam van het nummer',
  editorSongNamePlaceholder: 'bijv. Stratosphere',
  editorArtistLabel: 'Artiest (optioneel)',
  editorArtistPlaceholder: 'bijv. Creo',
  editorDifficultyLabel: 'Moeilijkheid',
  editorDifficultyAria: 'Moeilijkheid van 1 tot 5 sterren',
  editorStarTooltip: (n) => `${n} ${n === 1 ? 'ster' : 'sterren'}`,
  editorApproachTimeLabel: 'Naderingstijd',
  editorNoteDeletedToast: 'Noot verwijderd.',
  editorClearedToast: 'Editor gewist.',
  editorNewProjectToast: 'Nieuw project aangemaakt.',
  editorClearAllTitle: 'Alle noten wissen?',
  editorClearAllMsg: 'Hiermee verwijder je alle noten in de editor.',
  editorNewProjectTitle: 'Nieuw project aanmaken?',
  editorNewProjectMsg: 'Het huidige concept (noten, titel en geladen audio) wordt gereset.',

  toastWallpaperUpdated: 'Achtergrond bijgewerkt.',
  toastWallpaperError: 'Kan achtergrond niet opslaan.',
  toastWallpaperDeleted: 'Achtergrond verwijderd.',
  confirmResetScoresTitle: 'Topscores resetten?',
  confirmResetScoresMsg: 'Alle lokale records worden definitief verwijderd.',
  toastScoresReset: 'Topscores gereset.',
  confirmResetAllTitle: 'Alles resetten?',
  confirmResetAllMsg: 'Instellingen, records, editorconcept en achtergrond worden gewist.',
  toastAllReset: 'Alle lokale gegevens zijn gewist.',
  toastAudioLoaded: (name) => `Audio geladen: ${name}`,
  toastImportValidJsonFirst: 'Importeer eerst een geldige JSON-chart.',
  toastNoNotesInChart: 'Deze chart bevat geen noten.',
  toastLoadedInEditor: (title) => `${title} geladen in de editor.`,
  toastNewProjectOpened: 'Nieuw project geopend in de editor.',
  confirmNewProjectTitle: 'Nieuw project aanmaken?',
  confirmNewProjectMsg: 'Het huidige concept (noten en geladen audio) wordt gereset.',
  toastPlaceOneNoteToSave: 'Plaats minstens één noot voor het opslaan.',
  toastSavedWithAudio: (title) => `Chart en audio opgeslagen: ${title}`,
  toastSavedChart: (title) => `Chart opgeslagen: ${title}`,
  confirmDeleteMapTitle: (title) => `“${title}” verwijderen?`,
  confirmDeleteMapMsg: 'Deze map wordt verwijderd uit je lokale bibliotheek.',
  toastMapDeleted: 'Map verwijderd uit bibliotheek.',
  toastPlaceOneNoteToTest: 'Plaats minstens één noot voor het testen.',
  toastImportedWithAudio: (count) => `Chart en audio geïmporteerd: ${count} noten.`,
  toastImportedAudioUnreadable: (count) => `Chart geïmporteerd (${count} noten), audio onleesbaar.`,
  toastImportedChart: (count) => `Chart geïmporteerd: ${count} noten.`,
  toastJsonReadError: 'Kan dit JSON-bestand niet lezen.',
  toastExportedWithAudio: (title) => `Chart en audio geëxporteerd: ${title}`,
  toastExportedChart: (title) => `Chart geëxporteerd: ${title}`,
  toastExportedWithAudioJson: 'Chart en audio geëxporteerd als JSON.',
  toastExportedJson: 'Chart geëxporteerd als JSON.',
  toastExportError: 'Kan deze chart niet exporteren.',

  chartErrInvalidJson: 'Het JSON-bestand is ongeldig of beschadigd.',
  chartErrUnrecognizedFormat:
    'Onbekend formaat: verwacht een array van noten { time, x, y, key }.',
  chartErrNoValidNotes:
    'Geen geldige noten gevonden (time ≥ 0, x en y tussen 0 en 1, toets A–Z).',
};

export const TRANSLATIONS: Record<Language, Translations> = {
  fr: FR,
  en: EN,
  nl: NL,
};

export function tFor(lang: Language): Translations {
  return TRANSLATIONS[lang] ?? FR;
}
