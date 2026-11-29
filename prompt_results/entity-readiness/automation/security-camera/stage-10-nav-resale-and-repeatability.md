# Stage 10 — NAV, resale and repeatability (`security_camera`)

**Gate: pass with Low gap A-F3.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Capital marked once to condition | `scoring.ts#automationCapitalCents` (220–229), NAV bucket (588, 620, 672) | source-verified |
| No cash-resale tool | grep: no `sell_automation` in `src/` | source-verified |

## Complete trace

`automationCapitalCents` adds 400,000¢ × condition/100 into one `automation` NAV bucket (672, included at 694/717); no double count with structure/power. No `sell_automation` action exists → A-F3 [Low]. Year stamps (31–40, 383–441) make second-season maintenance idempotent; duplicate guard (154–161) prevents a second camera install. Not re-run. Evidence: source-verified; runtime not probed.
