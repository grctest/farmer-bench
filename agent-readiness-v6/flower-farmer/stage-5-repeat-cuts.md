# Stage 5 — Repeat cuts (flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; a source-derived impossibility is stated.

**Scope:** schedule a second and third cut from the same stand; verify regrowth, per-cut labor/energy charges, cut counts, unique lot IDs, and that a first cut does not terminate the stand as a grain harvest would.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | One harvest work-order shape; no cut number argument. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No `cutNumber`/`stemUnit` key in fallback table. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Dispatcher cannot mint a cut index. |
| Handler | `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209` | source-verified | Single settlement path; no regrowth hook. |
| Engine mutation | `src/farmbench/engine/yield.ts#harvestedYield:75`; `src/farmbench/engine/phenology.ts#createCropStand:293` | source-verified | Stand opened once; no per-cut regrowth state. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/labor-system.ts#dailyLaborCycle:134` | source-verified | Scheduler/labor run generically; no cut charge. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Unique lot ids enforced, but no cut counter field. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | No per-zone/per-cut count published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | One harvest posting; no per-cut labor/energy. |

## Positive path

For a grain/produce stand, repeated field work is possible in the sense that a new stand can be planted after harvest, and each harvest mints a unique lot id (`invariants.ts:102`). `runScheduler` can carry multiple harvest orders in one season.

## Negative / guard path

The repeat-cut requirement is impossible in current source, not merely unprobed: `applyHarvestCompletion:1209` settles a completed harvest as a single terminal event, `createCropStand:293` has no cut-count or regrowth field, and no handler action carries a cut number (`TOOL_ARG_KEYS_BY_NAME:226` has no such key). Because Stage 4 cannot mint a first stem cut, Stages 5's second and third cuts have no state to mutate. Labor/energy for a cut is not charged per cut — `dailyLaborCycle:134` charges daily owner hours and `postLedgerEntry:141` posts the harvest once. Source-derived arithmetic confirms no per-cut path exists; but this proves only absence/impossibility, not that any dispatcher path succeeds.

## Findings

- **FF-03 (Critical):** no per-cut stand fraction, cut counter, or regrowth — implement in `src/farmbench/engine/phenology.ts#createCropStand:293` and `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209`, with a `cutNumber` arg in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226`.
