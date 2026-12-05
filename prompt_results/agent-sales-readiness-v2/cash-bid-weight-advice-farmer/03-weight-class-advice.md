# 03 · Weight-class advice — genuine sell/wait signal per weight class?

**Verdict: PARTIAL — a real 3-class classifier, but one advice value is unreachable and no sale gate reads it** `[source-verified]`

```ts
export const WEIGHT_CLASSES = {
  cattle: { lightKg: 450, targetKg: 620, heavyKg: 800 },
  hog:    { lightKg: 90,  targetKg: 120, heavyKg: 145 },
};
export function weightClassAdvice(weightKg, species) {
  if (weightKg < cls.lightKg) return { cls: 'light',  advice: 'wait', targetKg };
  if (weightKg > cls.heavyKg) return { cls: 'heavy', advice: 'sell', targetKg };
  return { cls: 'target', advice: 'sell', targetKg };
}
```
`src/farmbench/engine/market-rhythm.ts:34-45,155-167`.

- **Not a constant:** three classes with genuinely different advice at the
  light boundary (`wait` below lightKg). Thresholds match lat
  (`lat.md/events-markets.md:55`: cattle 450/620/800, hog 90/120/145) `[historical]`.
- **`'finish'` is dead (F-03):** the interface promises
  `advice: 'wait' | 'sell' | 'finish'` (:41-45) but no branch returns `'finish'`.
  The meaningful middle signal — "keep feeding toward target" — collapses into
  `'sell'`, identical to the heavy class. An agent cannot distinguish
  "at target, sell now" from "over target, sell urgently".
- **No live sale caller:** grep `WEIGHT_CLASSES|weightClassAdvice` → only the
  definition and the `manage_markets` read (`tools/registry/market-rhythm.ts:93`).
  Livestock sale readiness uses unrelated state: processor weight bounds from
  the animal catalog (`processorWeightBounds`, `tools/registry/markets.ts:1457-1461`),
  cull class (`cullClassForHerd`, :1281-1297), welfare/condition grades (:1369-1400).
  The advice therefore cannot gate, price, or even annotate a real livestock sale.
- **Input is caller-typed:** `weightKg` comes from tool args
  (`market-rhythm.ts:83`), not from `herd.avgWeightKg` — a wrong/self-serving
  weight yields confidently wrong advice; nothing validates it against state.

## Fix pointer

F-03: return `'finish'` for the band between light and target (reserve `'sell'`
for ≥target), and F-02: bind to `herdId` → persisted `avgWeightKg`.
