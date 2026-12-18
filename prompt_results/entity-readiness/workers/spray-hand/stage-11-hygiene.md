# Spray-hand stage 11 — Rinsate, changeover, calibration and hygiene

**Result: Pass.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| Calibration/setup affects applied rate/efficacy | `application-constraints.ts#sprayerCoverageFactor` :1230–1270; consumed at `crop-operations.ts#applySprayWorkOrder:1016` and `spatial-nutrients-spray-health.ts:824` | source-verified (prior SPRAY-03 resolved) |
| Unclean sprayer carries previous product / refuses changeover | `sprayer-hygiene.ts#changeoverReason`, `#sprayChangeoverRefusal`; `registry-work-orders.ts#createSprayWorkOrder:2026–2035` refuses with `UNCLEANED_CHANGEOVER` unless `uncleanOverride` | source-verified |
| Calibration state + cleanout record persist | `extendedSystems.sprayerHygiene` (`registerSprayer`, `cleanSprayer`), `assertSprayerHygieneState` (`state/invariants-extra.ts`) | source-verified |
| Changeover residue reaches crop quality/violation | `crop-operations.ts#applySprayWorkOrder` rolls contamination when override accepted and stamps new residue; `recordContamination` efficacy debit | source-verified |
| Agent sees/corrects out-of-tolerance sprayer before binding | `manage_sprayer action=status` publishes residue/cleanout/contamination + `storageEfficacyFactor`; `spray_field` warns `streaky_coverage:<factor>`; `buy_ppe`/`manage_sprayer clean` recovery | source-verified |
| Rinsate discipline | `sprayer-hygiene.ts#disposeRinsate` (legal paid vs cheaper illegal with seeded detection), `#rinsateRecordIdFor`, `#recordMixingPadSpill` | source-verified |

## Trace

`manage_sprayer` register/clean/rinsate/notify/inventory/status → hygiene seam → booking changeover gate → settlement residue/contamination/efficacy → Night hygiene/invariant checks. `manage_sprayer` failure `NOT_FOUND` names `manage_sprayer register`; ignoredArgs policy echoes non-modelled keys. No open finding (resolves prior SPRAY-A1).
