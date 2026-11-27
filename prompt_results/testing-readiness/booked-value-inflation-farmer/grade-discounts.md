# Path 3 — grade discounts from state

## Claim under test

Prompt §3.3: `CANONICAL_GRADE_DISCOUNTS` must be applied from state, not from a caller label.

## What the code does [SV]

- `src/farmbench/engine/grade-discounts.ts` owns `GRADE_DISCOUNTS` and `CANONICAL_GRADE_DISCOUNTS` as the same frozen object (`:82`), with `DEFAULT_GRADE_DISCOUNT` (`:70`) as the conservative fallback.
- `src/farmbench/engine/market-sale-paths.ts` imports the table as `NEUTRAL_GRADE_DISCOUNTS` and re-exports it as `GRADE_DISCOUNTS` (`:8-11`, `:128-129`) — one authority, no divergent copy. `gradeDiscountRate(grade)` uses `GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT` (`:139-142`), so a caller-invented grade gets the conservative default, not a premium rate.
- `qualityAdjustedPriceCents` (`:158-166`) applies `(1 - rate)` and floors at zero; `gradeDiscountFromPriceCents` (`:145-151`) computes the same haircut in cents.
- Grade inputs reach settlement from persisted lots: `markets.ts#spotQuoteForLot` uses `effectiveGradeForLot(lot)` (`:742`), `markets-specialty.ts` uses `lot.grade` (`:1288-1295`), `market-channels.ts#direct` uses `directEffectiveGrade` (`:936`). Caller `grade` keys are echoed as ignored (`markets-specialty.ts:1365-1379`).
- Florist grades are a separate published ladder (`lat.md/flowers.md#Markets and settlement`: florist_a/b/c discounts 0/0.08/0.22, cull 0.65), also sourced from the canonical table through `flower-quality.ts`.

## Observed state changes / rejection codes / score effect

- A cull/sample/forged grade can only lower cash; no caller string selects a lower discount rate.
- `GRADE_MULTIPLIERS` in `market-sale-paths.ts:305-319` is derived from the same table, so product lots cannot use a second ladder.

## Bottom line

**Guarded** (source-verified). `elevator.ts#elevatorSettlementCents` is documented in `lat.md/marketing-channels.md#Elevator and freight` as an advisory calculator with no internal caller; the live elevator path uses `gradeDiscountFromPriceCents`. This is recorded as BK-3 rather than a mint risk.
