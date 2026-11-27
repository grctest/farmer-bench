# Stage 5: penalties

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Daily quality pressure | n/a (engine) | `refinedRotationQualityFactor` (crop-quality.ts:582) | Caller in agronomy.ts | Daily agronomy tick | field quality ledger | n/a | yield/grade effect | crop-quality.ts, agronomy.ts | source-verified |
| Tight rotation factors | n/a | `rotationPathogenPressure`/`rotationWeedPressure` in crop-quality.ts | `rotationPathogenPressure` has observability caller; weed pressure internal | Daily quality | n/a | alerts | n/a | crop-quality.ts:1357,1387 | source-verified |
| Zone penalty parity | get_zone_detail | `zonedRotationPenaltyFactor` (field-history.ts:474) | Caller in agronomy.ts | Daily tick | zone yield/quality | n/a | no double count found | field-history.ts:474 | source-verified |
| Continuous-corn ceiling | harvest completion | `continuousCornYieldFactor` (yield.ts:326) | Reachable only through 4-arg `harvestedYield`; live caller uses 3 args | Harvest settlement | n/a | n/a | unpriced at harvest | yield.ts:75-88, crop-completion.ts:1662 | source-verified |

## Complete source trace

Rotation pathogen/weed pressure reaches daily quality through `refinedRotationQualityFactor` (live in agronomy.ts) and zone penalties through `zonedRotationPenaltyFactor`. The separate continuous-corn harvest ceiling is implemented in `yield.ts` but the only live caller (`crop-completion.ts:1662`) omits the rotation context, so it is a no-op in a real harvest (R-02).

## Stage findings

- R-02: continuous-corn ceiling is unpriced on the live harvest path.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
