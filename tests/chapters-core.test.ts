import { describe, expect, it } from "vitest";
import { rng } from "../src/shared/random.ts";
import { cloneNet, correct, createNet, loss, makeData, trainStep } from "../src/chapters/learn/core/network.ts";
import { chances, generate, train as trainWords, withTemperature, words } from "../src/chapters/talk/core/ngram.ts";
import { CORPUS, LIMIT_START } from "../src/chapters/talk/corpus.ts";
import { bestGuess, generate as draw, noiseImage, signalLeft, type Picture } from "../src/chapters/create/core/diffusion.ts";
import {
  accuracy,
  chances as shapeChances,
  convolve,
  drawShape,
  features,
  GRID,
  KERNELS,
  makeExamples,
  pool,
  POOLED,
  rasterize,
  SHAPES,
  softmax,
  train as trainVision,
} from "../src/chapters/see/core/vision.ts";

describe("learn: tiny neural network", () => {
  it("training lowers the loss and gets every dot of the circle right (the numbers the chapter shows)", () => {
    const data = makeData("circle", 60, rng(7));
    const net = createNet(8, rng(11));
    const before = { loss: loss(net, data), right: correct(net, data) };
    const trained = cloneNet(net);
    for (let i = 0; i < 1000; i++) trainStep(trained, data, 0.5);
    expect(loss(trained, data)).toBeLessThan(before.loss);
    expect([before.right, correct(trained, data), data.length]).toEqual([40, 120, 120]);
  });

  it("one neuron can only draw a straight border, so it can't get the circle right", () => {
    const data = makeData("circle", 60, rng(7));
    const net = createNet(1, rng(11));
    for (let i = 0; i < 1000; i++) trainStep(net, data, 0.5);
    expect(correct(net, data)).toBe(82);
  });
});

describe("talk: next-word model", () => {
  const model = trainWords(CORPUS.en);

  it("reads 46 sentences in each language", () => {
    expect([CORPUS.en.length, CORPUS.pt.length]).toEqual([46, 46]);
  });

  it("counts what followed the last words in its sentences", () => {
    const c = chances(model, words(LIMIT_START.text.en));
    expect(c.context).toEqual(["brazil", "is"]);
    expect(c.options.map((o) => [o.word, o.count])).toEqual([
      ["são", 2],
      ["brasília", 1],
    ]);
    expect(c.options.reduce((s, o) => s + o.p, 0)).toBeCloseTo(1);
  });

  it("confidently makes up the wrong capital with the seed the chapter uses", () => {
    const run = generate(model, words(LIMIT_START.text.en), 1, rng(1));
    expect(run.text).toContain("são");
  });

  it("temperature keeps chances summing to 1, sharpens when low and flattens when high", () => {
    const options = chances(model, words("The cat")).options;
    const cold = withTemperature(options, 0.3);
    const hot = withTemperature(options, 2.5);
    expect(cold.reduce((s, o) => s + o.p, 0)).toBeCloseTo(1);
    expect(hot.reduce((s, o) => s + o.p, 0)).toBeCloseTo(1);
    expect(cold[0].p).toBeGreaterThan(options[0].p);
    expect(hot[0].p).toBeLessThan(options[0].p);
  });

  it("stops at the end of a sentence", () => {
    const run = generate(model, words("The rain"), 1, rng(1));
    expect(run.text[run.text.length - 1]).toBe(".");
  });
});

describe("create: diffusion", () => {
  // Three flat "pictures" of 12 values each: different enough to tell apart under light noise.
  const pictures: Picture[] = [-0.8, 0, 0.8].map((v, k) => ({ label: `p${k}`, pixels: new Float32Array(12).fill(v) }));

  it("the schedule goes from clean to pure noise without ever going back", () => {
    expect(signalLeft(0, 40)).toBe(1);
    expect(signalLeft(40, 40)).toBeLessThan(0.001);
    for (let t = 1; t <= 40; t++) expect(signalLeft(t, 40)).toBeLessThanOrEqual(signalLeft(t - 1, 40));
  });

  it("the best guess weights add up to 1 and favour the picture under light noise", () => {
    const kept = 0.9;
    const x = pictures[2].pixels.map((v, i) => Math.sqrt(kept) * v + Math.sqrt(1 - kept) * 0.1 * (i % 3));
    const { weights } = bestGuess(x, kept, pictures);
    expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(weights.indexOf(Math.max(...weights))).toBe(2);
  });

  it("sampling turns pure noise into one of the known pictures", () => {
    const frames = draw(noiseImage(12, rng(5)), pictures, 40);
    expect(frames).toHaveLength(41);
    const end = frames[frames.length - 1].x;
    const distances = pictures.map((p) => p.pixels.reduce((s, v, i) => s + (v - end[i]) ** 2, 0));
    expect(Math.min(...distances)).toBeLessThan(1e-3);
  });
});

describe("see: shape classifier", () => {
  it("a vertical window lights up on a vertical stroke and not on a horizontal one", () => {
    const vertical = rasterize([[[14, 4], [14, 24]]]);
    const horizontal = rasterize([[[4, 14], [24, 14]]]);
    const v = KERNELS.find((k) => k.id === "vertical")!;
    const total = (m: Float32Array) => m.reduce((a, b) => a + b, 0);
    expect(Math.max(...convolve(vertical, v))).toBeGreaterThan(0.9);
    // Only the two ends of a horizontal stroke look a little vertical.
    expect(total(convolve(horizontal, v))).toBeLessThan(total(convolve(vertical, v)) / 5);
  });

  it("pooling keeps the strongest value of each block", () => {
    const map = new Float32Array(GRID * GRID);
    map[GRID * 5 + 6] = 0.7; // row 5, column 6 → block (1, 1)
    const pooled = pool(map);
    expect(pooled).toHaveLength(POOLED * POOLED);
    expect(pooled[POOLED + 1]).toBeCloseTo(0.7);
    expect(pooled.reduce((a, b) => a + b, 0)).toBeCloseTo(0.7);
  });

  it("softmax turns scores into chances that add up to 1", () => {
    const p = softmax([2, 1, -1]);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(p[0]).toBeGreaterThan(p[1]);
  });

  // The same training run as the chapter: 600 shapes, 150 held out.
  const model = trainVision(makeExamples(200, rng(1)), 100, 1);

  it("gets every one of the 150 drawings it never saw right", () => {
    expect(accuracy(model, makeExamples(50, rng(2)))).toBe(1);
  });

  it("calls the star (a shape it never saw) a triangle, 96% sure", () => {
    const p = shapeChances(model, features(drawShape("star", rng(4))));
    expect(SHAPES[p.indexOf(Math.max(...p))]).toBe("triangle");
    expect(Math.round(Math.max(...p) * 100)).toBe(96);
  });

  it("features are the four pooled maps", () => {
    expect(features(drawShape("circle", rng(3)))).toHaveLength(KERNELS.length * POOLED * POOLED);
  });
});
