# Stage 10 — NAV, resale and repeatability (`egg_collector`)

**Gate: pass with Low gap A-F3.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital marked once to condition | `scoring.ts#automationCapitalCents` (220–229), NAV bucket (588, 620, 672) | source-verified |
| No cash-resale tool | grep: no `sell_automation` in `src/` | source-verified |

## Complete trace

`automationCapitalCents` adds 3,200,000¢ × condition/100 into one `automation` NAV bucket (672, included at 694/717); no double count with structure/power. No `sell_automation` action exists → A-F3 [Low]. Year stamps (31–40, 383–441) make second-season maintenance idempotent and preserve rule/condition state; not re-run. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 10 — NAV, resale and repeatability (`egg_collector`)** is **fully functional** against current source. Live symbols for this path include `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
