// BM25: the classic keyword ranking used by search engines for decades.
// It only sees words. A document that says "engine won't crank" shares no word with "car won't start".

const STOPWORDS = new Set(
  (
    // English
    "a an and are as at be but by can do does for from has have how i if in into is it its my no not of on or so " +
    "that the their them then there these they this to was we what when where which who why will with you your " +
    "won't don't doesn't isn't can't i'm " +
    // Portuguese (accents already stripped)
    "o os as um uma uns umas de do da dos das em no na nos nas num numa nuns numas dum duma pelo pela pelos pelas " +
    "por para com sem que e ou se ao aos mais menos " +
    "muito como qual quais quando onde porque meu minha meus minhas seu sua seus suas eu voce ele ela eles elas " +
    "isso isto esse essa este esta nao sim ja so foi ser ter tem sao ha"
  ).split(" "),
);

/** Lowercase, strip accents, split on anything that is not a letter, digit or apostrophe, drop stopwords. */
export function tokenize(text: string): string[] {
  const plain = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’]/g, "'");
  const words = plain.match(/[a-z0-9']+/g) ?? [];
  return words.map((w) => w.replace(/^'+|'+$/g, "")).filter((w) => w.length > 0 && !STOPWORDS.has(w));
}

export interface Bm25Index {
  readonly docs: string[][];
  readonly docFreq: Map<string, number>;
  readonly avgLength: number;
  readonly k1: number;
  readonly b: number;
}

export function buildBm25(texts: readonly string[], k1 = 1.2, b = 0.75): Bm25Index {
  const docs = texts.map(tokenize);
  const docFreq = new Map<string, number>();
  for (const doc of docs) {
    for (const term of new Set(doc)) docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
  }
  const avgLength = docs.reduce((s, d) => s + d.length, 0) / Math.max(1, docs.length);
  return { docs, docFreq, avgLength, k1, b };
}

/** Rare words are worth more than common ones. */
export function idf(index: Bm25Index, term: string): number {
  const n = index.docs.length;
  const df = index.docFreq.get(term) ?? 0;
  return Math.log(1 + (n - df + 0.5) / (df + 0.5));
}

export interface Bm25Hit {
  readonly score: number;
  /** Query words found in the document. */
  readonly matched: string[];
}

export function scoreBm25(index: Bm25Index, query: string): Bm25Hit[] {
  const terms = [...new Set(tokenize(query))];
  return index.docs.map((doc) => {
    let score = 0;
    const matched: string[] = [];
    for (const term of terms) {
      const tf = doc.filter((t) => t === term).length;
      if (tf === 0) continue;
      matched.push(term);
      const lengthNorm = 1 - index.b + index.b * (doc.length / index.avgLength);
      score += idf(index, term) * ((tf * (index.k1 + 1)) / (tf + index.k1 * lengthNorm));
    }
    return { score, matched };
  });
}
