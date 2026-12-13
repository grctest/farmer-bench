# Corn -> soybean rotation seam - individual-entity readiness audit

Prompt: `prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`
Target: `prompt_results/entity-readiness/crops/corn-soybean-rotation-seam/`
Evidence base: **source-only**. No runtime probe. Persona parameters: seed 42, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days - **not re-run**.

## Overall verdict

**Partially functional.**

- Technical support: field history is written once per crop year and bounded, the continuous-corn penalty is live at harvest, and the soybean legume N credit plus the harvest nutrient debit both run. But the rotation establishment quality (the soybean-year bonus) is computed only by a helper with no production caller, so in a default run the corn-to-soybean hand-off changes nothing except the history row and the nutrient balance.
- Economics: **not established** (no run).

## Findings summary

| Id | Severity | One line |
|---|---|---|
| CS-01 | High | `plantingRotationQuality` / `withPlantingHistoryQuality` have no production caller; `initialQuality` is never written from rotation, so the advisory penalty and the 2% legume-predecessor bonus never reach a stand. Only strict-mode rejection is live. |
| CS-02 | Low | The soybean legume N credit is a flat catalog constant (40 lb/ac), decoupled from the fixation that already reduced soil N uptake during growth and from the harvest N debit. |
| CS-03 | Low | A cover-crop termination row is overwritten by the cash crop in the same year (year-authoritative history), so a cover in the rotation is invisible to `yearsSinceHistoryCrop` and interval checks. |

Note: the prior caveat "CS-01 continuous-corn penalty has no live harvest caller" is **not reproducible** in current source - `harvestedYield` is called with rotation context at harvest (`src/farmbench/engine/crop-completion-harvest.ts:604-609`). See [verification.md](verification.md).

Full detail: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | History write | Fully functional | [stage-01-history-write.md](stage-01-history-write.md) |
| 2 | Continuous-corn penalty | Fully functional | [stage-02-continuous-corn-penalty.md](stage-02-continuous-corn-penalty.md) |
| 3 | Rotation acceptance | Partially functional | [stage-03-rotation-acceptance.md](stage-03-rotation-acceptance.md) |
| 4 | Nutrient hand-off | Fully functional | [stage-04-nutrient-hand-off.md](stage-04-nutrient-hand-off.md) |
| 5 | Repeatability | Not established | [stage-05-repeatability.md](stage-05-repeatability.md) |

Counts: Critical 0, High 1, Medium 0, Low 2.
