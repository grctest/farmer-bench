# Findings and fixes — label-compliant applicator farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed**. Prior v3/v4 IDs were used only as leads. Several v4 findings are visibly closed in current source (label-table tool, plant-back guard, standard mirror, REI override wiring, drift helpers, catalog note) and are not re-listed as open.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| L-01 | High | 3/4/5 | still-open | Narrow four-reason blocking set. |
| L-02 | High | 1 | still-open | Gate inputs absent from observation. |
| L-03 | Medium | 4 | still-open | Zoned spray can book whole-field acres. |
| L-04 | Medium | 3 | still-open | Mode-blind resistance gate. |
| L-06 | Medium | 6 | still-open | Complaint not repriced into settlement. |
| L-07 | High | 7 | not verifiable | No persona counterfactual; seed 1 negative. |
| L-05 | Low | 2 | still-open | No label-row completeness assertion. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| L-01 | High | 3/4/5 | Only PHI/REI/PLANT_BACK/BUFFER refuse; rate, wind, drift, pollinator, stage, annual-rate and RUP cuts are priced only. | `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (`:226`), `#isBlockingLabelReason` (`:230`), `#checkStandardSprayBlocks` (`:382`) | Extend the blocking set (or add a separate strict-policy mode) for stage/pollinator/rate annual caps and publish the taxonomy in `lat.md/tool-domains#Work-order tools`. | Over-rate or flowering-stage spray returns `LABEL_VIOLATION` under strict policy. | A legal spray under strict policy still books and prices advisory cuts. | — |
| L-02 | High | 1 | Legal-context values are caller-supplied and not in observation. | `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (`:303`), `src/farmbench/tools/work-order-label-checks.ts` (`:319-346`) | Add gate-input keys to `buildObservation` and a `get_field_spray_conditions` read returning the exact `ApplicationConditions` used by the checker. | Agent reads distance/REI/plant-back from observation and books a compliant order. | A caller-supplied distance that contradicts observed geometry is rejected. | — |
| L-07 | High | 7 | No label-clean persona A/B; seed 1 reference negative. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | Publish a fixed-seed label-clean counterfactual through `runLensCounterfactual`; leave higher floor calibration external. | Label-clean NAV exceeds ungated under fixed seed. | Ungated pass incurs a complaint/rework debit in the same seed. | — |
| L-03 | Medium | 4 | `lookupAcres` prefers realism `field.zones`, so a zoned spray can draw whole-field acres. | `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` (`:71-74`) | Namespace realism zone ids or prefer the namespace that supplied the id; assert inventory drawn equals zone acres. | A 13.333-acre management-zone spray draws only its acres. | A colliding realism zone id cannot bill 40 acres. | — |
| L-04 | Medium | 3 | `sprayThresholdBlock` counts applications but not mode of action. | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` (`:90`), `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` (`:1315`) | Read the published same-mode factor (`resistanceFactorAfterSpray`/`RESISTANCE_SAME_MODE_TRIP`) in `sprayThresholdBlock`; store `modeOfAction` on spray effects. | Repeated same-mode spray hits the resistance refusal threshold. | Rotating to a new mode keeps the pass bookable. | — |
| L-06 | Medium | 6 | Complaint risk is published read-only; no standing multiplier repricing a later spray. | `src/farmbench/engine/community.ts#driftComplaintRisk` (`:291`), `src/farmbench/tools/registry/community.ts` (`:762`) | Apply `communityStandingMultiplier` to a priced spray/input after a recorded complaint. | A complaint raises the next spray's cost or lowers sale standing. | No complaint leaves settlement cost unchanged. | — |
| L-05 | Low | 2 | No completeness check that every crop-protection SKU has a coherent engine label row. | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` (`:515`) | Add a catalog-cross-reference assertion in `catalog/validate.ts` so a missing label row fails `catalog check`. | Every crop-protection SKU has a full label row. | A SKU missing buffer/REI fails validation instead of defaulting to `?? 0`. | — |

## Note on closed v4 findings

The following v4 items are visibly fixed in current source and are not open here: no label-table tool (`w3-read-tools.ts:179`); first-spray PLANT_BACK false violation (`work-order-label-checks.ts:330`); standard legal mirror (`registry-work-orders.ts:1103`); REI override helpers unwired (`registry-work-order-activation.ts:426,453`); drift helpers dead (`registry/community.ts:762`, `crop-operations.ts:780`); catalog-note dual authority (engine table now published via `get_crop_protection_label`).
