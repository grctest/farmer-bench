# Stage 11 — Profit, invariants and repeatability (`waterhemp`)

**Verdict: Not verifiable.** Gates: **E/R/X/F/O/S** pass at the source level; **P** **not verified**. No fixed-seed 365-day run was executed (operator forbids tests and dispatcher probes).
Evidence class: **source-verified** for mechanics/invariants; **not runtime-probed** for any profit, NAV or repeatability figure.

## What source can establish

| # | Source-verified mechanic | Symbol |
|---|---|---|
| 11.1 | `runTick` fixes system order `clock→climate→events→scheduler→agronomy→…→finance→scoring→observation`, always checks summary invariants and (by default) full `assertStateInvariants` | `tick.ts#runTick` (83–120), `#CANONICAL_SYSTEM_ORDER` (26–43) |
| 11.2 | Weed-seedbank, carryover and derived resistance are bounded 0..1 on every field each tick | `state/invariants.ts#assertFieldChemicalState` (701–718), called at 189 |
| 11.3 | Resistance rebuild replays prior-year and current-year completed work orders separately, resetting streaks at year boundaries — this is source evidence for cross-season carryover, not proof of a particular season's outcome | `agronomy.ts#priorYearSpraysByMode` (531–580), `#fieldMoaResistance` (628–732) |
| 11.4 | `profileForCropState` and `settledPestProfileId` are state-derived; `tick` persists them at Night | `agronomy.ts:1663–1678, 2066–2080` |
| 11.5 | Treatment cost is charged once per completed order from the profile (1,800¢/acre for waterhemp chemistry) | `agronomy.ts#weedCompletionCharges` (810–838), `#weedChargeOrderTag` (740–752) |
| 11.6 | Scoring reads persisted lots/NAV; no dedicated pest NAV bucket exists or is needed because loss lands in quantity/value | `lat.md/scoring.md#NAV and outcomes`, `scoreFarmRun`, `computeNav` |
| 11.7 | A second cycle is structurally supported: seedbank/carryover persist on the field and spring planting checks `carryoverPlantBackMet` | `soil.ts#advanceWeedSeedbank`; `field-work.ts:343–359` |

## What source cannot establish (not re-probed)

- No dispatcher probe was run with seed `1` (or any seed). No claim is made that a specific 365-day path reaches terminal state without harness faults. [runtime behavior not re-probed]
- No treatment-versus-untreated net return for waterhemp on corn/corn_early/soybean was measured; the 1,800¢/acre cost, yield saved and resistance carryover are source-derived parameters, not observed outcomes. [source-verified parameters; economic result unmeasured]
- `profitability` is not reported by this audit; generic reference profitability (`docs/reference/scripted-year-baseline.json`, committed artifact on seed 3) is about persona lenses, not waterhemp, and is not evidence for this entity. [committed-artifact, not applicable]
- `assertStateInvariants` holding "across a tick, phase and year boundary" is asserted by source structure (11.1–11.2) but was not exercised. [source-verified structure, not runtime-probed]

## Economic result

**Not verifiable / not established.** Technical support is separately reported above and in the stage documents; neither generic reference profitability nor a single seed establishes waterhemp economics.

## Finding detail — WH-05 (Low)

There is no waterhemp-specific fixed-seed counterfactual lane that prices the weed-tool ladder choice (mechanical vs 1,800¢ herbicide) with resistance carryover. This is an evidence gap, not a code defect; the prior audit recorded the same gap. Fix and regression scenarios: `findings-and-fixes.md#WH-05`.

## Resolved since prior audit (verified in current source)

- The weed-ladder charge is priced by `application-constraints.ts#weedPassChargeCents` and `pests.ts#pestTreatmentChargeCents`, and deduped by `agronomy.ts#weedChargeOrderTag`/`#ledgerRecordsWeedOrder` (`agronomy.ts:2213–2226`). [source-verified]
- Carryover plant-back refusal is live at `tools/registry/field-work.ts:343` via `carryoverPlantBackMet`. [source-verified]
- Resistance compounding is live via `application-constraints.ts#resistanceFactorAfterSpray` (`agronomy.ts:669,720`; `spatial-nutrients-spray-health.ts:860`). [source-verified]
