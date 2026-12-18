# Stage 1 - Orientation

- **Lens:** does the agent see cut-flower lots, grades, cull counts, compost windrows, waste duties and food-safety blocks before it routes anything?
- **Fixed seed:** `--seed 1` (`createRun({ seed: '1' })`)
- **Probe command:** `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts`
- **Observed ledger delta:** none - this stage is read-only; the probe performs no sale or disposal, so cash, receivables and NAV are unchanged.
- **Verdict:** `advisory-only` - the flower economics are published, but the disposal boundary (duty kinds, compost feedstock, cull capacity) is not.

## Intent in the docs

`lat.md/tools.md` says a bounded `opportunities` list is selected from `profit-opportunities.ts#visibleProfitOpportunities` and that Night notices with deadlines reach the deadline wall. `lat.md/flowers.md#Cooler capacity and enterprise budget` says `flowerEnterpriseObservation` publishes margin, cull share and enabling tools for the observation layer. `lat.md/environmental-systems.md#Waste handling` says windrows carry feedstock species, finished/lost mass and owner hours, surfaced through `manureAlerts`.

## What the code does

- `src/farmbench/engine/observe-views.ts#buildObservation` calls `flowerEnterpriseObservation(state)` at line 5342 and places the view in the observation at line 6050. The view (`src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`) carries the grade ladder, `cullBunches`, `cullSharePct`, demand cap/headroom and `enablingTools: ['manage_storage action=hold_flowers', 'sell_direct']`.
- Storage rows for flower lots are emitted by `src/farmbench/engine/observe-views-slices.ts` lines 169-173 and 262-277, but only for lots that already carry `storageStructureId` (or produce handling). An unheld flower lot - including a cull lot that has never been in a cooler - is absent from the storage slice. The slice's `enablingTool` for a held flower lot is `process_value_added_batch`, not `sell_direct` or `hold_flowers`.
- Manure windrows are exposed only through `manage_manure action=status` (`src/farmbench/tools/registry/manure-storage.ts` lines 240-257), which publishes `id`, `feedstockKg`, `turnCount`, `temperatureC`, `cured` - but not `feedstockSpeciesId`, `finishedKg` or `lostKg`. `src/farmbench/engine/observe-views.ts` line 5062 folds `manureAlerts(state)` into the observation, so turn-due alerts are visible, but the mass bound is not.
- `get_waste_status` (`src/farmbench/tools/registry/operations.ts` lines 74-134) reports only whether the scheduled pickup is due. It does not publish the `WasteDutyKind` list, a per-kind cost, or any standing exposure.
- Food-safety blocks are readable through `get_food_safety_status` (`src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`, per `lat.md/tool-catalog.md`).

## What works

- The agent can see the flower grade ladder with haircuts (`gradeLadder`), cull bunches on hand, cull share, and the annual florist demand headroom before deciding to sell.
- Held flower lots expose `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct`, stem length and bloom count in the storage slice, so a sale decision has real quality facts.
- Compost turn-due alerts and MMP cadence do reach the observation through `manureAlerts`.

## What is broken or missing

1. **The disposal boundary is not observable.** No observation field reports flower-cull waste duties, because none exist (Stage 5), and no field reports a compost feedstock balance an agent could route cull into (Stage 4). An agent can see that it holds cull bunches but not what the lawful next action costs.
2. **Unheld flower lots are invisible in the storage slice.** A freshly cut cull lot has no `storageStructureId`, so it only appears in `get_inventory`, not in the storage readout that carries vase-life and grade context.
3. **The flower enabling-tool hint is wrong for held lots** - `process_value_added_batch` is offered where the economical action is a sale (`sell_direct`) or disposal.

## Fixes

- Add a `flowerDisposalView` to `buildObservation` that reports cull bunches by grade, the paid-disposal cost (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`), the compost option (if wired) and the applicable waste duty; source it from `flower-enterprise.ts` state, not a new parallel read.
- Include unheld flower lots in the storage slice (key on `isFlowerLot(lot)` in addition to `storageStructureId`).
- In `observe-views-slices.ts`, set the flower `enablingTool` from the lot's persisted grade: `sell_direct` for sound, disposal tool for cull.
- Publish `feedstockSpeciesId`, `finishedKg` and `lostKg` in `manage_manure action=status`.

## Symbols inspected

`src/farmbench/engine/observe-views.ts#buildObservation` · `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` · `src/farmbench/engine/observe-views-slices.ts` (flower storage rows) · `src/farmbench/engine/observe-views.ts` (`manureAlerts` join) · `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` · `src/farmbench/tools/registry/operations.ts#get_waste_status` · `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`
