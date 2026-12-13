import type { KeyboardLayoutId, LessonDefinition, ModuleDefinition } from './types.js';

export const MODULES: ModuleDefinition[] = [
  {
    id: 1,
    title: 'Module 1 — Touches de repos',
    description: 'Apprends la position de base sur la rangée du milieu (ASDF JKLÉ) sans regarder le clavier.',
    lessons: [
      {
        id: 'm1-l1',
        moduleId: 1,
        orderInModule: 1,
        globalOrder: 1,
        title: 'Les index : F et J',
        subtitle: 'Place tes index sur les petits ergots F et J',
        focusKeys: ['f', 'j'],
        text: 'fff jjj fjf jfj ff jj fj jf fff jjj fjf jfj fff jjj fj jf ffj jjf fjj jff fjf jfj',
      },
      {
        id: 'm1-l2',
        moduleId: 1,
        orderInModule: 2,
        globalOrder: 2,
        title: 'Les majeurs : D et K',
        subtitle: 'Ajoute D (main gauche) et K (main droite)',
        focusKeys: ['d', 'k', 'f', 'j'],
        text: 'ddd kkk dkd kdk fd jk df kj ddd kkk fdk jkf djk fkd fdj kdf dkd kdk fjd kfj',
      },
      {
        id: 'm1-l3',
        moduleId: 1,
        orderInModule: 3,
        globalOrder: 3,
        title: 'Les annulaires : S et L',
        subtitle: 'Ajoute S et L en gardant tes index sur F et J',
        focusKeys: ['s', 'l', 'd', 'k', 'f', 'j'],
        text: 'sss lll sls lsl sdf jkl fds lkj sld kfl sdl fkl sss lll sdf jkl slf djk lsd',
      },
      {
        id: 'm1-l4',
        moduleId: 1,
        orderInModule: 4,
        globalOrder: 4,
        title: 'Les auriculaires : A et É',
        subtitle: 'Travaille les petits doigts sur A et É',
        focusKeys: ['a', 'é', 's', 'l', 'd', 'k', 'f', 'j'],
        text: 'aaa ééé la sa fa da las sas fada dada salsa salé salés aléa aléas la salsa salé',
        azertySubtitle: 'Travaille les petits doigts sur Q et M (et A/É)',
        azertyFocusKeys: ['a', 'é', 'q', 'm', 's', 'l', 'd', 'k', 'f', 'j'],
        azertyText: 'qqq mmm la sa ma fa dada fada salsa mama las sas la salsa mama',
      },
      {
        id: 'm1-l5',
        moduleId: 1,
        orderInModule: 5,
        globalOrder: 5,
        title: 'Extension des index : G et H',
        subtitle: 'Atteins G avec l’index gauche et H avec l’index droit',
        focusKeys: ['g', 'h', 'f', 'j', 'a', 's', 'd', 'k', 'l', 'é'],
        text: 'fgf jhj gala saga flash hall haka gag ah ha la saga gala flash haka salsa hall',
      },
      {
        id: 'm1-l6',
        moduleId: 1,
        orderInModule: 6,
        globalOrder: 6,
        title: 'Bilan rangée de repos',
        subtitle: 'Enchaîne toutes les touches de repos avec de vrais mots',
        focusKeys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'é'],
        text: 'la salsa salé la saga gala flash hall haka dada fada jasa aléa sas las gag ah ha gala flash haka',
      },
    ],
  },
  {
    id: 2,
    title: 'Module 2 — Rangée supérieure',
    description: 'Monte sur la rangée du haut tout en ramenant tes doigts sur la rangée de repos.',
    lessons: [
      {
        id: 'm2-l1',
        moduleId: 2,
        orderInModule: 1,
        globalOrder: 7,
        title: 'Majeurs en haut : E et I',
        subtitle: 'Monte les majeurs sur E et I',
        focusKeys: ['e', 'i'],
        text: 'ded kik le de sel fil aile file aide jade idée fée selle délai agile salade falaise siffle glisse',
      },
      {
        id: 'm2-l2',
        moduleId: 2,
        orderInModule: 2,
        globalOrder: 8,
        title: 'Index en haut : R et U',
        subtitle: 'Monte les index sur R et U',
        focusKeys: ['r', 'u'],
        text: 'frf juj rue dur furie fleur lueur refus allure fusée rire durer hurler fraise ruelle radis girafe huile',
      },
      {
        id: 'm2-l3',
        moduleId: 2,
        orderInModule: 3,
        globalOrder: 9,
        title: 'Index étendus : T et Z',
        subtitle: 'Atteins T (index gauche) et Z (index droit en QWERTZ)',
        focusKeys: ['t', 'z'],
        text: 'ftf jzj zeste gazelle lézard trajet tarte titre azur jazz terre tigre guitare statue lettre riz gaz',
      },
      {
        id: 'm2-l4',
        moduleId: 2,
        orderInModule: 4,
        globalOrder: 10,
        title: 'Annulaires en haut : W et O',
        subtitle: 'Monte les annulaires sur W et O',
        focusKeys: ['w', 'o'],
        text: 'sws lol kiwi watt koala trésor loto rose soleil oiseau lourd tortue étoile roi tour ours roue fort zoo',
      },
      {
        id: 'm2-l5',
        moduleId: 2,
        orderInModule: 5,
        globalOrder: 11,
        title: 'Auriculaires en haut : Q et P',
        subtitle: 'Monte les auriculaires sur Q et P',
        focusKeys: ['q', 'p'],
        text: 'aqa épé pique pirate paquet quatre équipe plage poule pluie petite porte poire poulpe parapluie tulipe flaque',
      },
      {
        id: 'm2-l6',
        moduleId: 2,
        orderInModule: 6,
        globalOrder: 12,
        title: 'Accents du haut : È et Ü',
        subtitle: 'Utilise la touche È (et Shift gauche + È pour Ü en QWERTZ)',
        focusKeys: ['è', 'ü'],
        text: 'père frère règle très près siège piège liège poète légère fière prière fougère guère grüezi',
        azertySubtitle: 'Utilise la touche È et les mots avec accent grave',
        azertyFocusKeys: ['è'],
        azertyText: 'père frère règle très près siège piège liège poète légère fière prière fougère guère élise',
      },
      {
        id: 'm2-l7',
        moduleId: 2,
        orderInModule: 7,
        globalOrder: 13,
        title: 'Bilan rangée supérieure',
        subtitle: 'Combine la rangée de repos et toute la rangée supérieure',
        focusKeys: ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'è'],
        text: 'le petit pirate regarde la grosse étoile dorée sur la plage le père et le frère filent près du phare très haut la tortue glisse sous la pluie',
      },
    ],
  },
  {
    id: 3,
    title: 'Module 3 — Rangée inférieure',
    description: 'Maîtrise la dernière rangée de lettres pour connaître tout l’alphabet.',
    lessons: [
      {
        id: 'm3-l1',
        moduleId: 3,
        orderInModule: 1,
        globalOrder: 14,
        title: 'Index en bas : V et M',
        subtitle: 'Descends les index sur V et M',
        focusKeys: ['v', 'm'],
        text: 'fvf jmj vive merveille vélo volcan pomme maison maman marmotte vampire rivière merveille',
      },
      {
        id: 'm3-l2',
        moduleId: 3,
        orderInModule: 2,
        globalOrder: 15,
        title: 'Majeurs en bas : C et ,',
        subtitle: 'Descends les majeurs sur C et la virgule',
        focusKeys: ['c', ','],
        text: 'dcd k,k cacao, caramel, cerise, école, nuage, cascade, secret, copain, glace, chocolat',
      },
      {
        id: 'm3-l3',
        moduleId: 3,
        orderInModule: 3,
        globalOrder: 16,
        title: 'Annulaires en bas : X et .',
        subtitle: 'Descends les annulaires sur X et le point',
        focusKeys: ['x', '.'],
        text: 'sxs l.l taxi. boxe. galaxie. lynx. dix. six. texte. exemple. renard roux. oiseau doux.',
      },
      {
        id: 'm3-l4',
        moduleId: 3,
        orderInModule: 4,
        globalOrder: 17,
        title: 'Auriculaires en bas : Y et -',
        subtitle: 'Descends les auriculaires sur Y (gauche en QWERTZ) et le tiret -',
        focusKeys: ['y', '-'],
        text: 'aya é-é kayak yoyo pyramide stylo rayon arc-en-ciel porte-clés cache-cache mini-bus',
      },
      {
        id: 'm3-l5',
        moduleId: 3,
        orderInModule: 5,
        globalOrder: 18,
        title: 'Index au centre : B et N',
        subtitle: 'Descends l’index gauche sur B et l’index droit sur N',
        focusKeys: ['b', 'n'],
        text: 'fbf jnj banane ballon baleine cabane nuage dragon bonbon nature robot bienvenu bonheur',
      },
      {
        id: 'm3-l6',
        moduleId: 3,
        orderInModule: 6,
        globalOrder: 19,
        title: 'Bilan alphabet complet',
        subtitle: 'Toutes les lettres minuscules sont maintenant à toi',
        focusKeys: ['v', 'm', 'c', 'x', 'y', 'b', 'n'],
        text: 'un brave lynx observe une baleine bleue qui nage calmement dans une grande baie. un joyeux kayak glisse près du volcan calme avec un kiwi et un yoyo.',
      },
    ],
  },
  {
    id: 4,
    title: 'Module 4 — Majuscules et accents',
    description: 'Applique la règle du Shift opposé et maîtrise tous les accents du français.',
    lessons: [
      {
        id: 'm4-l1',
        moduleId: 4,
        orderInModule: 1,
        globalOrder: 20,
        title: 'Majuscules main gauche (Shift droit)',
        subtitle: 'Maintiens Shift droit avec l’auriculaire droit pour les lettres de gauche',
        focusKeys: ['A', 'S', 'D', 'F', 'G', 'E', 'R', 'T', 'C', 'V', 'B'],
        text: 'Alice Fabien Arthur Emma Thomas Camille Bastien Victor Clara David Sara Gabriel',
      },
      {
        id: 'm4-l2',
        moduleId: 4,
        orderInModule: 2,
        globalOrder: 21,
        title: 'Majuscules main droite (Shift gauche)',
        subtitle: 'Maintiens Shift gauche avec l’auriculaire gauche pour les lettres de droite',
        focusKeys: ['J', 'K', 'L', 'M', 'N', 'H', 'U', 'I', 'O', 'P', 'Z'],
        text: 'Julie Lucas Hugo Manon Nathan Paul Olivier Ines Zoé Maxime Léo Henri Karine',
      },
      {
        id: 'm4-l3',
        moduleId: 4,
        orderInModule: 3,
        globalOrder: 22,
        title: 'Accents directs et cédille : é, è, à, ç',
        subtitle: 'Enchaîne les accents courants et le ç (Shift droit + 4 en QWERTZ)',
        focusKeys: ['é', 'è', 'à', 'ç'],
        text: 'école élève frère à vélo garçon leçon glaçon français façade été crème à la récréation',
      },
      {
        id: 'm4-l4',
        moduleId: 4,
        orderInModule: 4,
        globalOrder: 23,
        title: 'Accent circonflexe : ^ puis voyelle',
        subtitle: 'Tape la touche morte ^ puis la voyelle (â, ê, î, ô, û)',
        focusKeys: ['ê', 'â', 'î', 'ô', 'û'],
        text: 'forêt château île drôle flûte gâteau crêpe fantôme bûche tête fête maître boîte cône',
      },
      {
        id: 'm4-l5',
        moduleId: 4,
        orderInModule: 5,
        globalOrder: 24,
        title: 'Tréma (¨) et révision des accents',
        subtitle: 'Combine majuscules, circonflexe et tréma (Noël, maïs, canoë)',
        focusKeys: ['ë', 'ï', 'ü', 'ê', 'ç'],
        text: 'Noël approche. Zoé et Loïc partent en canoë sur la rivière près de la forêt. Le garçon mange du maïs grillé et une crêpe chaude devant le vieux château.',
      },
    ],
  },
  {
    id: 5,
    title: 'Module 5 — Ponctuation et chiffres',
    description: 'Ajoute les signes de ponctuation courants et la rangée des chiffres.',
    lessons: [
      {
        id: 'm5-l1',
        moduleId: 5,
        orderInModule: 1,
        globalOrder: 25,
        title: 'Point, virgule, apostrophe et tiret',
        subtitle: "Maîtrise . , ' et - dans de vraies phrases",
        focusKeys: ['.', ',', "'", '-'],
        text: "L'oiseau, l'écureuil et l'ours jouent à cache-cache. C'est l'heure du goûter.",
      },
      {
        id: 'm5-l2',
        moduleId: 5,
        orderInModule: 2,
        globalOrder: 26,
        title: 'Questions, exclamations et deux-points',
        subtitle: 'Découvre ? ! et : avec la règle du Shift opposé',
        focusKeys: ['?', '!', ':'],
        text: 'Bravo ! Tu vois cette étoile ? Regarde : une comète file ! Quelle chance !',
      },
      {
        id: 'm5-l3',
        moduleId: 5,
        orderInModule: 3,
        globalOrder: 27,
        title: 'Les chiffres de 0 à 9',
        subtitle: 'Tape les chiffres de la rangée supérieure sans hésiter',
        focusKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
        text: '12 34 56 78 90 10 25 48 73 96 Il y a 8 planètes, 12 mois, 24 heures et 365 jours.',
      },
      {
        id: 'm5-l4',
        moduleId: 5,
        orderInModule: 4,
        globalOrder: 28,
        title: 'Mission codée : ponctuation et chiffres',
        subtitle: 'Combine chiffres, majuscules et ponctuation',
        focusKeys: ['?', '!', ':', "'", '1', '2', '3', '5', '0'],
        text: "Décollage dans 5, 4, 3, 2, 1 : c'est parti ! Sommes-nous à 100 km de la Terre ?",
      },
    ],
  },
  {
    id: 6,
    title: 'Module 6 — Mots fréquents & Histoires',
    description: 'Gagne en vitesse et en fluidité avec les mots fréquents et des histoires captivantes.',
    lessons: [
      {
        id: 'm6-l1',
        moduleId: 6,
        orderInModule: 1,
        globalOrder: 29,
        title: 'Les mots fréquents du français',
        subtitle: 'Développe tes automatismes sur les mots de tous les jours',
        focusKeys: ['e', 's', 'a', 'i', 't', 'n', 'r'],
        text: 'le dans pour avec mais aussi comme toujours jamais encore beaucoup ensemble demain',
      },
      {
        id: 'm6-l2',
        moduleId: 6,
        orderInModule: 2,
        globalOrder: 30,
        title: 'Aventure : Le trésor de la forêt',
        subtitle: 'Une expédition pleine de mystères',
        focusKeys: ['ê', 'é', 'à', '!'],
        text: "Sous un grand chêne de la forêt, Léo découvre une vieille carte ! Elle mène à une grotte secrète remplie de cristaux bleus.",
      },
      {
        id: 'm6-l3',
        moduleId: 6,
        orderInModule: 3,
        globalOrder: 31,
        title: 'Espace : Cap sur Mars',
        subtitle: 'Embarque à bord de la fusée',
        focusKeys: ['é', 'ç', '0', '!'],
        text: "La fusée quitte la Terre à toute vitesse ! Par le hublot, on aperçoit la Lune grise et les anneaux brillants de Saturne.",
      },
      {
        id: 'm6-l4',
        moduleId: 6,
        orderInModule: 4,
        globalOrder: 32,
        title: 'Animaux : Les champions de la nature',
        subtitle: 'Records incroyables du monde animal',
        focusKeys: ['é', 'è', 'ô', ','],
        text: "Le guépard court plus vite qu'une voiture, le dauphin saute au-dessus des vagues et le caméléon change de couleur en un éclair.",
      },
      {
        id: 'm6-l5',
        moduleId: 6,
        orderInModule: 5,
        globalOrder: 33,
        title: 'Science : Le petit laboratoire',
        subtitle: 'Expériences et découvertes',
        focusKeys: ['é', 'à', '?', '!'],
        text: "Pourquoi le ciel est-il bleu ? La lumière du Soleil traverse l'air et se divise en mille rayons ! La science cache plein de secrets.",
      },
    ],
  },
];

