# Stage 5 — Failure interaction (failed bins/silos raising nightly shrink via power/infrastructure)

## Intended behavior (design)

`lat.md/land-water#Land, leases, and water#Farm utilities` says failed grain bins/silos raise nightly grain shrink through `failedStorageSpoilageFactor`, and lists `report_grid_outage` / `get_power_status` for the power seam. `src/farmbench/engine/infrastructure-assets.ts` owns bin/silo inspection and failure rolls. A steward should detect a failed bin, repair it, and avoid the extra shrink.

## What works now

- `INFRASTRUCTURE_ASSET_KINDS` includes `silo` and `grain_bin` (`src/farmbench/engine/infrastructure-assets.ts:18-31`); `infrastructureDueDay` gives them 210/160-day inspection dates (`:96-99`).
- Failure rolls are live: `advanceInfrastructureNight` (`src/farmbench/engine/infrastructure-assets.ts:417-497`) seeds overdue/condition-driven failures and posts `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices; it is called in the Night system via `automation.ts:66` (`advancePowerNight(advanceInfrastructureNight(...))`).
- The spoilage factor is live and applied *regardless of ruleset*: `failedStorageSpoilageFactor` (`src/farmbench/engine/infrastructure-assets.ts:283-288`, step `FAILED_BIN_SPOILAGE_STEP = 0.25`, cap 2x) is multiplied into `prepMultiplier` at `src/farmbench/engine/market-system.ts:217-219` for stored bushel lots.
- Tools are reachable and usable: `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status` (`src/farmbench/tools/registry/infrastructure.ts:17-164`). **Probe:** `get_infrastructure_status` returned an injected failed `grain_bin`; the night pass emitted `INFRASTRUCTURE_FAILED` notices each night, and the stored lot shrank. `report_grid_outage`/`get_power_status` also exist (401-tool discovery).

## What is broken / missing now

- **BS-06 (Medium): dormant by default.** The canonical opening seeds no infrastructure inventory (`src/farmbench/engine/scenario.ts:440-449`), so on a fresh seed-1 run `failedStorageSpoilageFactor` is always 1 — a steward must first register grain_bin/silo assets (their existence as a tool is undocumented for bins: `register_infrastructure_asset`'s description at `src/farmbench/tools/registry/infrastructure.ts:25-26` still says only "ditch, culvert, lane or field-entrance").
- **BS-06 (cont.): immaterial even when live.** A failed bin adds only +0.25×0.001 = +0.025% extra daily shrink; at a 500 bu lot this is 0.125 bu/night, which rounds away to the same 1 bu/night as an unfailed bin (probe: 500→499→498→497 with a failed bin present). The power/infrastructure path is real but too small to change a storage decision or reward inspection.
- No enabling tool is attached to `INFRASTRUCTURE_FAILED` notices (`noticeEnablingTool`, `src/farmbench/engine/observe.ts:1953-1966`), so the agent is not pointed at `repair_infrastructure_asset`.

## Exact fixes

1. Seed grain_bin and silo infrastructure records in the canonical opening (`src/farmbench/engine/scenario.ts:407-455`) so the failure/shrink seam is live on seed 1.
2. Increase `FAILED_BIN_SPOILAGE_STEP` (`src/farmbench/engine/infrastructure-assets.ts:280`) or apply the factor to the wet-bin/silo-heating loss rate so a failed bin has a material, observable economic effect; document the calibration in `lat.md/land-water#Farm utilities`.
3. Update the `register_infrastructure_asset` description (`src/farmbench/tools/registry/infrastructure.ts:25-26`) to list silos/grain bins, and add `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset` to `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1953-1966`).
