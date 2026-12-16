# Breeding-genetics farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/47-breeding-genetics-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: the mating, breeding-window, sync/AI, embryo-transfer, culling and genetics-ledger paths are registered and live, but a successful embryo transfer leaves a permanent donor stamp that rewrites every later calf's genetics.
- Economic viability: **not established**. Genetic gain can be recorded within 365 days but its sale/NAV premium is small relative to transfer costs, and no fixed-seed lane measures it.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Mate selection | [stage-2-mate-selection.md](stage-2-mate-selection.md) | Fully functional |
| 3 Breeding windows | [stage-3-breeding-windows.md](stage-3-breeding-windows.md) | Fully functional |
| 4 Assisted reproduction | [stage-4-assisted-reproduction.md](stage-4-assisted-reproduction.md) | Partially functional (High donor-stamp defect) |
| 5 Culling | [stage-5-culling.md](stage-5-culling.md) | Fully functional |
| 6 Ledger bounds | [stage-6-ledger-bounds.md](stage-6-ledger-bounds.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
