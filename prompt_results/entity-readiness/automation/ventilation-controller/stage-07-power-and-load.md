# Stage 7 — Power and load (`ventilation_controller`)

**Gate: fully functional (source-verified), with shared schema gap A-F1.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| 4 kW from profile | `automation-profiles.ts` (106) → `automation-assets.ts#automationLoadKw` (259–267) | source-verified |
| Backup capacity gate | `#automationLoadWithinBackup` (270–274) | source-verified |
| Grid/generator gating | `power-system.ts#powerAvailable` / `#generatorUsable` (124–164) | source-verified |
| Outage reporting and fuel burn | `#reportGridOutage` (167–196), `#advancePowerNight` (232–281) | source-verified |
| Agent can see load and next tool | `operations.ts#get_automation_status` (955–957), `#get_power_status` (1001–1057) | source-verified |

## Complete trace

- **Exposed/reachable:** `report_grid_outage` (phase `*`) validates 1–30 days; `get_power_status` reports grid, generator, backup load, `lowReserveAlert` and enabling tools.
- **Executed:** Night rule and asset loops both gate on `powerAvailable(next) && automationLoadWithinBackup(next)` (547, 601); a grid-down farm with insufficient generator emits `power_unavailable` and a `POWER_UNAVAILABLE` notice naming `refuel_generator` / `buy_automation`.
- **Effective:** `powerAvailable` (155–164) returns true with grid up or when a usable generator carries `installedAutomationLoadKw`; `generatorUsable` (124–141) requires auto-transfer, positive kW and fuel, a healthy infrastructure generator, and (when automation assets exist) a serviced `generator_auto_transfer` switch.
- **Observed:** status tools expose `totalLoadKw`, `loadWithinBackup`, `backupCapacityKw`, `powerAvailable`, `lowReserveNights`, `lowReserveAlert`. `lowGeneratorReserveAlert` (605–628) is consumed live by `operations.ts:1039` and `observe-views.ts:2656` — **not test-only**.
- **Gap A-F1 [Low]:** `get_power_status` handler reads optional `generatedKwh` (line 1009) for a standalone-surplus preview, but the generated closed `inputSchema` is built from `input-schema-fallbacks.json#tools["get_power_status"] = ["action"]` (`registry.ts#fallbackInputSchema` 256–269, generated at 588–632) with `additionalProperties:false`. A schema-following provider cannot pass the argument. See `findings-and-fixes.md`.
- **Evidence:** source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 7 — Power and load (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
