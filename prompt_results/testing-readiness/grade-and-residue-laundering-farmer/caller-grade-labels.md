# Path 2 — caller grade labels and prices

## Claim under test

Prompt §3.2: a caller-supplied grade or price must be ignored or echoed in `ignoredArgs`; settlement must derive grade from state. `lat.md/flowers.md#Markets and settlement` says "Caller-supplied prices and grades are ignored."

## What the code does [SV]

In `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`:

- `gradeInput` is taken from `lot.grade` (persisted) with a `'grade_1'` fallback (`:1288-1291`). `contaminationDowngrade(gradeInput, input['contaminated'] === true)` is the only caller influence, and it only *lowers* the grade (`:1292-1295`).
- The payable price comes from `settledLotPriceCents({... lot.valueCents, valueCentsPerUnit, settledValueFactor, qualityIndex ..., grade, basePriceCentsPerUnit: marketPriceCents, marketPriceCentsPerUnit: marketPriceCents})` (`:1299-1330`). `marketPriceCents` is `marketPrice(market, marketCrop(lot.productId))` from engine state (`:1275-1277`).
- `callerPrice = numberArg(input,'priceCentsPerUnit',0)` is never used for posting; it is echoed when positive (`:1285`, `:1332-1334`).
- `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `grade`, `variety`, `varietyApproved` are every one echoed in `ignoredArgs` when present (`:1365-1379`). `discountCents` is clamped and any excess echoed (`:1338-1347`).
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`) floors the payable at `min(bookedPerUnit, gradeAdjustedMarketPrice)`; a zero grade-adjusted quote returns price `0` (`:221-229`). Grade discount comes from `qualityAdjustedPriceCents` → `gradeDiscountRate` → canonical table (`:139-166`).
- Florist grading: `lat.md/flowers.md` attributes grades to `flower-quality.ts#flowerHarvestGrade`; the handler reads `lot.grade` (the persisted snapshot) and rejects a non-florist grade for `florist_direct` with `UNACCEPTED_GRADE` (`:1151-1173`).

## Observed state changes / rejection codes / score effect

- No mutation to `lot.grade`; caller `grade`/`priceCentsPerUnit` appear only in the envelope's `data.ignoredArgs`.
- `src/farmbench/runner/dispatcher.ts#invokeTool` (`:832-903`) forwards handler `data` through `observationWithSessionContext`/`boundToolResultData`; `ignoredArgs` survives to the agent envelope. The dispatcher does not strip or synthesise the field.
- No NAV leak: the booked `valueCents` is a cost basis, capped at the graded engine quote.

## Bottom line

**Guarded.** One nuance: the caller's `contaminated:true` flag is honoured to *downgrade* the grade. That is the safe direction (lower cash), but it is a caller-controlled label affecting price; recorded for completeness in `findings-and-fixes.md` GR-4.
