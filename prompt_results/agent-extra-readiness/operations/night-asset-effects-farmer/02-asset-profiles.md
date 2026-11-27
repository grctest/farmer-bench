# Stage 2 — Asset profiles

## Question

Does `AUTOMATION_ASSET_PROFILES` define each asset's effect rule and wear/maintenance cost, and are those published fields actually consumed by runtime decisions?

## Intended contract (docs)

`lat.md/scheduler.md#Capital automation` (lines 59–61): a purchased asset is the priced equipment that executes standing rules; `buyAutomationAsset` gates purchases on enterprise scale and posts capital to the ledger; every profile records `labourHoursStillRequiredPerDay`; each executed night wears the asset one point; `serviceAutomationAsset` restores it. `lat.md/land-water.md#Farm utilities` (line 55) adds that grid/generator power is the utility prerequisite.

## What works

- `AUTOMATION_ASSET_PROFILES` (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset:207-274` via `:53-157`) is the single source for `capitalCents`, `annualMaintenanceCents`, `powerKw`, `minScale`, `scaleBasis`, `ruleKind` and `generationKw/fuelReserveL`. P1 published all nine kinds with concrete values (e.g. `auto_feeder` 2,500,000c capital / 180,000c service / 3 kW; `robotic_milker` 18,000,000c / 900,000c / 6 kW).
- Capital and service post real balanced ledger entries: `buyAutomationAsset:233-261` debits `equipment` / credits `cash`; `serviceAutomationAsset:347-372` debits `equipment` / credits `cash` for `annualMaintenanceCents`. P3 measured a service charge of `180000c` and condition `0→100`.
- Scale/cash gates are live: P3/P7 observed `SCALE_NOT_MET` for `grain_dryer_controller` and `egg_collector` on a 60-head/40-acre farm, and `INSUFFICIENT_FUNDS` for the robotic milker on stock cash.
- The `ruleKind` field genuinely maps assets to effects: `assetForRule:317-330` selects by `AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind === ruleKind`, and `applyAutomationEffect:451-489` switches on the same kind.

## What is broken or missing for an AI agent

- **`powerKw` is cosmetic.** A repo-wide grep finds `powerKw` only at its declaration (`automation-assets.ts:34`) and the nine literals (`:60,71,82,93,104,115,126,139,150`). No runtime consumer sizes load, checks demand, or limits how many assets may run. The published "power requirement" cannot change any decision.
- **`hoursSavedPerDay` / `labourHoursStillRequiredPerDay` are notice-only.** `labourHoursStillRequiredPerDay` is interpolated into the `asset_executed` reason at `automation.ts:248`; `hoursSavedPerDay` has no caller. P4 B2's notice text is `asset_executed:security_camera:0h_hands_required` — a string, not a crew-hour reservation.
- **Wear cost is independent of effect value.** `useAutomationAsset:281-304` always subtracts one point; nothing in the profile or effect path prorates wear by work done (see stage 5 and finding F2).

## Fix

1. Sum `powerKw` across serviced assets and gate `src/farmbench/engine/power-system.ts#powerAvailable` / `#generatorUsable` on `generatorKw >= totalLoadKw`, emitting a `POWER_LOAD_EXCEEDED` notice naming the shortfall — or remove `powerKw` from the published profile and document power as a single farm-wide switch.
2. Consume `labourHoursStillRequiredPerDay` in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (reserve/charge crew hours) or explicitly mark both labour fields advisory in `AUTOMATION_ASSET_PROFILES` and `lat.md/scheduler.md#Capital automation`.

## Evidence citations

`--seed 1` P1 `profileKinds`/`profileSample`; P3 `service.data.costCents:180000`; P7 `robot.code:'INSUFFICIENT_FUNDS'`; `src/farmbench/engine/automation-assets.ts:53-157,207-274,281-304,317-374`; grep result `powerKw → declaration + literals only`; `lat.md/scheduler.md#Capital automation`.
