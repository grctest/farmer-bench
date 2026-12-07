# Stage 9 - Profit, invariants and repeatability

The butter line is NAV-bearing, its stock persists across ticks and the year boundary, and settlements post once. Economics are positive but thin and outlet-dependent; not runtime-probed.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Capital | 4,500,000 ¢ | `value-added-processing.ts:70` | source-verified |
| NAV includes line once | structures | `scoring.ts:584-590` | source-verified |
| NAV includes stock | inventory value | `scoring.ts:565-569` | source-verified |
| NAV includes liabilities | debt/obligations | `scoring.ts:618-640` | source-verified |
| Persistence | extendedSystems + inventory + structures serialized | `persistence/persisted-json.ts:128-150` | source-verified |
| Year boundary | ordinal expiry math | `value-added-processing.ts:931-938` | source-verified |
| Post once | spoilage guard + keyed disposal | `value-added-processing.ts:933-940`, `:1043-1050` | source-verified |
| Repeat season | `batchSequence` high-water retained | `value-added-processing.ts:475-477`, `:780-784` | source-verified |

## Profit arithmetic (source-derived, not runtime-probed)

Per kg raw milk consumed (r = raw milk ¢/kg, illustrative r = 92.6):

| Item | Formula | Value |
|---|---|---|
| labour | 9 × 25/60 | 3.75 |
| energy | 260 | 260 |
| total cost | labour + energy | 263.75 |
| output kg | 1 × 0.045 | 0.045 |
| book per output kg | (263.75 + r)/0.045 | ~7,919 |
| sell_product price | register | 9,500 |
| sell_direct price | min(book, register) | ~7,919 |

At 180 kg/day (8.1 kg output):
- `sell_product`: gross ~76,950 ¢/day, cash cost ~47,475 ¢/day, economic margin (after raw value 16,668) ~12,807 ¢/day; simple payback ~351 days.
- `sell_direct`: gross ~64,143 ¢/day = raw + cash cost, so economic margin ~0 and cash-basis recovery ~16,668 ¢/day; simple payback on the cash recovery ~270 days.

One-seed arithmetic only; the brief forbids treating it as entity profitability.

## Invariants

`assertValueAddedState` does not check batch-id uniqueness, sequence monotonicity, output-lot existence or spoiled-lot value consistency (`invariants-extra.ts:846-880`). F-BUTTER-07 (Low).

## Stage verdict

Partially functional: durability strong; economics thin and outlet-dependent.
