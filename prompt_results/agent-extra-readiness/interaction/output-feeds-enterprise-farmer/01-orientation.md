# Stage 1 — Orientation: can the agent see source lots, outputs and enabling tools?

**Contract (docs).** `lat.md/tools.md#Observations` and `lat.md/tool-catalog.md`
say observation projects farm truth — including inventory, work orders and
enabling tool hints — without leaking operator state. `lat.md/crop-operations.md`
requires the agent to see what a processing line/graded lot will consume and
produce before it transforms inventory; `lat.md/enterprise-economics.md#Diversified
enterprises` requires `get_enterprise_status` to publish digestate lots and
herd/settlement gates.

**What works (source-verified).**

- `src/farmbench/engine/observe.ts#buildObservation` includes raw inventory
  (`storageLots`, observe.ts:317-329), root-holding and seed/quality lot views
  (456-536), and mounts the value-added and post-harvest slices at 4664-4676.
- `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (2304-2423)
  publishes each line's `inputProductId`/`inputAliases`, capacity, remaining kg,
  yield ratio, shelf-life days and register price, plus every batch's
  `sourceLotId`, `outputLotId`, output quantity/unit/value/grade and spoilage,
  and finished lots with `sourceLotId` and `registerPriceCentsPerKg`.
- `src/farmbench/engine/observe.ts#observationLineage` (3579-3621) emits one
  source→output link per value-added batch and per `*-GRADED` lot, deterministically
  sorted, so the agent can reconcile mint/consume pairs before acting.
- The public reads `get_observation`, `get_inventory`, `get_fields`,
  `get_value_added_status` (`src/farmbench/tools/registry/observe.ts`,
  `src/farmbench/tools/registry/value-added-processing.ts:180-304`) and
  `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:520-558`)
  expose those slices; the latter shows digestate lots, digester gate, settlement
  due day and the advisory standalone-power readout.
- The enabling mutations are registered and provider-visible:
  `build_processing_line`, `process_value_added_batch`, `get_value_added_status`,
  `dispose_expired_finished_good` (`tools/registry/value-added-processing.ts:85-326`),
  `build_postharvest_line`/`process_harvest_lot`
  (`tools/registry/crop-animal-expansion.ts:76-130`), and the diversified tools
  (`tools/registry/diversification.ts`). `src/farmbench/tools/input-schema-fallbacks.ts`
  publishes the handler keys for these (`process_value_added_batch: ['packaged']`,
  line 240; `apply_digestate: ['fieldId','field_id']`, line 94), and
  `lat.md/tools.md#Tool contracts and perception` documents that schema parity is
  pinned to handler reads.

**What is broken / missing for an agent.**

- The lineage view uses `src/farmbench/engine/food-safety.ts#lotSourceHerdIds`
  (`observe.ts:3587`), which reads `origin.herdId`; but the value-added engine
  (`processValueAddedBatch`) reads only `sourceHerdId` (finding M1). The agent
  therefore sees a source-herd id in its lineage readout that the processing and
  sale gates do not actually use — perception and settlement disagree.
- `creditStandalonePowerSurplus` is displayed as an advisory number in
  `get_enterprise_status` (diversification.ts:544-551) but has no live caller
  (finding L6); the agent sees a bounded kWh figure it cannot realize through a
  tool.
- `elevatorSettlementCents` is reachable from the public barrel but is not the
  settlement authority (finding L7); a schema-driven agent could quote it and
  be surprised at cash settlement.

**Fix.** Make observation and settlement share one source-herd helper (use
`lotSourceHerdIds` in the processing gate per M1), and either wire or clearly
label advisory-only helpers (L6/L7). No orientation tool is itself dead.

**Findings referenced:** M1, L6, L7 in [findings-and-fixes.md](findings-and-fixes.md).
