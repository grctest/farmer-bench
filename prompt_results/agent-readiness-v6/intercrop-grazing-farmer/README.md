# Intercrop-grazing farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/60-intercrop-grazing-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: planting, grazing, termination, alerts and status are registered and mutate real state; but grazing mints herd feed value and manure far beyond the forage removed and the cash paid.
- Economic viability: **not established** (and currently distorted upward by the mint); no fixed-seed lane reconciles the companion cycle.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Planting | [stage-2-planting.md](stage-2-planting.md) | Fully functional |
| 3 Grazing | [stage-3-grazing.md](stage-3-grazing.md) | Not functional (Critical NAV mint) |
| 4 Termination | [stage-4-termination.md](stage-4-termination.md) | Partially functional |
| 5 Herd accounts | [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Not functional (same mint) |
| 6 Cash-crop interplay | [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
