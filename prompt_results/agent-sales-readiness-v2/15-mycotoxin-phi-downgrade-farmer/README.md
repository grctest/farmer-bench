# Audit 15 — The mycotoxin-phi-downgrade farmer

Persona: a 365-day compliance-safe grain agent that respects pre-harvest intervals, avoids holding wet grain, and checks that a downgrade or residue flag changes grade, buyer acceptance and cash. Scope: PHI, mold and residue penalty transmission only.

**Re-run verdict (current source): penalties are LIVE.** PHI stamps `sample` grade, wet holding is graded `sample` at every grain outlet through one shared gate, residue failure blocks/fines, and traceability gates livestock/processed sales. The prior "effective grade hidden" finding is now **FIXED** (authoritative quote and grade are published). Two active gaps remain: `phiViolated` is not an exported helper, and grain spot sales have no traceability gate.

Design baseline: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/catalog-domains.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — PHI breach](stage-2-phi-breach.md) · [Stage 3 — Mycotoxin risk](stage-3-mycotoxin-risk.md) · [Stage 4 — Grade downgrade](stage-4-grade-downgrade.md)
- [Stage 5 — Traceability](stage-5-traceability.md) · [Stage 6 — Residue test](stage-6-residue-test.md) · [Stage 7 — Avoidance payoff](stage-7-avoidance-payoff.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F15-01 | High | `phiViolated` is a local variable, not a published helper/API (penalty itself is live). | source-verified |
| F15-03 | Medium | Traceability gates livestock/processed sales but not grain `sell_spot`. | source-verified |
| F15-04 | Low | Residue failure is a hold/fine/NAV credit, not a lot repricing. | source-verified |

## Now-fixed since the prior audit
- **F15-02 (was Medium, "effective sale grade hidden"): FIXED.** `effectiveGradeForLot` (`drying.ts:803-831`) is the shared sale-grade gate used by `spotQuoteForLot` (`markets.ts:742`) and published through `get_spot_quote` (`quotes.ts:109`) and the observation's `spotQuoteCentsPerUnit` (`observe-views.ts:672-673`). Committed test `tests/unit/observation-completeness-sales.test.ts:53-73` asserts quote parity. [source-verified + committed-artifact]
- **"Sample grade / residue penalties never touch settlement" suspicion: FALSE.** `GRADE_DISCOUNTS['sample']=0.15` is applied inside `settledLotPriceCents` (`market-sale-paths.ts:215-218`); runtime probe gave `qualityAdjustedPriceCents(10000,'sample')=8500`. [source-verified + runtime-probed]

## Evidence boundary
S = source-verified, R = runtime-probed, A = committed-artifact. No fresh 365-day `--seed 1` dispatcher probe; the published reference year uses seed 3.
