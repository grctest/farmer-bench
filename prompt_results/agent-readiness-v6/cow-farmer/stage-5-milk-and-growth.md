# Stage 5 — Milk and growth

**Question:** Does collected milk reach Wood's curve, components/SCC, tank cooling and dump state at settlement, and is the parlor/robot gate reachable?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `dailyMilkKg` consumes calibrated Wood curve | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` line 62 calls `woodLactationYieldLbPerDay` (`calibrated-livestock.ts:156`) at line 70 | source-verified | Pass |
| `dairyTankTick` has a live tick caller | `engine/livestock-tick.ts:1179` calls `dairyTankTick` (`dairy-operations.ts:343`) | source-verified | Pass |
| `shouldDryOff` at 305 days is used by tick and breeding | `dairy-operations.ts#shouldDryOff` line 539; `livestock-tick.ts:855`, `livestock-breeding.ts:257`, `observe-alerts.ts:1328` | source-verified | Pass |
| Component pricing is used at sale | `dairy-operations.ts#milkComponentPricing` line 727; `tools/livestock/registry-livestock-sales.ts:947` | source-verified | Pass |
| Tank temps, cooler sizing and dump share are live | `COOL_TANK_COST_CENTS`, `servicedCoolerCapacityCPerTick`, `tankDumpShare`, `milkSpoilageShare` in `dairy-operations.ts` (lines 206,193,317,397); consumed by `livestock-tick.ts:1179` | source-verified | Pass |
| `manage_dairy` actions exist (status/cool_tank/service_cooler) | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` lines 1676–1843 | source-verified | Pass |
| Beef growth uses persisted age/weight | `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` line 153, `#advanceReproduction` line 402 | source-verified | Pass |
| `manage_markets weight` / `growth_curve` / `age_class` registered | `animal-care.ts` / `registry-livestock-depth.ts` entries | source-verified | Pass |

## Trace

- **Public tools:** `manage_livestock collect|set_milking|dry_off|growth_curve|age_class`; `manage_dairy` actions `get_dairy_status`, `cool_tank`, `service_cooler`, `bind_tank`; `manage_markets weight`.
- **Handler:** dairy collect computes `dailyMilkKg` × `missedMilkingFactor` × shell/SCC gates; sale uses `milkSettlementValueCents` (`dairy-operations.ts:674`).
- **Engine mutation:** herd lactation day, tank temperature, cooler stamp, milk inventory lots with graded quality.
- **Night caller:** `dairyTankTick` in livestock tick; parlor/robot capacity from `engine/scheduler/capacity.ts#parlorHoursForState` line 248.
- **Observation:** `manage_dairy action:get_dairy_status` reports tank temperature, installed/required cooler capacity and dump share.
- **Ledger/NAV:** cooler service and cool-down charges post to cash; milk lots valued at state-derived quality.

## What works

Calibrated dairy values are genuinely consumed: the Wood curve drives daily milk, SCC/components drive settlement, and tank cooling/dump share is ticked and charged. The parlor/robotic-milker capacity is derived from state rather than a caller label, and dry-off is a live engine rule. Beef growth uses persisted age/weight curves.

## What is broken or missing

The three capabilities named in the prompt (`get_dairy_status`, `cool_tank`, `service_cooler`) are **actions on `manage_dairy`**, not standalone tools. An agent using tool-name discovery alone will not find them. The parlor/robot gate depends on a delivered, serviceable bulk-tank machine; the bind action (`bind_tank`) must be called before cooling works, adding a hidden prerequisite to the cold chain.

## Fix

Register aliases `get_dairy_status`, `cool_tank`, `service_cooler` as provider-visible tools delegating to the `manage_dairy` handler (or publish them in `get_profit_levers` prerequisites), and include `tankBound` / `enablingTool: 'manage_dairy action=bind_tank'` in `get_herd_status` for dairy herds.

## Regression scenarios

- **Positive:** bind a delivered bulk tank, service the cooler, run Night; tank temperature stays at target and milk settles at premium grade.
- **Negative:** cool without a bound tank returns `PRECONDITION_FAILED` with `enablingTool: manage_dairy action=bind_tank` and no cash mutation.
