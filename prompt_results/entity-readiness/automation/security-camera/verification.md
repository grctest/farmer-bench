# Verification — Security camera (`security_camera`)

## Method

Direct reads of current `src/` and non-test `lat.md/`. No `bun test`, full check chain, live provider, or dispatcher probe (none authorized). Source findings formed before consulting prior reports.

## Evidence classification

| Class | Used for |
| --- | --- |
| source-verified | All 12 stage gates, all 3 current findings, all resolved items |
| committed-artifact | `CHANGELOG.md` remediation entries |
| runtime-probed | None — runtime **not re-probed** |
| historical | Prior claims that no longer reproduce (resolved section only) |

## Cross-checks performed

- Profile (161–171): 400,000¢, 30,000¢, 0.5 kW, 0.1 h saved, 0 h still required, min 0 acres, `security` — profile-derived.
- Honest notice-only effect (528–538) confirmed; NOT treated as the whole loop.
- `installedSecurityCameras` gate (277–284), `CAMERA_LOSS_SHARE = 0.25` and `theftDeterrenceFactor` clamp [0.05,1] (`farm-security.ts:63, 463–467`), theft-night consumer (`finance/transfers-night.ts:173`) confirmed.
- `NO_OP_EFFECT_CODES` contains `AUTOMATION_SECURITY_MONITORED` (58) and wear condition (134–140) → C-F1.
- Generated schema + JSON row parsed → A-F1; `sell_automation` grep absent → A-F3.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass. Condition/service gate: Fail (C-F1). Repeatable/economical: Technical partial; economics not verifiable.

## Bottom line

Technical support: **partial** (C-F1 Medium plus two Low gaps). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.
