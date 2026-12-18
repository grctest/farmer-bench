# Manure management plan (`mmp`) entity audit — current-source re-run

- **Prompt:** `prompts/plan-prompt/manure-05-manure-management-plan.md`
- **Entity:** manure management plan (MMP compliance; `mmp_required | safo_exempt`), including the mass and waste duties whose AU/capacity/filing state it prices.
- **Evidence frame (recorded, not executed):** fixed seed `1`, `standard` ruleset, default opening scenario, 365-day / 1,460-tick horizon, four phases/day.
- **Method:** source-first static audit of current `src/` and the allowed design docs. No `bun test`, no full check chain, no live model/provider API, and **no fixed-seed dispatcher probe** (not authorized). Runtime behavior was **not re-probed**; every current claim is **source-verified**. Prior text in this folder is treated as **historical** only.

## Overall verdict

**Partially functional.**

- **Technical support (separate):** the MMP loop is substantially live — `file_report(report_type=mmp)` charges and records initial/annual filings; `mmpCadenceStatus`/`mmpCadenceView` compute due/overdue years; `sweepMmpDeadlines` posts a once-only 10%-capped late penalty and a dated, non-destructive notice with an actionable tool; `manureManagementStatus` returns the required live classification and filing/update status; Night fill, overflow fine, haul/compost/land-return, setbacks/winter gates, observation and NAV buckets all have live callers. Two High findings keep it short of fully functional: the advertised emergency winter-spread variance has **no in-run writer**, and NAV **double-counts the already-paid filing fee** as a liability for the retention window.
- **Economic result (separate):** **not established.** Source arithmetic confirms 25,000¢ initial + 15¢/AU annual, bounded by 1,500¢ min / 50,000¢ cap, plus a 25,000¢ construction permit at 1,000 AU and a 10% late penalty capped at 45,000¢. No fixed-seed 365-day run was performed, so no entity profitability, cash path or "second season" claim is made. The NAV double-count is a source-derived defect, not a runtime measurement.

## Findings by severity

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 2 | MMP-H1, MMP-H2 |
| Medium | 4 | MMP-M1, MMP-M2, MMP-M3, MMP-M4 |
| Low | 8 | MMP-L1 … MMP-L8 |
| **Total** | **14** | |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regression scenarios, and [verification.md](verification.md) for the file/symbol coverage and limits. A [Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit) subsection records which historical caveats no longer hold.

## Stage documents (one per section-3 stage)

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and registration | [stage-01-identity-registration.md](stage-01-identity-registration.md) | Partially functional |
| 2 | Daily generation and storage dynamics | [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md) | Fully functional (source) |
| 3 | Hauling, composting and land return | [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md) | Partially functional |
| 4 | Compliance and deadlines | [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md) | Partially functional |
| 5 | Application gates and setbacks | [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md) | Partially functional |
| 6 | Live path versus advisory | [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md) | Fully functional (honest limits) |
| 7 | Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Fully functional |
| 8 | Failure modes and recovery | [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md) | Partially functional |
| 9 | Profit, invariants and repeatability | [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md) | Not verifiable (runtime) |

A compact cross-stage matrix is in [stages.md](stages.md).

## Top findings

1. **MMP-H1 (High):** `manureVarianceActive` is the advertised sole winter-spread exemption for >500 AU liquid CFO manure, but no registered tool, scenario or Night path ever writes `extendedSystems.manureVariances` — the capability is dead.
2. **MMP-H2 (High):** `complianceLiabilityNavValueCents` adds each filing's already-paid `feeCents` to NAV `obligations` for the whole retention window, double-counting a cash expense already settled at filing.
3. **MMP-M1 (Medium):** filing and fee collection are explicitly `simulation_recorded_unverified` / `implemented_provisional_simulation_only` / `not_performed` — honest, but no external submission or verification exists.
