# Compaction-trafficability farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/59-compaction-trafficability-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: trafficability, drainage assist, work windows, tillage and compaction effects are registered and live; trafficability gating is duplicated across paths rather than shared, and the override has no prerequisite.
- Economic viability: **not established**. Waiting and drainage costs versus avoided compaction are real; no fixed-seed lane measures them.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Wait-or-go | [stage-2-wait-or-go.md](stage-2-wait-or-go.md) | Partially functional |
| 3 Drainage assist | [stage-3-drainage-assist.md](stage-3-drainage-assist.md) | Fully functional |
| 4 Tillage interaction | [stage-4-tillage.md](stage-4-tillage.md) | Fully functional |
| 5 Compaction pricing | [stage-5-compaction-pricing.md](stage-5-compaction-pricing.md) | Fully functional |
| 6 Windows | [stage-6-windows.md](stage-6-windows.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
