# Farm security controls (infrastructure asset entity) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Source-verified end to end: one closed control catalog, five registered tool entries, a single `theftDeterrenceFactor` authority, a once-keyed Night theft posting, observation/alerts and invariant validation. Install rejects duplicates specifically; patrol/investigation costs post once. |
| Economic viability | **Fails by construction.** The published theft event is low severity (2,500c) at 5% annual probability, so gross expected loss is ≤125c/year (≤312.5c at stress difficulty), while the cheapest control is 45,000c and a camera 400,000c + 30,000c/year. No control can pay back inside a 365-day horizon. |

## Audit frame (recorded before evidence)

| Choice | Value | Reason |
|---|---|---|
| Seed | `3` | Committed reference fallback seed (`lat.md/scoring.md` NAV/counterfactual evidence); not used as a profitability assumption. |
| Ruleset | `realism_v1` | The only ruleset (`src/farmbench/engine/run-config.ts#resolveRunConfig`). |
| Opening scenario | `standard` (canonical, empty seed) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`. |
| Horizon | 365 days / 1,460 ticks / 4 phases per day | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `lat.md/simulation#Phase clock`. |
| Runtime probe | **Not re-probed** | No fixed-seed dispatcher probe authorized. All dynamic claims are source-derived or committed-artifact; none is runtime-probed. |

No seed-1 or generic reference profitability was assumed. Source-derived arithmetic is used only to prove impossibility/defects, never to claim a dispatcher path succeeds.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Catalog identity](01-catalog-identity.md) | Fully functional |
| 2 | [Install](02-install.md) | Fully functional |
| 3 | [Patrol and alarm](03-patrol-alarm.md) | Fully functional |
| 4 | [Deterrence](04-deterrence.md) | Partially functional |
| 5 | [Settlement](05-settlement.md) | Fully functional (settlement mechanics); economic gate fails — see findings |

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 2 |

Top findings: `SEC-ECON-INFEASIBLE` (High), `SEC-STACK-FLOOR` (High), `SEC-ALARM-NO-LOSS-PATH` (Medium).

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

Back to top.
