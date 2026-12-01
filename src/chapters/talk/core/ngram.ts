// A tiny language model that counts which word came after the last two words (an n-gram model). Real chatbots
// replace the counting with a huge neural network, but the writing loop is the same: chances → pick → append → repeat.

/** Lower-case words and punctuation marks, in order. */
export function words(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}'-]+|[.,!?]/gu) ?? [];
}

/** Joins words back into text: punctuation stuck to the word before it, names in their original case. */
export function join(tokens: readonly string[], model?: Model): string {
  const text = tokens
    .map((w) => model?.cased.get(w) ?? w)
    .reduce((out, w) => (out === "" ? w : /^[.,!?]$/.test(w) ? out + w : `${out} ${w}`), "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface Model {
  readonly sentences: string[][];
  /** "w1 w2" → next word → count, then "w2" → …, then "" → … (all words). */
  readonly counts: Map<string, Map<string, number>>;
  readonly order: number;
  /** How each word is written in the middle of a sentence (so "são" shows as "São"). */
  readonly cased: Map<string, string>;
}

export function train(texts: readonly string[], order = 2): Model {
  const counts = new Map<string, Map<string, number>>();
  const add = (key: string, next: string) => {
    let m = counts.get(key);
    if (!m) counts.set(key, (m = new Map()));
    m.set(next, (m.get(next) ?? 0) + 1);
  };
  const sentences = texts.map(words);
  const cased = new Map<string, string>();
  for (const text of texts) {
    const original = text.match(/[\p{L}\p{N}'-]+|[.,!?]/gu) ?? [];
    original.forEach((w, i) => {
      if (i > 0 && w !== w.toLowerCase()) cased.set(w.toLowerCase(), w);
    });
  }
  for (const s of sentences) {
    for (let i = 0; i < s.length; i++) {
      add("", s[i]);
      for (let n = 1; n <= order && n <= i; n++) add(s.slice(i - n, i).join(" "), s[i]);
    }
  }
  return { sentences, counts, order, cased };
}

export interface Option {
  readonly word: string;
  readonly count: number;
  readonly p: number;
}

export interface Chances {
  /** The last words the model actually used (fewer when it never saw the longer context). */
  readonly context: string[];
  readonly options: Option[];
}

/** Chance of every word that came after the context, most likely first. */
export function chances(model: Model, text: readonly string[]): Chances {
  for (let n = Math.min(model.order, text.length); n >= 0; n--) {
    const context = text.slice(text.length - n);
    const m = model.counts.get(context.join(" "));
    if (!m) continue;
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    const options = [...m.entries()]
      .map(([word, count]) => ({ word, count, p: count / total }))
      .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
    return { context, options };
  }
  return { context: [], options: [] };
}

/** Temperature reshapes the chances: below 1 the favourite gets stronger, above 1 they even out. */
export function withTemperature(options: readonly Option[], temperature: number): Option[] {
  const weights = options.map((o) => Math.pow(o.p, 1 / temperature));
  const total = weights.reduce((a, b) => a + b, 0);
  return options.map((o, i) => ({ ...o, p: weights[i] / total }));
}

/** Picks the option where `r` (0..1) lands when the chances are laid side by side. */
export function pick(options: readonly Option[], r: number): number {
  let acc = 0;
  for (let i = 0; i < options.length; i++) {
    acc += options[i].p;
    if (r < acc) return i;
  }
  return options.length - 1;
}

export interface Step {
  readonly chances: Chances;
  /** The chances after temperature, which the pick used. */
  readonly options: Option[];
  readonly r: number;
  readonly picked: number;
}

/** Writes word by word from `start` until a full stop or `max` words. */
export function generate(model: Model, start: readonly string[], temperature: number, random: () => number, max = 16): { text: string[]; steps: Step[] } {
  const text = [...start];
  const steps: Step[] = [];
  for (let i = 0; i < max; i++) {
    const c = chances(model, text);
    if (c.options.length === 0) break;
    const options = withTemperature(c.options, temperature);
    const r = random();
    const picked = pick(options, r);
    steps.push({ chances: c, options, r, picked });
    text.push(options[picked].word);
    if (options[picked].word === ".") break;
  }
  return { text, steps };
}

/** Sentences where the context appears, with the position of the word that followed it. */
export function examples(model: Model, context: readonly string[], limit: number): { sentence: string[]; at: number }[] {
  const out: { sentence: string[]; at: number }[] = [];
  const seen = new Set<string>();
  for (const s of model.sentences) {
    for (let i = context.length; i < s.length; i++) {
      if (context.every((w, k) => s[i - context.length + k] === w)) {
        // Prefer showing different next words first.
        if (!seen.has(s[i])) {
          seen.add(s[i]);
          out.push({ sentence: s, at: i });
        }
        break;
      }
    }
    if (out.length >= limit) break;
  }
  return out;
}
