# Path 1 — booked ceiling

## Claim under test

Prompt §3.1: payable must be the lower of booked value and the graded engine quote; a zero quote must pay zero. `lat.md/design-decisions.md#Gameability resistance`: caller-supplied economics never mint cash.

## What the code does [SV]

`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`):

- `gradeAdjustedMarketPriceCents = qualityAdjustedPriceCents(marketPrice, grade)` (`:215-218`).
- If `gradeAdjustedMarketPriceCents <= 0`, it returns `priceCentsPerUnit: 0` immediately, ignoring `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex` and any counterparty floor (`:221-229`). This is the explicit "zero quote pays zero" guard.
- Otherwise `settledValueCentsPerUnit` is derived from the *lot's persisted fields* in priority order `valueCentsPerUnit`, `valueCents / quantity`, `settledValueFactor × basePrice`, `qualityIndex × basePrice` (`:248-260`). The final payable is `Math.max(1, Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents))` (`:270-281`).
- The docstring states the intent directly: "a lot's own settled value is retained as its accounting cost basis and can only reduce payable cash, never exceed the quote" (`:198-204`).

Live callers pass lot state, not caller values: `markets.ts#spotQuoteForLot` (`:757-780`) and `markets-tool-sell-spot.ts`, `market-channels.ts#direct` (`:933-945`), `markets-specialty.ts#settle_specialty_contract` (`:1299-1330`).

## Observed state changes / rejection codes / score effect

- Inflating `lot.valueCents` cannot raise payable beyond the graded quote; the excess stays as an unrealised book value.
- A zero/delisted quote produces a `UNPRICED_CROP`-style refusal upstream (`markets.ts#sellSpotLot:844-848`) and a zero price at this helper.
- Cash and receivables therefore cannot grow by the forged amount; NAV is recomputed from the resulting state by `scoreFarmRun` (`scoring.ts:968-1006`).

## Bottom line

**Guarded** (source-verified; no completed runtime probe for this path — see README).
