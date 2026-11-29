# Verification — Grain dryer controller (`grain_dryer_controller`)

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

- Profile (113–135 region): 900,000¢, 70,000¢, 8 kW, 0.5 h saved, 0.25 h still required, 60 acres, `overnight_work_continuation` — all profile-derived.
- `autoGrainDrying` target 15% (313), provisional fallback (388–393) confirmed → D-F1; no invented per-night rate/per-point fee used (417–440).
- `applyAutomationEffect` dryer branch (526–527) and live caller confirmed.
- Generated closed schema + JSON row parsed → A-F1; `sell_automation` grep absent → A-F3.
- Live callers of the three "test-only" helpers confirmed.

## Gate summary

Exposed/Reachable/Executed/Effective: Pass with D-F1 caveat. Observable/recoverable: Pass. Settled/durable: Pass with A-F3. Repeatable/economical: Technical pass; economics not verifiable.

## Bottom line

Technical support: **yes**, with three Low gaps (D-F1, A-F1, A-F3). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.
