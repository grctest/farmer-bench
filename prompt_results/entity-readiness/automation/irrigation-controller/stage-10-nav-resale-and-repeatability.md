# Stage 10 — NAV, resale and repeatability (`irrigation_controller`)

**Gate: pass with Low gap A-F3.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital marked to condition once | `scoring.ts#automationCapitalCents` (220–229), NAV bucket (588, 620, 672) | source-verified |
| No cash-resale tool | grep: no `sell_automation` in `src/` | source-verified |
| Year stamps persist | `automation-assets.ts` (31–40), `#chargeAutomationAnnualMaintenance` (383–441) | source-verified |

## Complete trace

`automationCapitalCents` adds 1,200,000¢ × condition/100 into a single `automation` NAV bucket (line 672) included in totals (694, 717); no second structure/power posting of the same capital. A power-availability write-down (456) affects quality, not capital duplication. No `sell_automation` action exists → A-F3 [Low]. Year stamps make second-season maintenance idempotent and preserve rule/condition state; not re-run. Evidence: source-verified; runtime not probed.
