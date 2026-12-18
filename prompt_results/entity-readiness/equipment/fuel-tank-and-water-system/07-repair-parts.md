# Stage 7 — Repair and parts

**Stage verdict: Partially functional** (repair restores condition once from a priced basis; hidden opening prerequisite chain is Low drift FS-REPAIR-PREREQUISITE).

## Public tool / action and schema

- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` is a filter of `repairToolEntries` keeping exactly the `repair_structure` entry (order 46.5, domain `machinery`, action `repair_structure`, phase `M/A/E`); it is provider-visible (not `placeholder`), and the committed `src/farmbench/tools/input-schema-fallbacks.json` row for `repair_structure` includes `structureId`, `structure_id` and `conditionGain`. The two utilities are addressed by literal id (`'fuel_tank'`, `'water_system'`), not a fixed enum, so the single entry covers both.
- Enabling chain: `start_work_order`/`activate_work_order` with `operation:'construct'` and `structureId`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (lines ~839–895) builds `effectData.kind:'construct_structure'` with the published `CONSTRUCT_CONDITION_GAIN_PCT` gain and ignores a caller `conditionGain`.

## Handler → engine mutation → persisted state

- `#repair_structure` (lines ~508–645) requires `constructReady === true`, a `complete` construct work order with `lastConstructWorkOrderId`, a delivered, non-grounded, non-laid-up loader with catalog `construct` capability; then bounds `conditionGain` (default 20) by `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT`, computes the price from `assetFullConditionValueCents(structure) × gain / 100`, refuses if cash is short, writes condition through `#applyStructureConditionWrite`, clears `constructReady`, prorates `stormDamagePct`, and posts one balanced `repairs`/`cash` entry.
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` stamps `constructReady`/`lastConstructWorkOrderId`/`lastConstructMachineId` on completion and clears failed linked pump/generator assets; `src/farmbench/engine/crop-completion.ts` explicitly leaves `construct_structure` to that path.
- Double claim: a second `#repair_structure` in the same tick either finds `constructReady: false` → `PRECONDITION_FAILED`, or condition 100 → `STRUCTURE_AT_FULL_CONDITION`; the once-key guard `src/farmbench/engine/ledger.ts#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry` backs the repair posting. A completed construct work order with the same id is refused by `applyStructureConstruction` (`lastConstructWorkOrderId === workOrderId`).

## Scheduler / Night caller

Construct work orders run through `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (the delay/prerequisite); repair itself is synchronous at the tool invoke (no `readyTick` for structures). `src/farmbench/engine/tick.ts#runTick` validates state after the phase.

## Observation / alert / ledger / NAV

`STRUCTURE_CONSTRUCTED` notice names the restored utility and resale uplift; repair publishes `structureId`, `condition`, `costCents` and the ledger posting. NAV uses the same recomputed basis (`scoring.ts#structureNavBasisCents`), so repair cannot mint NAV from a written-down value.

## Exact source symbol

`src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`/`repair_structure` · `src/farmbench/engine/machinery.ts#assetFullConditionValueCents`/`#applyStructureConditionWrite` · `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` · `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Exactly one provider-visible repair entry with matching schema | source-verified | `repairStructureToolEntries`, `input-schema-fallbacks.json` | Pass |
| Repair restores condition once for a real price | source-verified | `repair_structure` handler + ledger | Pass |
| Damage cleared and NAV not minted | source-verified | `#applyStructureConditionWrite`, `scoring.ts` | Pass |
| Reachable from a fresh opening | source-verified | no opening `constructReady`, no opening construct loader | **Partial — FS-REPAIR-PREREQUISITE (Low)** |
| Parts and labour post once | source-verified | one balanced `repairs`/`cash` posting; no separate parts leg for structures | Pass (single repair line, by design) |

Back to the [pack index](README.md).
