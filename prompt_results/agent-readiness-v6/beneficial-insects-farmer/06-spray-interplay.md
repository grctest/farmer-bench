# Stage 6 — Spray interplay

**Verdict: Partially functional.** A broad-spectrum insecticide really expires active releases
and clears the greenhouse counter, so the spray-versus-release substitution is live in engine
state. The avoided REI/drift/resistance/coverage/fuel costs are real costs of a spray the releaser
does not call, but they are counterfactual savings, not posted entries, and the expiry itself is
silent (BI-07). Not runtime-probed.

Context (recorded, not run): seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365
days / 1,460 ticks.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Spray expires releases as advertised | `applySprayWorkOrderCore` filters `beneficials` when `productId` starts with `insecticide-`, keeping only expired/earlier-year records (`crop-operations.ts:1108-1128`) | source-verified | Pass |
| Greenhouse counter cleared on spray | same branch zeros `beneficialReleases`/`beneficialReleaseRecords` when a greenhouse seam exists (`crop-operations.ts:1129-1137`) | source-verified | Pass |
| REI real | `reiHours = 12`, `reiUntilTick` and `reiUntilDay` stamped on the field (`crop-operations.ts:1103-1144`); `reiEntryOutcome` gates entry (`crop-interventions.ts:457+`) | source-verified | Pass |
| Drift / resistance / coverage real | `driftRecently` 21-day window (`agronomy.ts:864-886`); `fieldMoaResistance` from completed work (`agronomy.ts:1713`); sprayEfficacy/coverage terms in `fieldPestQuality` (`agronomy.ts:1078-1088`) | source-verified | Pass |
| Label checks real | `checkApplicationLabel` is the single gate (`application-constraints.ts:519+`); return codes registered (`LABEL_VIOLATION_CODE`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`) | source-verified | Pass |
| Avoided costs actually saved by releaser | the releaser never calls `spray_field`, so it incurs none of these costs; they are counterfactual, not posted as savings | source-verified | Pass (counterfactual) |
| Expiry observable / recoverable | no notice, alert or code is emitted for the silent deletion; the agent only sees the release disappear from the view | source-verified | **Fail (BI-07)** |

## Complete trace

| Trace element | Reading |
| --- | --- |
| Tool / exact schema | `spray_field` (broad generated schema, `field_work`) is the spray tool the persona *skips*; `release_beneficials` is the tool it uses. No new tool in this stage. |
| Registration / availability predicate | `spray_field` is provider-visible in `M/A/E`; label/refusal codes are registered in `tool-codes.ts`. |
| Handler | `applySprayWorkOrder` (`crop-operations.ts:1339`) → `applySprayWorkOrderCore` (`:863`). |
| Engine mutation | on an `insecticide-*` order, active beneficial records are dropped from `field.beneficials` and greenhouse beneficial state is zeroed (`crop-operations.ts:1111-1137`); REI/drift/resistance state is stamped separately. |
| Scheduler / Night caller | the spray work order completes through the work-order scheduler; settlement then reads the mutated field via `createAgronomySystem` (`agronomy.ts:1691+`). |
| Persisted state / invariants | `field.beneficials` after the spray contains only retired records; invariants still pass (ids unique, `untilDay ≤ 365`, active cap satisfied). |
| Observation / alert | no spray-expiry notice or alert exists; `activeBeneficialReleaseView` simply stops listing the release (`beneficials.ts:257-258`). |
| Ledger / NAV settlement | spraying posts its own chemical/labour/fuel costs; the releaser posts none of them because it does not spray. No "avoided cost" entry exists (by design). |
| Exact source symbols | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `#applySprayWorkOrderCore`, `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome`, `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/agronomy.ts#driftRecently`, `#fieldMoaResistance`. |

## What source proves

- Expiry is keyed on the product id prefix `insecticide-` (`crop-operations.ts:1108-1110`), so a
  fungicide or herbicide spray does **not** delete beneficial records. That matches the narrative
  (broad-spectrum insecticide harms living allies) rather than being a blanket "any spray" rule.
- The retired records are retained (not rewritten), so uniqueness/date invariants still hold; the
  next release appends to the active-plus-surviving list (`beneficials.ts:200`).
- The avoided REI/drift/resistance/coverage/fuel costs are real in the sense that `spray_field`
  charges and stamps them; the releaser avoids them by omission. This audit does not compute a
  saved-cents figure because no spray call was probed.

## Negative / guard checks

- A non-insecticide spray leaves `field.beneficials` unchanged (`crop-operations.ts:1111-1117`).
- An already-expired release is retained by the filter (`release.untilDay < completedClock.day`),
  so a spray does not destroy history (`crop-operations.ts:1114-1115`).
- A label-invalid spray is refused by `checkApplicationLabel` before any mutation, so a rejected
  spray cannot silently expire releases.

## Findings touching this stage

BI-07 (Low).
