# Stage 9 - Profit, invariants and repeatability

The line and stock are NAV-bearing and durable, and settlement posts once. Register economics are strongly positive; direct-channel economics are break-even at best. Not runtime-probed.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Capital | 5,600,000 ¢ | `value-added-processing.ts:107` | source-verified |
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
| labour | 6 × 25/60 | 2.5 |
| energy | 480 | 480 |
| total cost | labour + energy | 482.5 |
| output kg | 1 × 0.97 | 0.97 |
| book per output kg | (482.5 + r)/0.97 | ~518 |
| sell_product price | register | 1,500 |
| sell_direct price | min(book, register) | ~518 |

At 300 kg/day (291 kg output):
- `sell_product`: gross ~436,500 ¢/day, cash cost ~144,750 ¢/day, raw ~6,000 ¢/day, economic margin ~285,750 ¢/day; simple payback ~20 days. At r = 200 ¢/kg the margin is ~231,750 ¢/day (payback ~24 days).
- `sell_direct`: gross ~150,738 ¢/day = raw + cash cost, so economic margin ~0 (cash-basis recovery ~6,000 ¢/day).

One-seed arithmetic only; not entity profitability. The large register margin is recorded as F-FREEZING-02.

## Invariants

`assertValueAddedState` omits batch-id uniqueness, sequence monotonicity, output-lot existence and spoiled-lot value consistency (`invariants-extra.ts:846-880`). F-FREEZING-08 (Low).

## Stage verdict

Partially functional: durability strong; economics outlet-dependent with a very large register margin.
