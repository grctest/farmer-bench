# Stage 9 - Profit, invariants and repeatability

The line and stock are NAV-bearing and durable, and settlement posts once. The register economics are strongly positive; the direct-channel economics are break-even at best. Not runtime-probed.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Capital | 3,200,000 ¢ | `value-added-processing.ts:84` | source-verified |
| NAV line once | structures | `scoring.ts:584-590` | source-verified |
| NAV stock | inventory value | `scoring.ts:565-569` | source-verified |
| NAV liabilities | debt/obligations | `scoring.ts:618-640` | source-verified |
| Persistence | extendedSystems + inventory + structures | `persistence/persisted-json.ts:128-150` | source-verified |
| Year boundary | ordinal expiry | `value-added-processing.ts:931-938` | source-verified |
| Post once | spoilage guard + keyed disposal | `value-added-processing.ts:933-940`, `:1043-1050` | source-verified |
| Repeat season | `batchSequence` high-water | `value-added-processing.ts:475-477`, `:780-784` | source-verified |

## Profit arithmetic (source-derived, not runtime-probed)

Per kg raw produce consumed (r = raw ¢/kg, illustrative r = 20):

| Item | Formula | Value |
|---|---|---|
| labour | 14 × 25/60 | 5.83 |
| energy | 310 | 310 |
| total cost | labour + energy | 315.83 |
| output kg | 1 × 0.9 | 0.9 |
| book per output kg | (315.83 + r)/0.9 | ~373 |
| sell_product price | register | 1,200 |
| sell_direct price | min(book, register) | ~373 |

At 240 kg/day (216 kg output):
- `sell_product`: gross ~259,200 ¢/day, cash cost ~75,800 ¢/day, raw ~4,800 ¢/day, economic margin ~178,600 ¢/day; simple payback ~18 days. Even at r = 200 ¢/kg the margin is ~135,400 ¢/day (payback ~24 days).
- `sell_direct`: gross ~80,590 ¢/day = raw + cash cost, so economic margin ~0 (cash-basis recovery ~4,800 ¢/day).

One-seed arithmetic only; not entity profitability. The large register margin is recorded as F-CANNING-02.

## Invariants

`assertValueAddedState` omits batch-id uniqueness, sequence monotonicity, output-lot existence and spoiled-lot value consistency (`invariants-extra.ts:846-880`). F-CANNING-09 (Low).

## Stage verdict

Partially functional: durability strong; economics outlet-dependent with a very large register margin.
