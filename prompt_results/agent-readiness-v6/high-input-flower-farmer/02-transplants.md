# Stage 2 — Transplants (buy flower plugs; compatibility, one-time consumption, establishment bonus)

**Stage verdict: fully functional.**

Recorded frame: seed `1` (not exercised), `realism_v1`, opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified** unless marked otherwise. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | Exactly one registry entry each: `raise_transplants` order 153, `plant_transplants` order 154, domain `field_work`, phase `M/A/E`. Closed schemas: `raise` admits `fieldId/field_id`, `cropId/crop_id`, `cells` (integer 1..20_000); `plant` admits `fieldId/field_id`, `batchId/batch_id`, `frostOverride/frost_override` with `required: ['batchId']`. No placeholder/shadow. | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (844–1018); `tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | No `available`/`prerequisite` gate; phase allows M/A/E. Handler preconditions: crop must be in `TRANSPLANT_CROPS`, field must exist, batch must be ready and unexpired, destination must pass the frost gate unless `frostOverride` is given. | `engine/transplants.ts#raiseTransplants`, `#isTransplantCrop`, `#useTransplantBatch`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Executed | `raise_transplants` calls `raiseTransplants` directly. `plant_transplants` first creates a **real** `plant_crop` work order with `transplantBatch: true` + a batch snapshot; it refuses a `QUEUED` result with `PLANTING_NOT_BOUND` and only then calls `useTransplantBatch`, which marks the batch consumed. No helper silently plants. | `crop-animal-expansion.ts` (877–903, 939–1010); `engine/transplants.ts#useTransplantBatch`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified |
| Effective | Both flower ids are publishable plug crops: `cut_flowers` (12¢/cell, 28d ready, 14d window, 2% establishment bonus) and `sunflower_flowers` (15¢/cell, 35d, 21d, 2.5%). Batch cells are compared with the crop's target population, so an undersized batch reduces establishment rather than being read as seed mass; no second seed lot is charged. The establishment factor is banked on the field (`transplantBonusPct`/`transplantHealthPct`) and consumed by normal plant completion. | `engine/transplants.ts#TRANSPLANT_CROPS` (18–67), `#raiseTransplants` (224), `#useTransplantBatch` (440), `#advanceTransplantNight`; `engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Observable/recoverable | Batch id, cost, health, ready day/year returned by `raise`; batches and `transplantAlerts` published by `manage_greenhouse action=status` and `get_observation/transplantView`. Specific codes: `UNKNOWN_CROP`, `UNKNOWN_FIELD`, `TRANSPLANT_REQUIRES_NURSERY`, `INVALID_QUANTITY`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`, `PLANTING_NOT_BOUND`. | `greenhouse.ts` (255–275); `engine/observe-views.ts` (`transplantView`); `engine/transplants.ts#transplantAlerts` (559) | source-verified |
| Settled/durable | One ledger debit (`seed`) / credit (`cash`) at raise; `finance.cashCents` recomputed from the ledger. A reserved work-order slot holds a batch snapshot so cancellation restores the same batch; expired batches pruned on next raise, and a monotonic persisted sequence prevents id reuse. | `engine/transplants.ts#raiseTransplants`, `#useTransplantBatch`, `core/ids.ts#nextSequenceAfter`; `engine/state/invariants-extra.ts` (transplant bounds) | source-verified |
| Repeatable/economical | Up to `MAX_TRANSPLANT_BATCHES` live/reserved batches; a failed call returns the original state unchanged; the same-table re-raise is idempotent on its own key. | `engine/transplants.ts` (batch cap/prune logic) | source-verified |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| `cut_flowers` and `sunflower_flowers` are supported transplant crops | source-verified | `transplants.ts#TRANSPLANT_CROPS` (51–66) | Pass |
| A ready batch binds a real work order before consumption | source-verified | `crop-animal-expansion.ts` (949–1010) | Pass |
| `useTransplantBatch` is one-shot | source-verified | `transplants.ts#useTransplantBatch` | Pass |
| Establishment bonus reaches stand population, not a second seed charge | source-verified | `transplants.ts` + `crop-completion.ts#applyPlantCompletion` | Pass |
| Batch health/drift is persisted and observable | source-verified | `transplants.ts#advanceTransplantNight`, `greenhouse.ts` status | Pass |
| Cash posts once at raise | source-verified | `transplants.ts#raiseTransplants` via `postLedgerEntry` | Pass |

## Findings touching this stage

None. The prompt-listed resolved item `HI-06`/`HI-04` (`TRANSPLANT_CROPS` flower support) is confirmed current and is not re-reported.

## Notes on excluded claims

- A third handler alias `crop` on `raise_transplants` (`stringArgAny(input,'cropId','crop_id','crop')`, line 879) is not declared in the closed schema; this is the same localized drift class as `F102-04` in the sibling nursery audit and is out of scope for the canonical flower path (`cropId`/`crop_id` work). Noted here for completeness, not raised as a new finding.
- No runtime proof that a seed-1 flower batch reaches a saleable stand is claimed.
