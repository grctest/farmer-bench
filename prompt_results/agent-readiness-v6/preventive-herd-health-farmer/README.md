# Preventive herd-health farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/48-preventive-herd-health-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: programme scheduling, due gating, diagnostics, vaccination and the Night cold-chain pass are registered and live; two observability/care-ledger gaps remain.
- Economic viability: **not established**. Preventive spend is real, but no fixed-seed complete-vs-gap programme lane measures its return.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Scheduling | [stage-2-scheduling.md](stage-2-scheduling.md) | Fully functional |
| 3 Diagnostics | [stage-3-diagnostics.md](stage-3-diagnostics.md) | Fully functional |
| 4 Vaccination routing | [stage-4-vaccination-routing.md](stage-4-vaccination-routing.md) | Partially functional |
| 5 Cold chain | [stage-5-cold-chain.md](stage-5-cold-chain.md) | Fully functional |
| 6 Coverage | [stage-6-coverage.md](stage-6-coverage.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
