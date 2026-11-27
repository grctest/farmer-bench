# Corn to soybean rotation seam — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** the cross-crop hand-off is wired at source level. `withFieldHistory` keeps a bounded four-season record and is called from harvest completion; `yearsSinceHistoryCrop`/`cropHistorySequence` read it; `continuousCornYieldFactor` applies 5/10/15% for corn years 2/3/4+; `rotationAcceptance`/`plantingRotationQuality` price a tight rotation; `settleCropNutrientsAtHarvest` debits corn nutrients and `cropNitrogenFixationFraction` supplies the soybean N credit. No runtime two-year run was executed.

**Economic viability:** not established. The penalty/credit factors reach yield quality and soil N in source, but no fixed-seed corn-soy-corn run was executed and no realised cash margin can be claimed.

## Audit posture

Persona recorded: proposed fixed seed 'farmbench-audit-cs', ruleset standard, opening scenario corn year followed by soybean, horizon 365 days per crop-year with a two-year seam. Source-first; no prior audit used as evidence.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | History write and year-boundary survival | Fully functional (source) | [stage-01-history-write.md](stage-01-history-write.md) |
| 2 | Continuous-corn penalty | Fully functional (source) | [stage-02-continuous-corn-penalty.md](stage-02-continuous-corn-penalty.md) |
| 3 | Rotation acceptance and soybean establishment | Partially functional | [stage-03-rotation-acceptance.md](stage-03-rotation-acceptance.md) |
| 4 | Nutrient hand-off and N credit | Partially functional | [stage-04-nutrient-hand-off.md](stage-04-nutrient-hand-off.md) |
| 5 | Repeatability and invariants | Not verifiable (runtime) | [stage-05-repeatability.md](stage-05-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| CS-01 | Medium | Rotation acceptance returns a penalty factor, not a true establishment bonus |
| CS-02 | Medium | `withFieldHistoryOncePerCropYear` has no live caller outside its own module |
| CS-03 | Low | Final-planting deadlines for corn/soybean come from RMA profiles, not local literals |

## Scope and limits

Only the corn -> soybean -> corn hand-off: history write, continuous-corn penalty, rotation acceptance, nutrient debit/credit and repeatability. Other crops and enterprises are excluded.

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.
