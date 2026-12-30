# Stage 6 — PPE, heat and safety

**Status: Partially functional** (source-verified only).

The cut-glove PPE gate is live and blocks the cut. Heat safety is real but only
through the Night injury roll, not at the synchronous cut. Filings, penalties
and PPE purchasing are wired.

## Evidence matrix

| Requirement | Symbol | Caller | Effect | Evidence |
|---|---|---|---|---|
| PPE catalogue | `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES` | `buy_ppe`, `ppeHazardFactor` | `cut_gloves` = 2800c, hazardFactor 0.6 | source-verified |
| PPE purchase | `buyPPE` + `buy_ppe` tool (`tools/registry/compliance.ts`) | handler | debits cash, appends `ppe` line | source-verified |
| Usable PPE allocation | `usablePPEQuantity` | `ppeHazardFactor`, `flowerCutPPEStocked` | one unit per employed hand | source-verified |
| Cut gate | `flowerCutPPEStocked` | `postFlowerCutLabour` | refuses `PPE_REQUIRED` when `cut_gloves < 1`; `enablingTool: buy_ppe` | source-verified |
| Hazards factor | `ppeHazardFactor` | Night injury roll, `machinery-system.ts:433` | scales incident rate | source-verified |
| Heat factor | `heatInjuryFactor(tMaxC)` | Night injury roll (`labor-system.ts:862`) | `1 + max(0, tMax − 32) × 0.08` | source-verified |
| Heat at the synchronous cut | `postFlowerCutLabour` | none | No heat/injury roll at posting. | source-verified |
| Filings | `LABOUR_FILING_IDS`, `fileLabourFiling` | `file_labour_compliance` tool | penalised late records | source-verified |
| Filing Night follow-up | `advanceLabourComplianceNight` | `runNightDomainPasses` (Night) | bounded once-per-year follow-up | source-verified |

## Trace

- At completion, `applyFlowerHarvestCompletion` calls `postFlowerCutLabour`,
  which refuses the cut (state unchanged, notice with `enablingTool: buy_ppe`)
  when `cut_gloves` is not stocked. This is a real, non-cosmetic consequence.
- `buy_ppe` (`tools/registry/compliance.ts`) writes `labourCompliance.ppe` and
  debits cash through `postLedgerEntry`; the next `flowerCutPPEStocked` passes.
- Heat: no synchronous temperature check at the cut. The heat factor is folded
  into the Night injury roll for the worker whose `cappedHours` (derived from
  the accrued cut hours) is ≥ 8. So a dangerous-heat cut can produce an injury
  at Night, but it is not guaranteed and is not evaluated at the cut.
- `ppeHazardFactor` is read by the same Night roll and by machinery hazard, so
  stocking PPE measurably changes injury outcomes.

## Finding

FCC-04 (Medium): there is no heat or injury negative outcome at the synchronous
flower-cut posting; heat exposure is only realised if the Night roll fires.

## Fix (exact)

In `src/farmbench/engine/labor.ts#postFlowerCutLabour`, read the day's weather
through `weatherForStateRead` and apply `heatInjuryFactor(tMaxC)` at the
posting; either refuse/red-flag a cut above `HEAT_STRESS_TEMP_C` or add a
bounded exposure notice that the Night roll then consumes. Add a regression test
that a cut in a 38 °C day records a heat-exposure flag.

## Regression scenarios

- **Positive:** buy `cut_gloves` → the next cut posts; a 38 °C cut day records a
  heat-exposure consequence.
- **Negative:** no `cut_gloves` → completion refused with `PPE_REQUIRED`,
  enablingTool `buy_ppe`, stand intact, no bunch lot minted.
