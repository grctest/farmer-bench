# Maintenance-shop farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/45-maintenance-shop-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: the shop tools are registered and the Night service path is live, but the provider schema hides three handler arguments, completed jobs are never pruned against a 12-job invariant, and the shop repair quote uses a different value basis than the NAV it restores.
- Economic viability: **not established**. The preventive-vs-reactive comparison is dominated by the overpriced repair basis; no fixed-seed lane measures it.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Parts | [stage-2-parts.md](stage-2-parts.md) | Fully functional |
| 3 Scheduling | [stage-3-scheduling.md](stage-3-scheduling.md) | Partially functional |
| 4 Repair jobs | [stage-4-repair-jobs.md](stage-4-repair-jobs.md) | Partially functional (Critical basis defect) |
| 5 Breakdown avoidance | [stage-5-breakdown-avoidance.md](stage-5-breakdown-avoidance.md) | Fully functional |
| 6 Value effects | [stage-6-value-effects.md](stage-6-value-effects.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

Every claim is labeled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
