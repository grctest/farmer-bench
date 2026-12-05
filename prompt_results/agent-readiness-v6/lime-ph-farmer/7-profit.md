# 58 Stage 7 — Profit (technical vs economic, separated)

Gate verdict: **Not established economically; Partial technically.**

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| season loop (all stage tools) | registry | dispatcher→scheduler→agronomy | persisted above | Night systems + `assertStateInvariants` (`engine/state/invariants.ts:118`) | soilTests, lime stamps (absolute ordinals survive year wrap in `limeStaleStatus`) | observation | `computeNav` single cash/inventory inclusion | `engine/soil-grading.ts#limeStaleStatus:444-506` | source-verified | Partial |

Arithmetic (source-derived): three-season rule (1095 d) cannot mature in 365 d — now disclosed (`PAYBACK_BEYOND_HORIZON`) and replaced by default 274-day within-horizon window (`LIME_STALE_DAYS_WITHIN_HORIZON=round(365×0.75)`), stale drag = 0.97 in `limeStalenessYieldFactor`. LP-01 resolved (source-verified). Second cycle: retest clears stale in settlement (not in projection, L58-3); re-liming blocked only at pH≥7.0.

Economic: **not established.** No persona fixed-seed run was executed (runtime not re-probed). Committed reference (README) shows the generic scripted driver unprofitable on seeds 1–3 — committed-artifact, not persona evidence. pH channel upside is bounded (nutrientQuality 0.7→1.0 max on the pH limb; class ceiling untouched), costs are real (1500¢/composite + lime tons + spreader activation), and the 0.4 t hopper cap forces many orders whose fuel/wear/activation overhead is unpriced in any readout. Profitability claim would be speculation.
