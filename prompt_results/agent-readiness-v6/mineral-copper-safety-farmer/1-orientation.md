# 75 Stage 1 — Orientation

Verdict: **Partially functional** (source-verified). Inventory/need/cover/flags/BCS are visible, but the standalone mineral read silently defaults to the first herd and its basis text is stale (MN-06), and observation copper/withdrawal readouts are product- and tier-blind (MN-08).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| `assess_mineral_status {herdId?}` | `w3-read-tools.ts:490-537` order ~2.01, observe `*` readOnly | `mineralStatus` + `deficiencySeverity` | none | n/a | `herd.minerals{inventoryKg,deficiencyFlags}`, BCS | result incl. `coverDays` | none | `tools/registry/w3-read-tools.ts:498-535` | MN-06 (first-herd default) |
| `assess_copper_risk {herdId,productId,quantityKg}` | `w3-read-tools.ts:539-595` | `assessCopperPoisoning` direct | none | n/a | state species/head only | full assessment, no band | none | `w3-read-tools.ts:549-593` | MN-07 surface split |
| `manage_livestock action=assess_copper_risk {inventoryLotId?,productId?,quantityKg}` | `livestock.ts:82-96` | `copperRiskFollowup` → `assessCopperRisk` | none | n/a | lot product if lotId given else caller product/`mineral-mix` | `{band,severity,recommendedProductId,provisional}` | none | `registry-livestock-followups.ts:1183-1212` | MN-07 |
| `get_herd_status` | foundation | `herdStatus` | none | n/a | minerals, BCS/trend, reserve quality, withdrawal (**group treatments only**) | status payload | n/a | `foundation.ts:395-459` | MN-08 |
| `get_welfare_report` / `track_condition` (prompt-named reads) | welfare/condition entries (grep-verified existence via animal-care/foundation groups) | welfare/BCS helpers | none | Night BCS history append (`nextBcsHistory`, 14 entries) | condition/health | welfare band via `herdWelfare` | none | `livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`; `livestock-depth.ts#bodyConditionScore/#bcsTrend` | Source-verified helpers live (see verification) |
| `get_observation` herd projection | observe | `herdDecisionProjection` | none | n/a | minerals flags, `copperBand` (assumes mineral-mix × total reserve), withdrawal ticks (group only) | projection + alerts | n/a | `observe-alerts.ts:2773-2801,3079-3145` | MN-08 |

Trace: `assess_mineral_status` with empty `herdId` silently uses `state.livestock[0]` (`w3-read-tools.ts:501-504`) and labels flags "caller-reported, not diagnosed" (`532`) although the writer now derives them from state (stage 3). No readout states which product the mineral reserve came from — `HerdMineralState` carries only kg/flags/last-supplemented (`state/herd-care-state` via `livestock-nutrition.ts:186-206`), which is why observation must guess `mineral-mix` for copper banding.
