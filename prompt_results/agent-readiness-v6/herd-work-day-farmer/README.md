# Herd-work-day farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/54-herd-work-day-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: scheduling, weighing, trimming, drench decisions and the Night cold chain are registered and wired; a scheduled session charges cash with no queued work-order path, and ignored operator-skill arguments are not disclosed on success.
- Economic viability: **not established**. Sessions cost cash; their effect on cull value and condition is real but unmeasured across a season.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Booking | [stage-2-booking.md](stage-2-booking.md) | Partially functional |
| 3 Weigh sessions | [stage-3-weigh.md](stage-3-weigh.md) | Fully functional |
| 4 Drench decisions | [stage-4-drench.md](stage-4-drench.md) | Fully functional |
| 5 Cold chain | [stage-5-cold-chain.md](stage-5-cold-chain.md) | Fully functional |
| 6 Condition follow-through | [stage-6-condition.md](stage-6-condition.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
