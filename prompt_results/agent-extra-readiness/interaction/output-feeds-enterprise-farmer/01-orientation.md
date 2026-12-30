# 01 — Orientation

## Question

Do the public observation tools surface source lots, processed outputs and inventory
quantities before any transformation?

## Contract

- `get_inventory` returns `state.inventory` through `optionalPage`
  (`src/farmbench/tools/registry/observe.ts#get_inventory`, order 2).
- `get_observation` delegates to `buildObservation`
  (`src/farmbench/engine/observe.ts#buildObservation`, called from
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`). The observation exposes
  `opportunities`, `domains`, `capabilities`, `storage`, `diversified` and — after
  processing — `lineage` (`observationLineage`,
  `src/farmbench/engine/observe.ts#observationLineage`).
- `get_value_added_status`
  (`src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`)
  exposes lines, batches, the full `PROCESSING_LINES` profile table, and finished lots.
- `get_enterprise_status`
  (`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`) exposes
  energy sites, digester status and `digestateLots`.
- `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`) publishes the
  visible lever catalog, including `processing`, `value_added_line`, `sell_spot` and
  `sell_direct_channel`.
- `availableToolsForState` (`src/farmbench/tools/registry.ts`) gates tool exposure by
  phase, prerequisite domain and `available` predicate.

## Evidence (`--seed 1`)

Probe: `probes/probe-01-orientation.seed1.ts` →
`probes/probe-01-orientation.seed1.json`.

- Opening state: cash 10,000,000 c, one 40-acre field `F-001` (empty), four inventory
  lots, one layer herd `H-001` at 60 head.
- A fixture raw lot `L-RAW-TOMATO` (100 kg, 20,000 c, grade A) is immediately visible in
  `get_inventory` (`fixtureLotPresent: true`, code `OK`).
- In morning, the exposed tools include `get_inventory`, `get_value_added_status`,
  `get_postharvest_status`, `get_enterprise_status`, `build_processing_line`,
  `process_value_added_batch`, `dispose_expired_finished_good`, `build_postharvest_line`,
  `process_harvest_lot`, `convert_field_to_energy`, `settle_energy_contracts`,
  `build_digester`, `settle_biogas_revenue`, `apply_digestate`, `sell_direct` and
  `sell_product`. `sell_spot` is exposed only in its declared `E` phase
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` — `phase: 'E'`), which is
  expected, not a gap.
- Pre-transformation `get_value_added_status` returns `lines: []`, `batches: []`,
  `finishedLots: 0`, and the 8 profile ids (`cheese`, `butter`, `canning`, `freezing`,
  `curing`, `bouquet`, `wreath`, `dried_flowers`).
- Pre-transformation `get_enterprise_status` returns `energySiteCount: 0`,
  `digesterStatus.installed: false`, `digestateLotCount: 0`.
- `get_observation` returns `OK`, lists the top-level observation keys, exposes 8
  opportunities, and has no `lineage` key before any processing.

## Verdict

**Works.** Source lots, lines/profiles, finished lots and digestate lots are all
available through public read tools before transformation, and every enabling tool in
this lens is exposed.

## Notes / minor UX gaps

- `get_observation` does not embed the full inventory lot list; an agent must call
  `get_inventory`. That tool is exposed and read-only, so this is a discoverability
  nuance rather than a functional gap.
- `get_value_added_status.finishedLots` filters on `lot.id.startsWith('VAL-LOT-')`
  (`src/farmbench/tools/registry/value-added-processing.ts`). If another producer ever
  minted a finished lot with a different id prefix, this readout would omit it while
  `get_inventory` still shows it.

## Gaps against the lens

None blocking. The orientation surface is complete for this output-feeds slice.

