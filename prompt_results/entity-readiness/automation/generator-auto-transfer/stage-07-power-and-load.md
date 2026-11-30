# Stage 7 — Power and load (`generator_auto_transfer`)

**Gate: fully functional (source-verified), with shared schema gap A-F1.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| 0 kW load from profile | `automation-profiles.ts:154` → `automation-assets.ts#automationLoadKw` (259–267) | source-verified |
| Auto-transfer gating | `power-system.ts#generatorUsable` (124–141), `#powerAvailable` (155–164) | source-verified |
| 0.05 L/kW-night burn; 2-night alert | `power-system.ts#GENERATOR_BURN_L_PER_KW_NIGHT` (81), `#GENERATOR_LOW_RESERVE_NIGHTS` (91), `#lowGeneratorReserveAlert` (605–628) | source-verified |

## Complete trace

The switch draws 0 kW, so it never trips `automationLoadWithinBackup`. `generatorUsable` requires auto-transfer, positive kW/fuel, a healthy infrastructure generator, and (when assets exist) a serviced `generator_auto_transfer` switch (135–140). `report_grid_outage` sets `gridUp:false` for bounded nights; `advancePowerNight` burns `generatorNightFuelLitres` (0.05 L/kW-night with 1-L floor, 203–225) and posts fuel; `lowGeneratorReserveAlert` (2-night threshold) is live via `operations.ts:1039` and `observe-views.ts:2656`. **A-F1 [Low]:** `get_power_status` reads `generatedKwh` (`operations.ts:1009`) but its generated closed schema omits it. See `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 7 — Power and load (`generator_auto_transfer`)** is **mostly functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. Fully functional now: reserve alarms and condition alerts have live status/observation callers. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
