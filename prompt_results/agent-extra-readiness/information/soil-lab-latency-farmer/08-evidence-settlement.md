# Stage 8 — Evidence and settlement

Question: does the delayed, noisy value reach cash and state rather than instant ground truth?

## Documented contract

`lat.md/precision-agronomy.md#Soil testing`: the composite cost is a real ledger charge; availability is a seeded business-day date; invalid analytes yield no credit; the settled credit is applied once to field soil nitrogen. `lat.md/scoring.md#NAV and counterfactual evidence` requires a committed careful-versus-control paired comparison per published lens.

## Live chain to cash and state

1. **Cash now:** `field-work.ts#soil_test` checks `state.finance.cashCents` (lines 1232–1242), posts a `Soil testing` ledger entry debiting `professional_fees` / crediting `cash` (lines 1243–1259) and reduces cash by `test.costCents` (lines 1283–1286). No free oracle.
2. **Persisted record:** `createSoilTestRecord` writes `sampledAt`, `availableAt`, seeded composites, `samplingConditions`, `warnings`, `invalidatedAnalytes`, `uncertaintyMultiplier` and a once-only settlement stamp field (`soil-test.ts` lines 417–436, type at 155–175).
3. **Delayed, noisy value:** `measureComposite` draws seed/day/phase-addressed errors on the `agronomy.soil_test` stream, widened by condition multiplier (soil-test.ts lines 778–937); it does not overwrite `field.soil` at sampling.
4. **Settled state later:** `settleSoilTestNitrateCredits` (soil-test.ts lines 528–578) runs on the night path via `strip-trials.ts#settleStripTrialsNight` line 333 and `finance-system.ts` line 189, calls `applyNutrientFlux` (lines 557–563) and stamps once (lines 565–571). Downstream crop uptake, nitrogen stress and burn checks read the updated pool.
5. **Observed, not revealed:** `observe.ts#get_soil_report` publishes pending/complete status, dated metadata, warning/validity status, and (only after availability) composites, nitrate credit and IDW surface (lines 978–1074). Pending tests yield the low-confidence texture prior instead of results (lines 1076–1081, 1129–1135).
6. **Integrity:** `assertSoilTestRecord` enforces cost, composite count, warning/condition consistency, turnaround date and settlement-not-before-availability (soil-test.ts lines 654–775), invoked from `state/invariants.ts` line 693 on tick/dispatcher/persistence paths.

## What works (source-verified)

- The value is delayed, seeded, condition-sensitive, once-only, and reaches both cash and soil state. Replaying a seed reproduces every draw because all randomness is on registered streams keyed by seed/day/phase.
- No hidden ground truth is published: the report exposes modeled analytes with provisional error-model metadata and explicit limitations, not the underlying pools.

## What is broken or missing

- **F8 (LOW, committed-artifact) — no committed counterfactual prices the soil-test nitrate credit.** `docs/reference/scripted-year-baseline.json` contains 120 `lensCounterfactuals`; soil-related entries are `soil-erosion-runoff-farmer`, `wet-soil-nitrogen-loss-farmer`, `flood-waterlogging-farmer`, `soil-texture-water-physics-farmer`, `soil-class-ceiling-stones-farmer` and `nutrient-sufficiency-uptake-farmer`, but none for soil-test nitrate credit / turnaround / sampling conditions (the registry is `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENS_IDS`, documented in `lat.md/scoring.md#NAV and counterfactual evidence`). The chain is code-verified end to end but not measured as a priced careful-versus-control delta.
  - Fix: add a declarative lens that submits a soil test in the careful arm, withholds it in the control arm, and compares NAV/cash under a shared seed; publish the paired delta in the reference artifact.
- **F10 (LOW) — the once-only settlement stamp is not published.** `nitrateCreditSettlement` is written by `settleSoilTestNitrateCredits` (`soil-test.ts` lines 565–571) and validated at lines 661–668, but `observe.ts#get_soil_report` omits it and no other tool reads it, so the agent cannot observe whether or when the credit settled.
- **F2/F4 (carried)** — the value is only partly decision-relevant: `scout_field_visit` cannot set sampling conditions and the settled credit does not change the applied N rate. See stages 4 and 7.
- **Not re-probed:** the prompt's fixed-seed dispatcher/script probe was skipped by operator instruction. No runtime observation of seed 1 was made; every claim here is static source or committed-artifact evidence. Runtime behavior was not re-probed.

No tests or test commands were run in this audit.