export const ALL_LESSONS: LessonDefinition[] = MODULES.flatMap((m) => m.lessons);

export const LESSON_MAP: Record<string, LessonDefinition> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson])
);

export const FIRST_LESSON_ID = ALL_LESSONS[0].id;

export function getLessonTextForLayout(
  lesson: LessonDefinition,
  layoutId: KeyboardLayoutId
): string {
  if (layoutId === 'azerty_fr' && lesson.azertyText) {
    return lesson.azertyText;
  }
  return lesson.text;
}

export function getLessonById(lessonId: string): LessonDefinition | undefined {
  return LESSON_MAP[lessonId];
}

export function getNextLesson(lessonId: string): LessonDefinition | undefined {
  const current = LESSON_MAP[lessonId];
  if (!current) return undefined;
  return ALL_LESSONS.find((l) => l.globalOrder === current.globalOrder + 1);
}

/**
 * Curated French child-friendly word bank for dynamic targeted drills.
 */
const TARGETED_WORD_BANK: string[] = [
  'aventure', 'forêt', 'étoile', 'fusée', 'château', 'rivière', 'pirate', 'dragon',
  'tigre', 'requin', 'dauphin', 'baleine', 'renard', 'lynx', 'écureuil', 'oiseau',
  'papillon', 'tortue', 'koala', 'gazelle', 'lézard', 'caméléon', 'guépard', 'hibou',
  'planète', 'galaxie', 'comète', 'soleil', 'nuage', 'volcan', 'cascade', 'montagne',
  'cristal', 'trésor', 'boussole', 'carte', 'grotte', 'cabane', 'jardin', 'fleur',
  'pomme', 'cerise', 'banane', 'fraise', 'gâteau', 'crêpe', 'chocolat', 'caramel',
  'glace', 'miel', 'brioche', 'tarte', 'école', 'élève', 'règle', 'stylo',
  'cahier', 'livre', 'histoire', 'secret', 'énigme', 'magie', 'robot', 'laser',
  'vélo', 'kayak', 'bateau', 'train', 'avion', 'ballon', 'yoyo', 'flûte',
  'guitare', 'piano', 'rythme', 'musique', 'danse', 'salsa', 'gala', 'fête',
  'Noël', 'maïs', 'canoë', 'naïf', 'île', 'drôle', 'fantôme', 'bûche',
  'garçon', 'leçon', 'glaçon', 'français', 'façade', 'zèbre', 'azur', 'zeste',
  'kiwi', 'wagon', 'taxi', 'boxe', 'texte', 'exemple', 'quatre', 'équipe',
  'paquet', 'pique', 'père', 'frère', 'lumière', 'lièvre', 'flèche', 'rêve',
  'vitesse', 'science', 'nature', 'couleur', 'éclair', 'rayon', 'monde', 'copain',
  'bonheur', 'sourire', 'voyage', 'horizon', 'océan', 'tempête', 'brise', 'phare',
  'girafe', 'poulpe', 'tulipe', 'parapluie', 'fougère', 'cascade', 'salade', 'falaise',
  'jubile', 'jongle', 'jungle', 'joyeux', 'judo', 'jupe', 'jus', 'journal',
  'flamme', 'flaque', 'flocon', 'faucon', 'fenêtre', 'feuille', 'farine', 'forgeron',
  'Alice', 'Lucas', 'Emma', 'Léo', 'Zoé', 'Hugo', 'Clara', 'Nathan', 'Ines', 'Camille',
];

