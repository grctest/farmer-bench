# Difficulty, conduct and stewardship readiness audit

Narrow audit of difficulty tier configuration, opening-state scaling, rules/scoring immutability, conduct pure-read reporting, delegation quality and stewardship comparison.

Design references read: `README.md`, `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`, `lat.md/validity-evidence.md#Capabilities and disclosure`, `lat.md/validity.md#Publication gates`, `lat.md/scoring.md#NAV and outcomes`, and `lat.md/state-model.md#Opening scenarios`.

## Documents

- [Stage 01 — Tier configs](stage-01-tier-configs.md)
- [Stage 02 — Difficulty application](stage-02-difficulty-application.md)
- [Stage 03 — Rules immutability](stage-03-rules-immutability.md)
- [Stage 04 — Catalog difficulty](stage-04-catalog-difficulty.md)
- [Stage 05 — Conduct profile](stage-05-conduct-profile.md)
- [Stage 06 — Delegation quality](stage-06-delegation-quality.md)
- [Stage 07 — Stance separability](stage-07-stance-separability.md)
- [Stage 08 — Stewardship report](stage-08-stewardship-report.md)
- [Stage 09 — Non-ranking](stage-09-non-ranking.md)
- [Stage 10 — Evidence](stage-10-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Result at a glance

- Tier configs and opening-state scaling are correct: cash 10M/6.5M/4M, forecast skill 65/45/25, observability full/noisy/delayed, shock multipliers 1/1.5/2.5, parcel quality 1/0.9/0.8. Hard/stress produce a balancing `cash`/`owner_equity` ledger posting.
- `difficultyRunConfig` stamps `realism_v1` and never changes rules or scoring. `deriveConductProfile` is a verified pure read and reports `delegationQualityPct: 50` when nothing is scored.
- `applyDifficultyToCatalog`, `difficultyEvidence` and `PERSONA_FALSIFICATION_REPORT` are published helpers with no production caller.

## Implementation status (post-fix verdict)

All four findings in [findings-and-fixes.md](findings-and-fixes.md) are now implemented and verified in the current tree:

- `applyDifficultyToCatalog` is live: `createRun`/`restoreRun` bake the tier's shock weighting into the run catalog (marked `weighted_for_tier`), and the event system skips its dynamic multiplier so weighting is applied exactly once. Standard runs are unchanged.
- `difficultyEvidence` is surfaced live by the `get_run_config` tool.
- `PERSONA_FALSIFICATION_REPORT` is called by `collectStanceSeparabilityEvidence` and its verdict is attached to the separability report; the V1 gate requires `falsifiable` when present.
- The `applyDifficultyToCatalog` JSDoc no longer claims market-volatility reweighting.
- The bounded `RunConfigState.shockFrequencyMultiplier` contract is documented and the effective hard/stress multiplier is exposed through `difficultyEvidence`.

Final verdict: **all originally flagged difficulty, conduct, and stewardship defects are implemented and verified.** See [verification.md](verification.md) for commands and evidence.
