# Findings and fixes - resilient power and automation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## M-39-1 - Medium - Backup power works without the `generator_auto_transfer` asset

- **Evidence (SV):** `src/farmbench/engine/power-system.ts#generatorUsable` (lines 137-157): after checking the `autoTransfer` flag, kW, fuel and infrastructure factor, it returns `true` when the automation-asset list is absent or contains no `generator_auto_transfer`; the asset only matters when present (condition > 0). `#powerAvailable` uses that predicate. The polarity in the earlier note was backwards: the switch is not required, rather than always-on.
- **Impact:** the agent can run backup power without buying the capital asset that the power model advertises, so the resilience investment is optional for functionality and only affects NAV/maintenance. This is economically favourable to the agent but misleading as a simulation of transfer equipment.
- **Fix:** require a serviced `generator_auto_transfer` asset for `generatorUsable` (returning false with a `needs_transfer_switch` reason and `enablingTool: buy_automation`), or document the generator as plug-and-play.
- **Positive regression:** with a generator but no transfer asset, `get_power_status` reports backup unavailable and an outage pauses automation.
- **Negative regression:** after buying the transfer asset, the same outage keeps automation running and burns fuel.

## F39-02 - Low - Power-continuity NAV bucket is opt-in and neutral by default

- **Evidence (SV):** `src/farmbench/engine/run-config.ts#powerAvailabilityBucketEnabled` gates `src/farmbench/engine/power-system.ts#applyPowerAvailabilityBucket`; without it `environmentalQualityBreakdown` prices the neutral value.
- **Impact:** an agent's resilience investment is invisible to NAV unless the run enables the bucket, so the profit signal is muted in default runs.
- **Fix:** enable the bucket by default in new runs (or document it as an explicit scenario flag).
- **Positive regression:** an outage with automation installed writes down the bucket when enabled.
- **Negative regression:** the same state with the flag off scores identically to before.

## F39-03 - Low - Automation maintenance is charged per year stamp but the sale residual is condition-based

- **Evidence (SV):** `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` bills once per asset-year; `sellAutomationAsset` clears generator capacity/fuel/switch. Residual value reads condition.
- **Impact:** an asset can be serviced and sold in the same year; the charge is not prorated. Normal accounting, but worth disclosing.
- **Fix:** disclose the annual maintenance in the sale quote.
- **Positive regression:** the sale quote shows the paid-through year.
- **Negative regression:** selling before the charge posts no double debit.
