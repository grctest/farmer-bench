# Stage 5 — Credit timing

Question: is `soilTestNitrateCredit` applied only after the result is available?

## Documented contract

`lat.md/precision-agronomy.md#Soil testing`: the nitrate credit uses a 30-day half-life after `soilTestAgeDays` only under active growth; invalid analytes yield `null`; once available, `settleSoilTestNitrateCredits` applies the credit to field soil nitrogen on the night path and stamps the record so it cannot be applied twice. `lat.md/information-programs.md#Information dating` repeats that the seam sits outside `infoNotExpired`.

## Live caller chain

- `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` (lines 485–526) returns `null` when bulk density is missing, `all`/`nitrateNitrogenPpm` is invalidated, any composite lacks nitrate, or composites are empty. Otherwise it converts mean nitrate ppm to kg/ha, computes `ageDays` via `soilTestAgeDays`, and applies `0.5 ** (ageDays / 30)` only when `activeGrowingConditions` is true.
- **Settlement:** `soil-test.ts#settleSoilTestNitrateCredits` (lines 528–578). For each field it skips a test with an existing `nitrateCreditSettlement` or `!soilTestResultAvailable(test, clock)` (lines 540–543), computes the credit with `activeGrowingConditions = field.cropStand !== undefined` (lines 546–550), caps the applied amount at `min(creditedKgHa, max(0, measuredKgHa - soil.nitrateNitrogenKgHa))` (lines 552–556), writes it with `applyNutrientFlux` (lines 557–563) and stamps `nitrateCreditSettlement: { creditedKgHa, settledAt }` (lines 565–571). Stamping happens even when the applied amount is zero, so the test cannot be retried.
- **Night owner:** `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` calls `settleSoilTestNitrateCredits(state)` at line 333. `src/farmbench/engine/finance-system.ts` imports it at line 52 and invokes it at line 189 inside the Night chain, which runs in the non-interactive night phase (`src/farmbench/engine/clock.ts` lines 42–48).
- **Invariant:** `assertSoilTestRecord` rejects a settlement whose `settledAt` precedes `availableAt` (soil-test.ts lines 661–668), invoked from `state/invariants.ts` line 693 on every state assertion.

## What works (source-verified)

- No settlement can occur before availability: the availability check is first in the settlement filter, and the invariant independently forbids an early stamp.
- The credit is applied once (stamp guard) and only as a top-up to the measured nitrate level, not an unbounded addition.
- Because Night is non-interactive, the delayed value reaches state without requiring another agent action.

## What is broken or missing

- **F6 (LOW) — cross-domain ownership.** The credit's liveness depends on `settleStripTrialsNight`, a function named and documented for strip trials (`strip-trials.ts` lines 324–337). `finance-system.ts#financeSystem` line 189 calls it unconditionally today, but reordering or gating strip-trial settlement would silently stop nitrate credits. Fix: give `settleSoilTestNitrateCredits` its own Night slot in `finance-system.ts` and keep strip-trial settlement separate.
- **F5 (LOW) — helper does not self-gate.** `soilTestNitrateCredit` itself never calls `soilTestResultAvailable`; the guarantee rests on its five callers. See [03-availability-gate.md](03-availability-gate.md).
- **F7 (LOW) — the submission-time credit branch is dead** because a freshly created test is always unavailable; see [03-availability-gate.md](03-availability-gate.md).
- `creditedKgHa` on the stamp records the *uncapped* credit, while `applyNutrientFlux` uses the gap-capped `appliedKgHa`; a reader of the stamp alone cannot tell how much soil N actually changed. Low-impact observability nuance, disclosed here rather than as a separate finding.

No runtime probe was run; conclusions are source-verified.
