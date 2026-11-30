# Stage 10 — NAV, resale and repeatability (`generator_auto_transfer`)

**Gate: pass with Low gap A-F3.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital marked once to condition | `scoring.ts#automationCapitalCents` (220–229), NAV bucket (588, 620, 672) | source-verified |
| Installed capacity/fuel separate from NAV bucket | `power-system.ts#installGenerator` (322–366) | source-verified |
| No cash-resale tool | grep: no `sell_automation` in `src/` | source-verified |

## Complete trace

`automationCapitalCents` adds 2,800,000¢ × condition/100 into one `automation` NAV bucket (672, included at 694/717); installed kW/L live in power state, not a second capital posting. No `sell_automation` action exists → A-F3 [Low]. Year stamps (31–40, 383–441) make second-season maintenance idempotent; the generator install is one-time due to the duplicate guard (154–161). Not re-run. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 10 — NAV, resale and repeatability (`generator_auto_transfer`)** is **fully functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
