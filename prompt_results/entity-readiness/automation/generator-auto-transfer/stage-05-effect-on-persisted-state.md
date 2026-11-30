# Stage 5 — Effect on persisted state (`generator_auto_transfer`)

**Gate: pass — honestly notice-only, with real install seam.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `generator_auto_transfer` branch notice-only | `automation-effects.ts#applyAutomationEffect` (539–549) | source-verified |
| Real capacity/fuel installed at purchase | `automation-assets.ts#buyAutomationAsset` (212–218), `power-system.ts#installGenerator` (322–366) | source-verified |
| Fuel burn on carried outage | `power-system.ts#generatorNightFuelLitres` (218–225), `#advancePowerNight` (232–281) | source-verified |

## Complete trace

The Night effect returns state unchanged with `AUTOMATION_GENERATOR_READY`, explicitly stating the notice alone changes no state and that capacity/fuel were installed at purchase and backup burns only on a carried outage while the switch is serviced. The real state changes are: (1) `installGenerator` at purchase; (2) `advancePowerNight` burning `generatorNightFuelLitres` (0.05 L/kW-night, whole-litre floor) and posting a `utilities`/`cash` fuel entry. `generatorUsable` requires a serviced switch (`conditionPct > 0`, `power-system.ts:135–140`). This is an honest indirect seam, not a false claim of direct production. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (`generator_auto_transfer`)** is **fully functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
