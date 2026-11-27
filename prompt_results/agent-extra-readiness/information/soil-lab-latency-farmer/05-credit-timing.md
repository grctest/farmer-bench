# Stage 5 — Credit timing

## Question

Is `soilTestNitrateCredit` applied only after the result is available — and does anything consume it afterward?

## Intended contract

`lat.md/precision-agronomy.md#Soil testing:17-24`: nitrate credit is a delayed, decision-relevant output of a completed test.

## Evidence

- **Source-verified:** `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit:461-502` returns `null` for invalidated analytes and otherwise attenuates `measuredKgHa` by a 30-day half-life when `activeGrowingConditions`.
- **Live callers:** `observe.ts:725-734` (MRTN band) and `:893-899` (report) — both read-only; `field-work.ts:778-789` (submission-time application) — gated by `soilTestResultAvailable` evaluated against a freshly created record, so `resultsAvailable` is false on the submission day (turnaround ≥1) and `creditedKgHa` is 0. `applyNutrientFlux` at `field-work.ts:815-821` is therefore unreachable for a fresh test.
- **Runtime-probed:** submit → `appliedNitrateCreditKgHa:0`, soil N `95→95`; at day 3 the report publishes `creditedKgHa:47.5875` but soil N remains unchanged (no second application was made by any tool/system).
- **Source-verified:** `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-44` contains no soil-test settlement system; no Night pass reads `field.soilTests` to post the available credit.

## Verdict

**Gating is correct; consumption is missing.** The suspected "early credit" seam is fixed, but the credit is dead as settlement value — it only changes read surfaces. Finding F3 in [findings-and-fixes.md](findings-and-fixes.md).