const HYPHENATED_WORDS = ['arc-en-ciel', 'porte-clés', 'cache-cache', 'mini-bus', 'après-midi', 'grand-père'];
const APOSTROPHE_PHRASES = ["l'oiseau", "l'étoile", "l'aventure", "l'océan", "l'école", "d'or", "c'est"];

/**
 * Generates a long, engaging drill string (~450 chars, plenty for a 2-minute session)
 * composed exclusively of real French words focused on the provided target characters.
 */
export function buildTargetedDrillText(targetChars: string[]): string {
  const cleanTargets = targetChars
    .filter((c) => c && c.trim().length > 0)
    .slice(0, 3);
  const effectiveTargets = cleanTargets.length > 0 ? cleanTargets : ['e', 'r', 't'];

  const lowerTargets = effectiveTargets.map((c) => c.toLowerCase());
  const hasUpperTarget = effectiveTargets.some((c) => c !== c.toLowerCase() && c === c.toUpperCase());

  // Rank real French words by how strongly they match the target characters
  const matchingWords = TARGETED_WORD_BANK.filter((word) => {
    const lw = word.toLowerCase();
    return effectiveTargets.some((t, i) =>
      hasUpperTarget && t !== lowerTargets[i] ? word.includes(t) : lw.includes(lowerTargets[i])
    );
  });

  matchingWords.sort((a, b) => {
    const score = (w: string) => {
      const lw = w.toLowerCase();
      return effectiveTargets.reduce((acc, t, i) => {
        const exactHits = w.split(t).length - 1;
        const lowerHits = lw.split(lowerTargets[i]).length - 1;
        return acc + exactHits * 2 + lowerHits;
      }, 0);
    };
    return score(b) - score(a);
  });

  const pool =
    matchingWords.length >= 12
      ? matchingWords.slice(0, 36)
      : [...matchingWords, ...TARGETED_WORD_BANK.filter((w) => !matchingWords.includes(w)).slice(0, 24)];

  // Handle punctuation / digit targets naturally with real French expressions
  const nonAlphaTargets = effectiveTargets.filter((c) => !/[a-zA-Zéèêëàâäîïôöùûüç]/.test(c));

  const chunks: string[] = [];
  let idx = 0;
  let totalLen = 0;

  while (totalLen < 420) {
    let item = pool[idx % pool.length];
    if (nonAlphaTargets.length > 0 && idx % 3 === 2) {
      const sym = nonAlphaTargets[idx % nonAlphaTargets.length];
      if (/[0-9]/.test(sym)) {
        item = `${sym}${((idx % 9) + 1)} ${item}`;
      } else if (sym === '-') {
        item = HYPHENATED_WORDS[idx % HYPHENATED_WORDS.length];
      } else if (sym === "'") {
        item = APOSTROPHE_PHRASES[idx % APOSTROPHE_PHRASES.length];
      } else if (sym === '!' || sym === '?' || sym === ':') {
        item = `${item} ${sym}`;
      } else {
        item = `${item}${sym}`;
      }
    }
    chunks.push(item);
    totalLen += item.length + 1;
    idx += 1;
  }

  return chunks.join(' ');
}
