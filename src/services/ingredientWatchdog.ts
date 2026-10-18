/**
 * src/services/ingredientWatchdog.ts
 *
 * Flags questionable/harmful additives in a product's ingredient list
 * and explains them in plain English.
 *
 * Severity levels:
 *   "high"   — banned or restricted in some countries, or strong evidence of harm
 *   "medium" — linked to concerns in some studies, commonly debated
 *   "low"    — generally recognized as safe, but worth knowing about
 *
 * Matching strategy: Open Food Facts gives us both a free-text ingredient
 * list AND normalized "en:eXXX" additive tags. We match on both — the
 * free-text list catches named additives (e.g. "sodium benzoate") that
 * aren't always tagged, while additivesTags reliably catches E-numbers.
 */

export type Severity = 'high' | 'medium' | 'low';

export type AdditiveInfo = {
  name: string;
  severity: Severity;
  explanation: string;
};

export type Flag = AdditiveInfo & { code: string };

export type WatchdogScore = 'clean' | 'caution' | 'concern';

export type WatchdogResult = {
  flags: Flag[];
  score: WatchdogScore;
};

export const ADDITIVE_DATABASE: Record<string, AdditiveInfo> = {
  // --- Colors ---
  e102: {
    name: 'Tartrazine (Yellow 5)',
    severity: 'medium',
    explanation:
      'A synthetic yellow dye. Linked in some studies to hyperactivity in children and can trigger reactions in people with asthma or aspirin sensitivity. Banned in Norway and Austria.',
  },
  e110: {
    name: 'Sunset Yellow (Yellow 6)',
    severity: 'medium',
    explanation:
      'A synthetic dye associated with hyperactivity in children in some studies. Requires a warning label in the EU.',
  },
  e129: {
    name: 'Allura Red (Red 40)',
    severity: 'medium',
    explanation:
      'One of the most common synthetic food dyes. Some studies link it to hyperactivity in children; banned in some countries outside the US.',
  },
  e133: {
    name: 'Brilliant Blue (Blue 1)',
    severity: 'low',
    explanation:
      'A synthetic blue dye, generally considered low-risk, though some people report sensitivities.',
  },

  // --- Preservatives ---
  e211: {
    name: 'Sodium Benzoate',
    severity: 'medium',
    explanation:
      'A common preservative. Can form benzene (a carcinogen) when combined with vitamin C in soft drinks, especially under heat or light.',
  },
  e220: {
    name: 'Sulphur Dioxide',
    severity: 'medium',
    explanation:
      'A preservative used in dried fruits and wine. Can trigger asthma attacks or allergic reactions in sensitive individuals.',
  },
  e249: {
    name: 'Potassium Nitrite',
    severity: 'high',
    explanation:
      'Used to cure meats. Can form nitrosamines, which are potential carcinogens, especially when meat is cooked at high heat.',
  },
  e250: {
    name: 'Sodium Nitrite',
    severity: 'high',
    explanation:
      'Common in processed/cured meats (bacon, ham, hot dogs). Classified by the WHO as linked to increased colorectal cancer risk when consumed regularly.',
  },
  e251: {
    name: 'Sodium Nitrate',
    severity: 'high',
    explanation:
      'Similar to sodium nitrite; used in cured meats and can form potentially carcinogenic nitrosamines.',
  },

  // --- Fat / texture ---
  e320: {
    name: 'BHA (Butylated Hydroxyanisole)',
    severity: 'high',
    explanation:
      "A synthetic antioxidant/preservative. Listed by some health agencies as 'reasonably anticipated to be a human carcinogen.' Banned in parts of the EU for some uses.",
  },
  e321: {
    name: 'BHT (Butylated Hydroxytoluene)',
    severity: 'medium',
    explanation:
      'A synthetic preservative that prevents fats from going rancid. Some animal studies raise concerns about long-term effects; regulatory bodies still consider it safe at approved levels.',
  },

  // --- Sweeteners ---
  e951: {
    name: 'Aspartame',
    severity: 'medium',
    explanation:
      "An artificial sweetener. Considered safe by most regulators at typical intake levels, but classified by IARC as 'possibly carcinogenic to humans,' and some people report headaches or sensitivity.",
  },
  e950: {
    name: 'Acesulfame Potassium (Ace-K)',
    severity: 'low',
    explanation:
      'An artificial sweetener, often used alongside aspartame or sucralose. Generally recognized as safe, though long-term human studies are limited.',
  },
  e952: {
    name: 'Cyclamate',
    severity: 'medium',
    explanation:
      'An artificial sweetener banned in the US due to early (later disputed) cancer concerns in animal studies. Still used in many other countries.',
  },

  // --- Flavor enhancers ---
  e621: {
    name: 'Monosodium Glutamate (MSG)',
    severity: 'low',
    explanation:
      "A flavor enhancer. Extensively studied and generally recognized as safe, though a subset of people report headaches or flushing ('MSG symptom complex') after large doses.",
  },

  // --- Emulsifiers ---
  e433: {
    name: 'Polysorbate 80',
    severity: 'medium',
    explanation:
      'An emulsifier used to blend oil and water. Some animal studies suggest it may disrupt gut bacteria and contribute to inflammation, though human evidence is still limited.',
  },
  e407: {
    name: 'Carrageenan',
    severity: 'medium',
    explanation:
      "A thickener derived from seaweed. Some research links degraded forms to gut inflammation, though food-grade carrageenan's safety is still debated among researchers.",
  },
};

