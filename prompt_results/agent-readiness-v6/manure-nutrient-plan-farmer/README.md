# Manure-nutrient-plan farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: MMP filing/fees, storage, application, hauling, compost and Night deadlines are registered and wired; the status readout and the Night enforcement disagree on the grace window, and the generic filing fallback prices penalties from a caller value it also labels ignored.
- Economic viability: **not established**. Nutrient return and fees are real, but no fixed-seed compliant-vs-neglect lane measures them.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Plan and fees | [stage-2-plan-fees.md](stage-2-plan-fees.md) | Fully functional |
| 3 Storage | [stage-3-storage.md](stage-3-storage.md) | Fully functional |
| 4 Application | [stage-4-application.md](stage-4-application.md) | Fully functional |
| 5 Haul and compost | [stage-5-haul-compost.md](stage-5-haul-compost.md) | Fully functional |
| 6 Deadlines | [stage-6-deadlines.md](stage-6-deadlines.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
