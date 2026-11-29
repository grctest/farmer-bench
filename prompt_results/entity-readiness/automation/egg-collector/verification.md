# Verification — Egg collector (`egg_collector`)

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

- Profile (136–147): 3,200,000¢, 200,000¢, 2 kW, 1.25 h saved, 0.5 h still required, 200 layer head, `overnight_work_continuation`, `targetSpeciesIds:['layer']` — profile-derived.
- `autoEggCollection` constant `AUTO_EGG_DOZENS_PER_HEAD = 0.08` (39), dated lot id (148–167), hard-coded 320¢ (168) confirmed → E-F1.
- `applyAutomationEffect` egg branch (516–517) and live caller confirmed.
- Generated schema + JSON row parsed → A-F1; `sell_automation` grep absent → A-F3.
- Live callers of the three "test-only" helpers confirmed.

## Gate summary

Exposed/Reachable/Executed/Effective/Observable/Settled: Pass with E-F1 and A-F3 caveats. Repeatable/economical: Technical pass; economics not verifiable.

## Bottom line

Technical support: **yes**, with three Low gaps (E-F1, A-F1, A-F3). Economic viability: **not verifiable**. Overall verdict: **Partially functional**.