// Free-text keyword matches, for additives that OFF's ingredient parser
// often surfaces as plain words rather than a tagged E-number.
const KEYWORD_MATCHES: { keyword: string; code: string }[] = [
  { keyword: 'high fructose corn syrup', code: 'hfcs' },
  { keyword: 'partially hydrogenated', code: 'trans-fat' },
  { keyword: 'sodium benzoate', code: 'e211' },
  { keyword: 'sodium nitrite', code: 'e250' },
  { keyword: 'sodium nitrate', code: 'e251' },
  { keyword: 'bha', code: 'e320' },
  { keyword: 'bht', code: 'e321' },
  { keyword: 'aspartame', code: 'e951' },
  { keyword: 'msg', code: 'e621' },
  { keyword: 'monosodium glutamate', code: 'e621' },
  { keyword: 'carrageenan', code: 'e407' },
];

const EXTRA_ADDITIVES: Record<string, AdditiveInfo> = {
  hfcs: {
    name: 'High Fructose Corn Syrup',
    severity: 'medium',
    explanation:
      'A cheap sweetener linked in observational studies to higher rates of obesity and metabolic issues when consumed in excess. Not inherently more harmful gram-for-gram than sugar, but easy to over-consume in processed foods.',
  },
  'trans-fat': {
    name: 'Partially Hydrogenated Oil (Trans Fat)',
    severity: 'high',
    explanation:
      "Artificial trans fats raise LDL ('bad') cholesterol and lower HDL ('good') cholesterol, increasing heart disease risk. Banned or heavily restricted in the US, EU, and many other countries.",
  },
};

const FULL_DATABASE: Record<string, AdditiveInfo> = { ...ADDITIVE_DATABASE, ...EXTRA_ADDITIVES };

/**
 * Analyze a product's ingredients and additive tags.
 */
export function analyzeIngredients(
  ingredientsText: string = '',
  additivesTags: string[] = []
): WatchdogResult {
  const foundCodes = new Set<string>();

  // 1. Match normalized OFF additive tags, e.g. "en:e250" -> "e250"
  for (const tag of additivesTags) {
    const code = tag.replace(/^en:/, '').replace(/-.*$/, '');
    if (FULL_DATABASE[code]) {
      foundCodes.add(code);
    }
  }

  // 2. Match free-text keywords as a fallback / supplement
  const lowerText = (ingredientsText || '').toLowerCase();
  for (const { keyword, code } of KEYWORD_MATCHES) {
    if (lowerText.includes(keyword) && FULL_DATABASE[code]) {
      foundCodes.add(code);
    }
  }

  const flags: Flag[] = Array.from(foundCodes)
    .map((code) => ({ code, ...FULL_DATABASE[code] }))
    .sort((a, b) => severityRank(b.severity) - severityRank(a.severity));

  return { flags, score: computeScore(flags) };
}

function severityRank(severity: Severity): number {
  return { high: 3, medium: 2, low: 1 }[severity] ?? 0;
}

function computeScore(flags: Flag[]): WatchdogScore {
  if (flags.some((f) => f.severity === 'high')) return 'concern';
  if (flags.length > 0) return 'caution';
  return 'clean';
}
