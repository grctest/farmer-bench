# Beneficial-insects farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/61-beneficial-insects-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: profiles, releases, suppression and crop narrowing are registered and live; consuming a beneficial input lot leaves its stored value on the books, and no beneficial targets common greenhouse pest guilds.
- Economic viability: **not established**. Release cost versus suppressed pressure is unmeasured; the retained lot value distorts it.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Profiles | [stage-2-profiles.md](stage-2-profiles.md) | Fully functional |
| 3 Release | [stage-3-release.md](stage-3-release.md) | Partially functional |
| 4 Suppression | [stage-4-suppression.md](stage-4-suppression.md) | Fully functional |
| 5 Neutrality | [stage-5-neutrality.md](stage-5-neutrality.md) | Fully functional |
| 6 Spray interplay | [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
