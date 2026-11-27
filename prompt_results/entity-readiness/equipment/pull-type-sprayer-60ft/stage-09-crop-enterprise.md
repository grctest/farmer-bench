# Stage 9 — Interaction with the crop enterprise it serves

**Stage verdict:** Partially functional. The spray-to-crop loop is real: a completed `spray_field` order increments `field.sprayApplications`, records per-product rate, sets REI, drifts efficacy, creates violations, suppresses weed seedbank and beneficials, and `fieldPestQuality` reads `recentlySprayed`/`sprayEfficacy` into crop quality and yield. Label/PHI/REI/plant-back/buffer blocks and pollinator notice are state-derived. But the overdue-sprayer over-application/overlap waste never reaches crop outcome, and the sprayed-machine binding question (stage 2/6) means the 60 ft sprayer may not be the machine whose effect is settled.

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 9.1 | Spray completion handler is reached via `applyCropWorkOrderCompletion` | source-verified | `crop-completion.ts` dispatch of `applySprayWorkOrder`; `crop-operations.ts#applySprayWorkOrder:867`, `#applyFieldOperationCompletion:1000` (no spray branch — spray is in the crop-completion path) | Executed | Pass |
| 9.2 | `sprayApplications`, `sprayRateByProduct`, `rei`, carryover and sprayDamage persisted | source-verified | `crop-operations.ts:663-743` | Effective | Pass |
| 9.3 | `fieldPestQuality` resets pest quality within 21 d of spray with efficacy/resistance/drift factors | source-verified | `agronomy.ts#fieldPestQuality:424-489`, recent window `:375`; `#pestPressureComponents:381` | Effective | Pass |
| 9.4 | Spray reaches yield/quality via `pestQ` in agronomy quality fold | source-verified | `agronomy.ts:956-1003` | Effective | Pass |
| 9.5 | Harvest reads completed sprays for fungicide/insecticide timing, blight and bee-hazard | source-verified | `crop-completion.ts:1029-1085,1206-1208` | Effective | Pass |
| 9.6 | PHI/REI/plant-back/buffer block from state/caller legal context | source-verified | `work-order-label-checks.ts#checkZoneSprayBlocks:288-423`; `application-constraints.ts#checkApplicationLabel`; `registry-work-orders.ts:1108-1127` | Reachable | Pass |
| 9.7 | Pollinator notice changes efficacy when flowering crop + hive nearby | source-verified | `crop-operations.ts:620-635` (`bloomWithoutNotice ? 0.9 : 1`); `sprayer-hygiene.ts#notifyPollinators:463`, `#pollinatorNoticeActive` | Effective | Pass |
| 9.8 | Over-application/overlap waste do not reach crop efficacy/pest/yield | source-verified | `agronomy-spray-efficacy.ts:5-23`; `machinery-system.ts#applyCalibrationConsequences:660-688` (cash only); no overapply reference in crop modules | Effective | **Fail** — SPS-60-04 |
| 9.9 | `applyFieldOperationCompletion` does not process spray (no accidental double effect) | source-verified | `crop-operations.ts:1035-1044` (spray not in handled set) | Settled | Pass |
| 9.10 | Sprayer hygiene changeover gate and residue efficacy debit are live | source-verified | `sprayer-hygiene.ts#changeoverReason:226`, `#recordContamination`, `#storageEfficacyFactor`; `registry-work-orders.ts:937-951`; `crop-operations.ts:884-904` | Effective | Pass |
| 9.11 | Unknown/unlabelled product fails open | source-verified | `work-order-label-checks.ts:310-313` (label undefined → no blocks); `application-constraints.ts:515-588` covers all 5 shipped products | Effective | Low — SPS-60-14 |

## Full end-to-end trace

**Public tool/action + exact schema.** `spray_field` (stage 2), `manage_sprayer action=register|notify|clean|rinsate|status`, `scout_field`, `get_field_status`. Schemas generated with aliases.

**Registration / availability predicate.** All registered once; `manage_sprayer` in sprayer-hygiene registry; no state gate preventing spray on an unplanted field beyond `sprayThresholdBlock`.

**Handler.** `createSprayWorkOrder` runs label blocks and records warnings, creates a `spray_field` effect order; activation binds machine/operator; completion dispatches to `applySprayWorkOrder` → `applySprayWorkOrderCore` and `recordSprayResidue`.

**Engine mutation.** `applySprayWorkOrderCore` debits inventory once, updates fields (`sprayApplications`, `sprayRateByProduct`, REI, carryover, sprayDamage, weedSeedbank, beneficials), computes drift/stop-ticket penalties and violations (`crop-operations.ts:500-861`). Agronomy nightly quality fold uses `fieldPestQuality(... sprayEfficacy ...)` and feeds yield (`agronomy.ts:956-1003`). Harvest reads spray history for disease timing (`crop-completion.ts:1029-1085`).

**Scheduler/Night caller.** `runScheduler` advances spray orders; `applyCropWorkOrderCompletion` fires at completion; agronomy system runs each tick; hygiene/pollinator state consumed at completion.

**Persisted state + invariants.** Field `sprayApplications`, `sprayRateByProduct`, `reinstatement`, `rei`, `sprayDamage`, `weedSeedbank`, `beneficials`; work-order `effectData.kind === 'spray_field'` coupling; compliance violations; sprayer residue seam validated by `assertSprayerHygieneState` (`invariants-extra.ts`).

**Observation/alert.** `buildObservation` exposes pest/disease pressure, field stage, spray stop status, pollinator notice and label warnings via notices; `get_field_status` exposes residue/rates.

**Ledger/NAV settlement.** Inventory value debit, drift complaint penalties, stop-breach rebook debit (`crop-operations.ts:510-529,749-832`); crop quality/yield changes feed growing-crop value and eventual lot grades (`scoring.ts`, `crop-valuation.ts`).

**Exact source symbols.** `engine/crop-operations.ts#applySprayWorkOrder:867`, `#applySprayWorkOrderCore:500`, `#applyFieldOperationCompletion:1000`; `engine/crop-completion.ts:1029-1085`; `engine/agronomy.ts#fieldPestQuality:424`, `:956-1003`; `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField:5`; `engine/sprayer-hygiene.ts#changeoverReason:226`, `#notifyPollinators:463`.

## Findings raised here
- **SPS-60-04 (High)**, **SPS-60-14 (Low)**, SPS-60-01 (Critical, carried).
