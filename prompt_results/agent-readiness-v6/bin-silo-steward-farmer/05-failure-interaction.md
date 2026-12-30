# 05 — Failure interaction (`inspect_infrastructure_asset`, `repair_infrastructure_asset`)

Persona step: when a bin or silo asset fails, see the failure, know the
spoilage multiplier it imposes, repair it once, and confirm the restoration.

## Tools and schemas

| Field | `inspect_infrastructure_asset` | `repair_infrastructure_asset` | Evidence |
|---|---|---|---|
| Domain/phase | `operations` / `M/A/E` | `operations` / `M/A/E` | source-verified |
| Schema | closed; `assetId` required | closed; `assetId` required; optional `work_order_id`/`order_id` | `infrastructure.ts` |
| Handler | `inspectInfrastructureAsset(state, assetId, context.seed)` | inline repair (or work-order completion) | source-verified |
| Seed gate | requires `context.seed` else `VALIDATION_ERROR` | none | source-verified |
| Codes | `OK` / `INSPECTION_DEFECT` | `OK` / `UNKNOWN_ID` | source-verified |
| Observation | `get_infrastructure_status`, `grainStorageView.inspectionDue` | same | source-verified |

## Trace

1. Registration — `inspect_infrastructure_asset` (`order 59.x`) and
   `repair_infrastructure_asset` are provider-visible and phase-gated to
   `M/A/E`.
2. Failure flags — `extendedSystems.infrastructure.assets` carries
   `failed: boolean`, `kind` (`grain_bin` / `silo` / `flower_cooler` …) and
   `dueDay`. `inspectInfrastructureAsset` rolls a condition/overdue failure from
   the run seed and returns `INSPECTION_DEFECT` when it fails.
3. Spoilage multiplier — `infrastructure-assets.ts#failedStorageSpoilageFactor`
   returns `min(2, 1 + FAILED_BIN_SPOILAGE_STEP)` when the linked asset of a
   `grain_bin` / `silo` is `failed`, else 1. It is consumed by the Night shrink
   in `market-system.ts`:
   `prepMultiplier = binPrepSpoilageMultiplier(...) × failedStorageSpoilageFactor(...)`.
   It also feeds `aerationStorageServiced` (a failed structure below
   `STRUCTURE_FAILED_CONDITION_PCT` refuses aeration) and `store_grain`'s
   `STRUCTURE_FAILED` refusal (`enablingTool: 'repair_infrastructure_asset'`).
4. Repair — `repair_infrastructure_asset` restores condition to 100 and posts
   the recorded repair cost **once**; if a completed `work_order_id` is supplied
   it restores through that work order instead of charging again (prevents a
   duplicate repair charge). Failed `grain_bin`/`silo` assets are also repairable
   through `repair_structure` in some flows, which shares state.
5. Invariants — `assertStateInvariants` validates the structure list and
   references; condition/basis bounds keep resale ≤ booked cost.
6. Observation — `grainStorageView` surfaces `condition`, `stormDamagePct`,
   `linkedAsset.inspectionDue`, and a `failed` status; the storage desk flips to
   `failed`.
7. Sale-side effects — a failed bin is not by itself a sale gate: sale pricing
   reads persisted lot quality, not structure condition, so a lot in a failed bin
   sells at the quality it actually decayed to (which is the intended
   consequence of the 2× spoilage).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Inspect requires seed (deterministic) | yes | source-verified |
| Failed flag read at Night | yes (`failedStorageSpoilageFactor`) | source-verified |
| 2× spoilage cap | yes (`min(2, 1 + step)`) | source-verified |
| Failed bin refuses `store_grain` | yes (`STRUCTURE_FAILED`) | source-verified |
| Failed/damaged bin refuses aeration | yes (`aerationStorageServiced`) | source-verified |
| Repair restores condition 100 | yes | source-verified |
| Duplicate repair charge prevented | yes (work-order path) | source-verified |
| Restoration observable | yes (`get_infrastructure_status`, desk) | source-verified |
| Sale-side effect | indirect via persisted decay | source-verified |
| Ledger posting balanced | yes (repair cost) | source-verified |

## Gate verdict for this stage

| Gate | Verdict |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | pass (spoilage multiplier and refusal are live) |
| Observable/recoverable | pass |
| Settled/durable | pass |
| Repeatable | pass |

**Stage verdict: functional** (source-verified).
