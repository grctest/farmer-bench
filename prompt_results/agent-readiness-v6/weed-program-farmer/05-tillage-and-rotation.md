# Stage 5 - Tillage and rotation

**Verdict: Executed and Effective in source. Policy conflicts are refused, residue/compaction settle each tick, and rotation history feeds quality and weed pressure.**

`set_tillage_system` writes a field policy; `tillageSystemForbids` and `assertTillageSystem` refuse conflicting `till` operations at the work-order, contractor and co-op paths; `tillagePolicySettlement` decays residue and relieves compaction per tick; rotation history is written at planting and read by `rotationAcceptance`, `plantingRotationQuality`, `rotationWeedPressure` and `refinedRotationQualityFactor`.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `set_tillage_system` | registry entry in tools (`farm-plan`/field-work group) | source-verified (entry round trip not re-derived) |
| Exposed | `start_work_order operation=till` | `scheduler.ts:325-370` → `createOperationWorkOrder` | source-verified |
| Exposed | `plant_field` | `field-work.ts` planting entry (`:560-690`) | source-verified |
| Reachable | policy conflicts refused | `tillageSystemForbids` (`tillage-policy.ts:98-103`) at `registry-work-orders.ts:531`, `hire-contractor.ts:298`, `coop-system.ts:870`, `:1080` | source-verified |
| Effective | residue and compaction settlement | `tillagePolicySettlement` (`tillage-policy.ts:144-168`) called `agronomy-field-weather.ts:161` | source-verified |
| Effective | fuel multiplier | `tillageFuelMultiplier` (`tillage-policy.ts:117-119`) at `scheduler/index.ts:2475-2483` | source-verified |
| Effective | phosphorus stratification | `tillageStratifiesPhosphorus` (`:122-124`) at `agronomy.ts:1471-1480` | source-verified |
| Effective | rotation acceptance at zone/planting | `rotationAcceptance` (`crop-zones.ts:1533`), `plantingRotationQuality` (`field-history.ts:696`) | source-verified |
| Effective | weed pressure from rotation | `rotationWeedPressure` (`crop-quality.ts:673`) | source-verified |
| Effective | refined rotation quality | `refinedRotationQualityFactor` (`agronomy.ts:1992`) | source-verified |
| Observable | policy in field status / crop guide | `get_field_status` field view | source-verified (entry) |
| Settled | tillage costs via work-order completion | `scheduler/index.ts` fuel post (`:2475-2490`) | source-verified |
| Repeatable | policy persists across years | field state | source-verified |
| Runtime | a rotation cycle | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| No-till forbids a till operation | `tillageConflictReason` via `tillageSystemForbids` (`tillage-policy.ts:98-114`) | source-verified |
| Residue retention drives decay and erosion multipliers | `tillagePolicySettlement` (`:144-168`), `erosionMultiplier` used at `agronomy.ts:1484-1490` | source-verified |
| Compaction is relieved more slowly under high-compaction policies | `TILLAGE_COMPACTION_RELIEF_PER_TICK = 0.02`, `relief = 1 - 0.02*(1 - compactionFactor)` (`:153-166`) | source-verified |
| Rotation history reaches plant acceptance | `rotationAcceptance` caller `crop-zones.ts:1533` | source-verified |
| Rotation affects weed pressure | `rotationWeedPressure` (`crop-quality.ts:673`) | source-verified |

## Gaps

- The exact registry schema and dispatcher entry for `set_tillage_system` were not re-derived in this pass; only its consumers were traced.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
