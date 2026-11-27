# Stage 1 — Identity and state — `weed-seedbank`

`weedSeedbank` is an optional `FieldState` number documented as 0..1; there is no catalog-derived weed profile, and the default `0.15` is an engine literal repeated at seven call sites. The raw value is published by `get_field_status`, while observation publishes only a binned stage band.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `FieldState.weedSeedbank?: number` declared as optional 0..1 seam | source-verified | PASS | src/farmbench/engine/state/field-state.ts:100-101 |
| No catalog profile seeds the value; `0.15` is a literal default | source-verified | FINDING (Medium) | src/farmbench/engine/agronomy.ts:873; src/farmbench/engine/crop-completion.ts:1057; src/farmbench/engine/crop-operations.ts:743,827,836,1283,1306,1321 |
| `get_field_status` publishes raw `weedSeedbank` (null when absent) | source-verified | PASS | src/farmbench/tools/registry/observability.ts:669 |
| `buildObservation` publishes `weedStage`/`weedPressure` band, never the raw number | source-verified | PASS | src/farmbench/engine/observe-views.ts:1697-1728; src/farmbench/engine/observe.ts:721-730 |
| No field-level invariant bounds the 0..1 value | source-verified | FINDING (Medium) | src/farmbench/engine/state/invariants.ts:452-460 (soil only); :98 hub |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (domain `field_work`, phase `*`, read-only) accepts `fieldId`/`field_id` from `COMMON_TOOL_ARG_KEYS`; provider schema generated from `input-schema-fallbacks.json#tools.get_field_status`. `scout_field` (field_work, phase `*`) accepts `fieldId`/`field_id`, optional `zoneId`/`zone_id`. `start_work_order` (scheduler, M/A/E) accepts `operation`, `fieldId`/`field_id`, `tool`/`implement_id` — all three keys are present in `input-schema-fallbacks.json#tools.start_work_order`.
- **Registration and availability predicate.** `TOOL_REGISTRY` assembled at src/farmbench/tools/registry.ts#TOOL_REGISTRY:401-450; uniqueness asserted at #TOOL_BY_NAME:453-462; `providerVisibleTools` excludes placeholders at :541-543; `exportToolSchemas` at :607. `availableToolsForState` (:519-538) applies phase/domain gates; the three weed-relevant tools have no hidden weed-state prerequisite.
- **Handler.** `invokeTool` (src/farmbench/runner/dispatcher.ts#invokeTool:805, invokeToolCore:888) validates, normalizes (`normalizeToolArgKeys`) then routes to `getFieldStatus` (observability.ts:317), `scout_field` (field-work.ts#scout_field:403-643) or `start_work_order` (scheduler.ts:302-323).
- **Engine mutation.** No tool writes the raw seedbank directly; the nightly agronomy pass derives and persists it (stage 2) while work-order completion mutates it (stage 4).
- **Scheduler/Night caller.** `runTick` (src/farmbench/engine/tick.ts#runTick:80-106) runs the ordered system set; agronomy precedes harvest and settlement.
- **Persisted state and invariants.** `field.weedSeedbank` survives snapshots; `assertStateInvariants` (:98) checks ledger/cash, ids and soil but has no seedbank bound. Zone-level bounds exist only at src/farmbench/engine/state/invariants-advanced-systems.ts:258 (realism_v1).
- **Observation/alert.** `get_field_status` raw readout; `buildObservation` binned stage + `weedControl.nextEnablingTool: 'start_work_order'` (observe-views.ts:1722-1726); `scout_field` noisy `weeds` (field-work.ts:614).
- **Ledger/NAV settlement.** No seedbank asset/liability bucket in src/farmbench/engine/scoring.ts#scoreFarmRun:930; value reaches cash only indirectly through quality and yield (stage 8).
- **Exact source symbols.** field-state.ts:100-105; soil.ts#advanceWeedSeedbank:1131; agronomy.ts:871-884; observability.ts:669-670; observe-views.ts:1697-1728; field-work.ts:450-476,605-641; invariants.ts:98,452-460; scoring.ts:930.
- **Evidence class.** All wiring claims source-verified by direct grep of current `src/`; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL (no raw value in observation, no alert). Settled/durable PARTIAL (no invariant). Repeatable PASS.

## Stage verdict

**Partially functional** — the state exists and is observable, but it is a scattered literal default with no catalog identity and no invariant guard.
