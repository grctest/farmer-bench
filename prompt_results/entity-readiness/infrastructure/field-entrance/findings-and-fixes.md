# Findings and fixes — field entrance (`field_entrance` infrastructure asset)

Ranked Critical / High / Medium / Low. Every finding names the exact current source authority to change and a paired positive and negative regression scenario. All claims are **source-verified** from current `src/`; no runtime probe was executed.

| ID | Severity | Status | Title |
|---|---|---|---|
| FE-STATUS-FIELD-PARITY | Medium | Open | Observation asset-watch rows omit the numeric due day, overdue days and failed flag that `get_infrastructure_status` publishes |
| FE-GENERAL-DERATE-NO-CONSUMER | Low | Open | Persisted `field.infrastructureServiceFactor` general derate has no live production reader |

## FE-STATUS-FIELD-PARITY — Observation asset-watch rows omit the numeric due day, overdue days and failed flag

**Severity:** Medium (material agent friction on the 180-day inspection clock; hidden state in the primary perception surface)  
**Status:** Open (re-derived from current source; also the prompt's stated remaining caveat)

**Claim.** The observation asset-watch row for a `field_entrance` carries `{assetId, kind, condition, serviceState, affects, enablingTool, pausedWorkOrderIds}` but no `dueDay`, `overdueDays`, `failed`, `repairCostCents` or `serviceFactor`. `get_infrastructure_status` carries all of these. An agent reading only `buildObservation` can infer "inspection due" from the `inspect_infrastructure_asset` enabling-tool hint and Night notices, but cannot see the 180-day countdown numerically or distinguish a failed asset from a merely degraded one except through `serviceState === 'blocked'` (which conflates `failed` with `factor <= 0`).

**Evidence (source-verified).**
- `src/farmbench/engine/observe-views.ts#projectAssetWatch` builds the infrastructure draft at lines 2588-2613 and the final `AssetWatchView` at 2666-2695; the returned object has no due/overdue/failed fields.
- `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` (418-470) spreads the full asset record and adds `overdueDays` (430), `daysUntilDue` (431), `enablingTool` (432-437), `serviceFactor` (438-442) and `serviceAvailable` (443-445).
- The prompt's "Current implementation notes" list this as a remaining caveat; the prior report's `FE-STATUS-FIELD-PARITY` (Low) is a historical lead only.

**Fix (exact file/symbol).** In `src/farmbench/engine/observe-views.ts#projectAssetWatch`, extend the `AssetWatchDraft` and final `AssetWatchView` row to include, for infrastructure assets, `dueDay: asset.dueDay`, `overdueDays: infrastructureOverdueDays(state, asset)`, `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)` and `failed: asset.failed === true` (and `repairCostCents` if full parity is desired), sourcing each from the same persisted asset and `infrastructureOverdueDays` helper that `get_infrastructure_status` uses. Update the `AssetWatchView` type in `observe.ts` and keep the row bounded. Do not duplicate the arithmetic; call `infrastructureOverdueDays` (already imported in `observe-views.ts` for the `overdue` flag at line 2597).

**Regression scenarios.**
- Positive: register a `field_entrance` on day 40; at day 200 the asset-watch row reports `dueDay:180`, `overdueDays:20`, `daysUntilDue:0`, `failed:false`, `enablingTool:'inspect_infrastructure_asset'`, matching `get_infrastructure_status` field by field.
- Negative: a healthy, un-scoped entrance with no paused orders reports `overdueDays:0`, `failed:false` and no `blockingCode` in both readouts; a failed entrance reports `failed:true` and `enablingTool:'repair_infrastructure_asset'` in both.

## FE-GENERAL-DERATE-NO-CONSUMER — Persisted general derate has no live production reader

**Severity:** Low (dead persisted seam / localized helper drift; no core-loop or state-corruption impact because the field block and drainage factor are live)

**Status:** Open

**Claim.** `applyInfrastructureServiceDerates` persists `field.infrastructureServiceFactor` for every field from `fieldInfrastructureServiceFactor`, but no downstream production or settlement read consumes that field. The live service consequences of a failed `field_entrance` come from `infrastructureBlocksField` (work-order pause) and `drainageAssetServiceFactor` → `field.drainage.assetServiceFactor` → `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`. The prompt's resolution note ("service no longer depends only on tile drainage") is therefore only partly realized in persisted reads.

**Evidence (source-verified).**
- `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor:210-233` and `#applyInfrastructureServiceDerates:242-271` (write at line 262).
- A whole-`src/` search for `infrastructureServiceFactor` finds reads only at `infrastructure-service.ts:257` (the writer's own change detector) and `tools/registry/infrastructure.ts:445` (a *different* helper call, `infrastructureServiceFactor(state, ...)`), plus the status display at `:1001` of `drainage.assetServiceFactor`. No consumer of `field.infrastructureServiceFactor` exists.
- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:185-203` reads `field.assetServiceFactor` (the drainage-specific factor), not the general one.

**Fix (exact file/symbol).** Either (a) add a live reader of the persisted general derate at the point where field-work readiness is computed — e.g. in `src/farmbench/engine/scheduler/index.ts#runScheduler` (near the `infrastructureBlocksField` gate at lines 965-1001) multiply available field hours/capacity by `field.infrastructureServiceFactor ?? 1` so a degraded-but-not-failed entrance slows work in proportion to condition; or (b) if the hard block is intended to be the only consequence, stop writing the unused field in `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (remove the `generalChanged` branch at 256-263) and drop its schema declaration at line 16 so the state model has no dead seam. Choose one authority and update `lat.md/land-water.md#Drainage/Farm utilities` accordingly (documentation change is out of scope for this audit).

**Regression scenarios.**
- Positive (option a): a `field_entrance` at condition 50 (not failed) yields `field.infrastructureServiceFactor ≈ 0.375` and a proportional field-work rate/hours reduction; after cash repair to 100 the reader returns 1 and capacity is restored.
- Negative: a farm with no infrastructure assets leaves `field.infrastructureServiceFactor` absent/1 and the tick/state hash is unchanged (no new write, no phantom derate).

## Resolved since prior audit

The prompt's "Current implementation notes (post-remediation)" items were re-checked against current source; all are confirmed except where a caveat is noted:

- Re-derived from current source; dated audit IDs not re-reported as open — applied.
- New `infrastructure-service.ts#fieldInfrastructureServiceFactor` and `infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` — verified present (`infrastructure-service.ts:210`, `infrastructure-assets.ts:132`).
- Changed files `events.ts`, `infrastructure-assets.ts`, `infrastructure-service.ts`, `scheduler/index.ts`, `observe-views.ts`, `tools/registry/infrastructure.ts`, `tools/registry-work-orders.ts` — all present and wired.
- `events.ts` passes `assetIds` to storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS` — verified (`events.ts:1182-1195`).
- Construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `tools/registry/infrastructure.ts` — verified (`registry-work-orders.ts:864-868`; `registry/infrastructure.ts:327-330`).
- `protect_flood_assets` admits infrastructure ids and echoes `protectedInfrastructureAssetIds` — verified (`registry/infrastructure.ts:938-948`).
- `lastDueNoticeYearIndex` suppresses repeat due notices — verified (`infrastructure-assets.ts:3213,3218`).
- `infrastructureAssetNavCents` delegates to the single NAV pricer — verified (`infrastructure-service.ts:336-342`; `scoring.ts:788`).
- Registration records `conditionPct:100` — verified (`registry/infrastructure.ts:225`).
- Failed-asset field block names ids/kinds with `repair_infrastructure_asset` in `scheduler/index.ts` — verified (`scheduler/index.ts:978-999`).
- `observe-views.ts` honours `notice.enablingTool` — verified (`observe-views.ts:5186,5195`).
- `fieldInfrastructureServiceFactor` persists a general field derate — verified present, but with the no-consumer caveat recorded as FE-GENERAL-DERATE-NO-CONSUMER above.
- `infrastructureDueDay` and the tile-drainage 0.8 failure floor are live — verified (`infrastructure-service.ts:45,151`; `tile-drainage.ts:194`).
- Remaining caveat: no fixed-seed entity-level economics evidence exists — confirmed (stage 11).
- Remaining caveat: the projection's `assets` rows carry fewer fields than `get_infrastructure_status` — confirmed and raised to FE-STATUS-FIELD-PARITY above.

Back to the [pack index](README.md).
