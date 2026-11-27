# Stage 5 — Management practices: best and worst

Determines whether interseeding, grazing and termination are real handlers that persist crop/soil state, and whether the advertised `intercropping`/`grazeCoverCrop`/`terminateIntercrop` seams can grow and close a `cover_mix` stand.

## Persona question

Can an agent interseed the 70/16/7 blend at the right depth, graze or terminate it in spring, and leave surface residue — and do these actions change persisted state rather than posting notices?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` are registered handlers | source-verified | `tools/registry/intercropping.ts:22-164`; `engine/intercropping.ts#plantIntercrop:135`, `#grazeCoverCrop:224`, `#terminateIntercrop:354` | Pass (companion seam) |
| The seams can seed/terminate `cover_mix` | source-verified | `engine/intercropping.ts#INTERCROP_PROFILES:41-63` (clover/vetch/cereal_rye only); `#isIntercropId:92`; `interseed_allowed` has zero readers (`catalog/schemas.ts:170`) | **Fail (CM-04)** |
| Termination changes persisted soil N and residue | source-verified | `engine/intercropping.ts:383-396` (companion N + residue); `engine/crop-operations.ts#applyCoverTermination:962-998` (stand cover: N from biomass) | Partial (stand path N=0 — CM-02) |
| Grazing returns manure and biomass effects, rest-limited | source-verified | `engine/intercropping.ts:295-331`, `#coverPaddockFor:186`; `engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` | Partial (companion only — CM-12) |
| Blocked work remains recoverable, not paid-and-forgotten | source-verified | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1453`; `tools/registry/field-work.ts#terminate_crop:343` (proposed unless machine+operator) | Pass |
| Residue left on surface / no-till refusal | source-verified | `engine/tillage-policy.ts#tillagePolicyFor`; `crop-operations.ts#applyFieldOperationCompletion` (no-till `till` refused) | Pass |
| Seeding into wet or frozen seedbed rejected | source-verified | `soil.ts#isTrafficable`, `engine/scheduler/index.ts` traffic gate, `WorkOrderEffectData.trafficOverride` | Pass |

## Full trace

- **Public tool/action + schema:** `plant_intercrop` (`field_work`, phase `M/A/E`, `fieldId`/`companionId`), `graze_cover_crop` (`fieldId`/`herdId`/`days`, `available: state.livestock.length>0`), `terminate_intercrop` (`fieldId`), `terminate_crop` (`fieldId`, machine/operator), `get_intercrop_status` (read-only).
- **Registration/availability predicate:** `tools/registry/intercropping.ts:22-164` spread into `TOOL_REGISTRY` at `tools/registry.ts:140`; duplicate-name guard `:432-441`; `availableToolsForState:498`; `graze_cover_crop` gated by `livestock` domain (`intercropping.ts:53-54`).
- **Handler:** `plantIntercrop` verifies `isIntercropId` (clover/vetch/cereal_rye), charges seed, writes `field.intercrop` + `forageKgHa` (`intercropping.ts:135-183`); `terminateIntercrop` banks `profile.nitrogenCreditKgHa` and residue (`:354-402`); `createTerminateWorkOrder` (`registry-work-orders.ts:1412`) builds `terminate_cover` work order. The `cover_mix` catalog crop can only be planted via `plant_field` (`registry-work-order-planting.ts:385`), which never sets `forageKgHa` and never accepts an interseed mode.
- **Engine mutation:** companion termination mutates `soil` via `applyNutrients` and `residueKgHa`; cover-stand termination via `applyCoverTermination` mutates N (zero) and `residueKgHa` from biomass (zero); no compaction relief on that path.
- **Scheduler/Night caller:** `engine/scheduler/index.ts:1623` → `applyFieldOperationCompletion` → `applyCoverTermination`; `:1674` → `applyCropWorkOrderCompletion` (clears stand). Nightly agronomy does not grow companion forage without livestock.
- **Persisted state + invariants:** `field.intercrop` seam bounded (`MAX_GRAZING_RECORDS:69`), N flux balanced (`soil.ts#nutrientMassBalance`); `state/invariants.ts:89` validates fields.
- **Observation/alert:** `get_intercrop_status` publishes `forageKgHa`, `nitrogenCreditKgHa`, `terminationEligible`, `qualityFactor` for companion fields only (`intercropping.ts:114-163`); `intercropAlerts` reports standing companions (`:437`). No equivalent for a `cover_mix` stand.
- **Ledger/NAV settlement:** companion `pay()` posts seed/labor (`intercropping.ts:112-132`); cover-stand termination posts nothing. No service credit (CM-01).
- **Exact source symbols:** `registry/intercropping.ts:22-164`; `intercropping.ts:41,92,135,224,354,383,437`; `registry-work-orders.ts:1412,1453`; `registry/field-work.ts:337`; `registry-work-order-planting.ts:385`; `crop-operations.ts:963`; `crop-completion.ts:577`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Partial | Three real handlers exist but none accepts `cover_mix`. |
| Reachable | Partial | Companion tools reachable; `cover_mix` interseeding unreachable. |
| Executed | Partial | Companion actions mutate state; cover-stand termination executes with zero effect. |
| Effective | **Fail** | Interseeding impossible; N/residue benefit zero; grazing cannot consume a stand (CM-02, CM-04, CM-12). |
| Observable/recoverable | Partial | Companion status good; cover-stand status empty; activation path exists for terminate. |
| Settled/durable | Fail | No persisted credit or carryover from a cover_mix stand. |
| Repeatable/economical | Fail | Second cycle cannot inherit benefit. |

## Stage verdict

- Technical support: **Not functional** for `cover_mix` specifically (the companion seam is functional for clover/vetch/rye).
- Economic viability: **Not verifiable**.
