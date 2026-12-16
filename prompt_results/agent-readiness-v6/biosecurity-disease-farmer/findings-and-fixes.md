# Findings and fixes - biosecurity-disease-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| BF-04 | Medium | The standstill trace-back radius is skipped for a non-poultry herd when premises distance cannot be resolved; only avian flocks fail closed on the HPAI control zone. | **source-verified**: `src/farmbench/engine/livestock-sale-gate.ts:604-616` checks `insideStandstillRadius` only when `distanceMiles !== undefined`; the undefined-distance fallback at `:634-646` is restricted to `isAvianFlockSpecies`. | Add an undefined-distance fallback for any herd whose `radiusSource.disease.standstillRadiusMiles` is defined: block with `STANDSTILL_BLOCK` and `enablingTool`, mirroring the avian branch. | Positive: a swine herd with an ASF standstill and no resolvable premises distance cannot sell. Negative: current code permits the sale. |
| BF-05 | Low | `orderStandstill` publishes `ignoredArgs` for `standstillDays` only on a calibrated pathogen; for a non-reportable pathogen the caller value is echoed while the reason string is the only signal. | **source-verified**: `livestock-reportable.ts#orderStandstill` lines 195-230. | Return the same ignored-args contract on every branch, or reject unknown args uniformly. | Positive: every branch reports the same ignored keys. Negative: behavior differs by pathogen class. |

## Resolved items re-checked (not re-reported)

- BF-01: `livestockSaleGate` is called before mutation at every livestock sale outlet; `evasionFinePosted` is echoed (stage 5).
- BF-02: `postEvasionFine` is also called by the movement-permit handler, once-keyed by movement id (stage 3).
- BF-03: `appendHerdMovement` retains `purchaseOnFile.certificateId` after ring eviction and `issueMovementCertificate` persists `evasionMarker` (stage 3).
