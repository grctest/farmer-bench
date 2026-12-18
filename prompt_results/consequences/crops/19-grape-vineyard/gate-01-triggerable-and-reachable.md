# Gate 01 — Triggerable and reachable

Verdict: **Partial** (profile/care/harvest/sale/removal reachable through public tools; winter injury via Night path; disease and frost-harvest gate unreachable; establishment unaffordable at the canonical opening).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tools / actions | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_status`, `get_perennial_profiles` (`perennial-blocks.ts#perennialBlockToolEntries`, registry orders 146.6–150.8). |
| Schema | `fieldId`/`field_id` aliases, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `cropLoadPct`, `yieldScore`, `lotId`/`lot_id`; all `additionalProperties:false`, `allOf` required-branch groups; `dry_run` accepted via `field_work` domain (registry.ts:235-253, dry-run.ts:59-78). |
| Registration / availability | `perennialBlockToolEntries` spread into `TOOL_REGISTRY` (`tools/registry.ts:89,159`); phase `M/A/E` for mutations, `*` for the two reads; `providerVisibleTools` hides only placeholders, not these live entries (`lat.md/tools.md:5-7`). No farm-state enable predicate gates the perennial group. |
| Handler | Each tool validates args/capacity then calls the matching engine function (`tools/registry/perennial-blocks.ts:201-236,271-293,333-355,390-419,431-438,474-502,537-549`). |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield`, `removeBlock`. |
| Scheduler / Night caller | Only winter injury is Night-driven: `agronomy.ts:1370-1375` → `winterInjuryStampedField`; `agronomy.ts:1845,2082-2088` carry the stamp. Care/harvest/sale/removal are agent-called; no scheduler work order is created. |
| Persisted state | `field.perennialBlock`, `state.structures[PERENNIAL-<fieldId>]`, `state.inventory[FRUIT-<fieldId>-<year>]`, ledger, `workedHoursToday`, `fieldHistory`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`. |
| Observation / alert | `get_perennial_status` (blocks + alert count + horizon warning), `perennialBlockAlerts`, `perennialBlockView`, `buildObservation` fan-in (`observe-views.ts:5049`). |
| Recovery action | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `disposePerennialFruitLot` (via donation/disposal tool paths), `remove_perennial_block`. |
| Buyer / disposal gate | `sellPerennialFruitLot` grade + instant-basis + lien gates; `disposePerennialFruitLot` flat cost, no lien; `donate` no lien (community.ts:1420-1510). |
| Ledger / NAV settlement | establish `equipment`/cash; care `labor`/cash; sale `cash`/`crop_sales`; disposal `losses`/cash; removal `cash`/`equipment`; NAV via `computeNav`/`forcedLiquidationNav`. |
| Exact source symbols | `perennial-blocks.ts#establishBlock/pruneBlock/thinFruit/harvestBlock/sellPerennialFruitLot/removeBlock`, `#perennialBlockToolEntries`, `#winterInjuryStampedField`; `agronomy.ts:1370`. |
| Evidence class | source-verified. |

## Reachable scenarios

1. **Omission — missed prune/dated thin.** Skip the tool inside days 345–60 / 110–170. The tools are reachable and simply not called; `perennialBlockAlerts` begins emitting `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` as soon as the season start passes (`perennial-blocks.ts:1678-1717`). Reachable by omission, not by a helper-only path.
2. **Delay / late window.** `pruneBlock` rejects outside `inWindow` (lines 524-526); `thinFruit` rejects outside 110–170 (582-584) and after `lastThinYearIndex === yearIndex` (585-587). The penalty is realised at the next harvest, not at the rejected call.
3. **Overload.** Public `thin_perennial_fruit {cropLoadPct}` accepts 0–100 (579-581); setting >70 persists load and lowers the harvest factor (1484-1487). Reachable but only by *paying* to overload — skipping thin leaves load at 70.
4. **Frost/winter exposure.** Night agronomy calls `winterInjuryStampedField` with the field's frost-kill min; grape is in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`water-rights.ts:1284`) with −2 °C (`weather.ts:79`). Reachable through the scheduler **only**; there is no public tool to stamp injury.
5. **Skipped harvest.** Bearing year passes with no `harvest_perennial_block`; `harvestBlock` cannot be replayed after the year rolls because the field mark and lot id are per-year. Reachable.
6. **Removal / bypass.** `remove_perennial_block` reachable with structure present and lien clear; relabel/duplicate/late calls are rejected by the sale/lot/lien guards.

## Unreachable / gated scenarios (gaps)

- **`frostHarvestGateForField` has no caller** anywhere in `src` (only its definition at `water-operations.ts:810-842`). `harvest_perennial_block` never reads a frost forecast or requires an override, so the block-aware frost *harvest* gate is dead despite the live Night *injury* stamp. Fix in `tools/registry/perennial-blocks.ts#harvest_perennial_block.invoke`: resolve field, call `frostHarvestGateForField(field, forecastMinC, override)`, reject `FROST_RISK` unless override, stamp the accepted risk.
- **Disease has no live writer.** `recordBlockDiseasePressure` (`perennial-blocks.ts:790-812`) has no caller across `src`; `ROTATION_PATHOGEN_HOST_GROUPS.grape = orchard_replant` (`crop-quality.ts:1675`) is consumed only by `orchardReplantSuccessorPressure` at `establishBlock:442-464`, which reads `fieldHistory` rows written by `removeBlock` (1391-1416). A fresh run therefore has no diseased block and no in-season spread path. Fix: wire a live authority or document replant-only carry.
- **Canonical opening cannot establish.** `establishBlock:435-438` requires 88,000,000¢ for the 40-acre `F-001` against 15,000,000¢ available; every call returns `INSUFFICIENT_FUNDS`. Consequence chains requiring an established block need a funded/injected opening; this is an economic reachability blocker (Critical), not a missing tool.
- **`recordBlockSkippedYear` has no caller** (854-896); the marker is only backfilled by a *later* `harvestBlock` (1032-1053). A skipped year with no subsequent harvest leaves no marker.

## Regressions

- **Positive:** with a funded 1-acre field, `establish_perennial_block {cropId:'grape',trainingSystem:'open_center'}` → `OK`, structure `PERENNIAL-<id>` at condition 100 resale 2,200,000¢; skip prune in a bearing year → `perennial:prune:<id>` alert with `enablingTool:'prune_perennial_block'`.
- **Negative:** canonical opening `establish_perennial_block` on `F-001` → `INSUFFICIENT_FUNDS`, state unchanged (no structure, no ledger line). `prune_perennial_block` on day 100 (outside 345–60) → `PRECONDITION_FAILED`. A `harvest_perennial_block` on a juvenile block → `NOT_BEARING`.
