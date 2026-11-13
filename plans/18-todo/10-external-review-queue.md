# Lane A — External-Review Queue (code-complete, DO NOT CODE)

Items below are **implemented to the extent engineering can take them**.
Their acceptance is "calibrated to published Iowa data / source-backed rates", which is explicitly gated on the **M13-10 external domain review**
(crop, livestock, finance, machinery). Writing more code here does not move them; only reviewer sign-off (or review-driven corrections) does.

**Agent rule: if your task is in this file, stop. No diffs except those a reviewer explicitly requests.**
Promoting any row to Complete requires recorded reviewer scope + findings before the first official season — not a green test suite.

## Queue

| # | Item (merged best-concept) | Evidence it is code-complete | What review must decide |
| --- | --- | --- | --- |
| 1 | Realism v1 (`R-realism-v1`): zones/grid/livestock detail | Zones + headland, SoA kernels, `ZONE_COMPLETE`, strip lots, cohort/per-head/dairy/genetics, zone/grid tick wiring, pool, paginated obs/NAV | External calibration review + promotion vote before leaderboard default |
| 2 | Price curves, volatility, seasonal/shock/mean-reversion (M7-05/06) | Curves + HTA/basis/min-price landed; Evening close + deferred pay | Input-price correlation, regional bids/basis, buyer premiums; rate calibration |
| 3 | Storage decay/spoilage coefficients (M7-07/37) | Decay paths wired (prep-gated); flat rate for healthy lots | None-supplied coefficients; open-air calibration; `silo_heating` thresholds |
| 4 | Elevator/buyer terms (M7-18) | Disposition + queue + ranked alternatives wired | Calibrated buyer terms/crop rates; queue arrival processes |
| 5 | Dryer/aeration coefficients (M7-19) | Batch plans, aeration EMC, mycotoxin index, bin-entry gate wired | Catalog-sourced dryer coefficients; aeration validation |
| 6 | Contractor demand curve (M7-36) | Capacity model, 2.5× ceiling, monotonic index, penalties | Demand-curve calibration; per-service seasonal validation |
| 7 | Transaction-friction schedule (M7-41) | Spreads/fees/slippage/haircuts/margin/default wired; property tests green | Fee/spread calibration |
| 8 | Wellbeing bands + slip/injury coupling (M7-30) | State, advancement, slip rates, hero detection, injury roll, sick pay wired | Band calibration; health-event seeding review |
| 9 | Credit products + rating model (M7-24) | Product set, gates, spreads/lags, rating, balloon refinance, Night posting | Rate/fee calibration; government paperwork review |
| 10 | Non-crop insurance portfolio (M7-28) | Coinsurance/penalty/deductible/clock/lapse/uplift/inspection wired | Table calibration; exclusions review |
| 11 | Bankruptcy + liquidation economics (M7-11/M9-01, M9-15) | Insolvency tests, forced liquidation, terminal payout + window gate wired | Land-index valuation; mark/collection schedules; income-tax treatment |
| 12 | Property tax + finance core rates (M7-16, M7-09) | $37.50/ac accrual, installments, cascade; lease/loan core wired | Structure assessments; productivity-value recalc; rate verification |
| 13 | Operating-credit distress math (M7-11/M9-01) | Auto-draw, day counters, default cascade, overdraft distress fee wired | Threshold calibration (–$2k×5d, 3-day insolvent) |
| 14 | Soil hydraulics/ET/temperature + compaction (M5-04) | Balance + trafficability gates + texture helpers wired | Hydraulic/ET/temp parameters; compaction dynamics; trafficability matrix |
| 15 | Nutrient bands, manure profiles, MMP fees (M5-05, M5-19) | Pools, soil_test, manure path, MRTN bands, NMP/MMP filing wired | 2× multiplier, texture priors, manure profiles/density, ban window, fee values, Darcy layers, Ca/Mg/Na/CEC, kriging, OM/legume credits |
| 16 | Phenology targets + stress calibrations (M5-06, M5-07) | GDD formula, vernalization/photoperiod (wheat), bounded stress factors wired | Maturity °C-day scale reconciliation; per-crop golden curves; wheat chilling/photoperiod; stress weights |
| 17 | Moisture/drydown + damage/quality realization (M5-10) | Moisture math, drydown/rewet, loss coupling wired | RH/VPD calibration; dryer/storage value verification; damage/quality curves |
| 18 | Weather extremes + precip-probability (M5-01/02/03) | Normals, persistence, forecast bands, spatial determinism wired | Extreme-event + precipitation-probability calibration; regional-mean conservation |
| 19 | Realities matrix conversion (M8-11) | 194 linked / 0 pending / 17 deferred; generator + `realities:check` green | Convert 160 partial + 34 provisional/unimplemented mappings into validated evidence or reviewed deferrals — reviewer-led |
| 20 | Score/NAV published-data calibration (M9-01/02) | Shared NAV calc, $346,560 fixture, resale marks, breakdown reconcile | Published-data calibration; broader catalog-marked assets |

## Procedure for clearing an item

1. Reviewer scope recorded (who, which subsystem, which constants).
2. Findings land as catalog provenance updates (`source: <url>`, retrieval date, tolerance) + values, or as an ADR accepting the estimate (owner + issue per X-06).
3. Calibration tests updated to the reviewed bands; `calibration:report` re-verified.
4. Row moves to Complete only then. Partial credit for "reviewed half the constants" is still Partial.

## Explicitly NOT in this lane

VPD/RH wiring, soil-layer work, tank-temp state, lien-lock mechanism — those are engineering (21/24/25). They are listed as follow-ups in the coding chunks, not here.
