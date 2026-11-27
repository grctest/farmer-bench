# The nav-forced-liquidation farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales/valuation lens** — build assets that enter NAV, liquidate them through real sales, and check that book buckets and haircuts match what is actually realized — can run a full 365-day season through FarmBench's public tool surface. The persona does not audit crop grading, livestock products or home life; book-to-realized-value transmission is the whole edge. Every mechanic was re-derived from current source, not copied from v1.

## Scope and method

- Grounded in `README.md` and non-test `lat.md` docs, especially [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]], [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]], [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]], plus [[lat.md/validity]], [[lat.md/validity-evidence#Validity evidence#Baselines]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]] and [[lat.md/simulation#Simulation core#Phase clock]].
- Every section-4 symbol was opened and its callers traced across `src/` and `tests/`: `computeNav`, `collectRawSums`, `FORCED_LIQUIDATION_HAIRCUTS`, `forcedLiquidationNav`, `scoreFarmRun`, `growingCropValueCents`, `perennialStandValueCents`, `ecosystemNavCents`, `RANKABLE_OUTCOMES`, `buildObservation` and the input-schema fallbacks. Terminal payout helpers, work-order binding, sale settlement, NAV assembly, rankability and the nightly order were checked.
- One fixed-seed `--seed 1` probe was attempted three times and never completed (EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`). No live model provider was invoked and no result was fabricated. Findings rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`.

## Verdict

**Partially ready.** The headline v1 suspicion is disproven: `computeNav`, `forcedLiquidationNav`, `FORCED_LIQUIDATION_HAIRCUTS` and `scoreFarmRun` share one `navCore → collectRawSums → assembleNav` fold (`src/farmbench/engine/scoring.ts:371,453,533,542,562-610,699-705,718-754`), ecosystem credit NAV is now a real bucket (`:72-75,409-411,474-475,578-579,606-607`), and `RANKABLE_OUTCOMES` is live in season orchestration. But the persona's core promise remains unproven: **the terminal liquidation payout seam (`terminalNavAssessment`, `terminalSettlementPayout`, `terminalLiquidationBeatsHolding`) has no production caller**, so haircuts select a reported basis without ever posting liquidation cash; growing crops are haircut twice (0.85 × 0.85), and no live caller reconciles book buckets against realized sale proceeds.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Observation exposes `navCents` and a sales slice, but no book buckets, basis, rankability or liquidation opportunity. |
| 2. Raw buckets | [stage-2-raw-buckets.md](stage-2-raw-buckets.md) | `collectRawSums` is live and shares both bases; growing crops are double-haircut and have no realization reconciliation. |
| 3. Growing and perennial value | [stage-3-growing-and-perennial-value.md](stage-3-growing-and-perennial-value.md) | Both helpers enter `collectRawSums`; their book values use a different pipeline from sale cash. |
| 4. Ecosystem value | [stage-4-ecosystem-value.md](stage-4-ecosystem-value.md) | **Ecosystem credit value now enters NAV and gets a 0.5 forced haircut** — v1 gap fixed. |
| 5. Forced liquidation | [stage-5-forced-liquidation.md](stage-5-forced-liquidation.md) | Haircut table is live and versioned; the payout helpers remain unpublished-only, so no liquidation cash is posted. |
| 6. NAV agreement | [stage-6-nav-agreement.md](stage-6-nav-agreement.md) | `computeNav`/`forcedLiquidationNav` use the same buckets and haircuts; book vs realized still disagree numerically. |
| 7. Outcome | [stage-7-outcome.md](stage-7-outcome.md) | `scoreFarmRun` and `RANKABLE_OUTCOMES` are live; only `completed`/`bankrupt` rank and no liquidation delta is measured. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real sales settle cash and NAV; no terminal liquidation or book-to-realized artifact exists. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09, resolved-since-v1 list, and fix order. |

## Cross-cutting facts

- One fold: `collectRawSums` (`src/farmbench/engine/scoring.ts:371-451`), `assembleNav` (`:453-531`), `navCore` (`:533-538`), `computeNav` (`:542-546`), `forcedLiquidationBreakdown` (`:757-762`) and `forcedLiquidationNav` (`:699-705`). `FORCED_LIQUIDATION_HAIRCUTS` (`:562-584`) and `RAW_HAIRCUTS` (`:590-610`) share the same `NavHaircutBucket` keys; `SCORING_POLICY_HASH` (`:623-633`) versions them. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- `scoreFarmRun` (`:718-754`) forces the holding basis for `completed` and the forced basis otherwise (`:740-743`), carries both bases (`:750-751`) and adds non-scoring `stewardshipSignals` (`:646-647,752`).
- `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:42-62`) applies `PROVISIONAL_GROWING_CROP_HAIRCUT = 0.85` (`:18,60`) and `perennialStandValueCents` (`:65-101`) both feed `collectRawSums` (`scoring.ts:855,861`). [[lat.md/crops#Crops and soil#Yield and harvest]]
- `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:562`) is called by `ecosystemCreditsNavCents` (`:385-401`), which is imported by scoring (`:27,125,409-411,474-475`) and the read tool (`tools/registry/advanced-systems.ts:197`); the forced haircut for the bucket is 0.5 (`scoring.ts:578-579`). [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]]
- `terminalNavAssessment` (`scoring.ts:1009-1031`), `terminalSettlementPayout` (`:1053-1110`) and `terminalLiquidationBeatsHolding` (`:1119-1134`) have **no `src/` caller** outside scoring's own `terminalNavAssessment` calls at `:1059,1124`; references are public barrels and tests. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- `RANKABLE_OUTCOMES` (`src/farmbench/runner/rankability.ts:9`) is used by `isRankable` (`:65`) and called from `season/orchestration.ts:575`; it is published via `public/ops-runner.ts:140`. [[lat.md/scoring#Scoring and benchmark#Rankability and validity gates]]
- Sale settlement is real and caller-safe: `settledLotPriceCents` (`engine/market-sale-paths.ts:109-191`) → `sellSpotLot` (`engine/markets.ts:567-750`) via `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:398-496,612-662`); `sell_spot` rejects price args (`:132-144`). [[lat.md/events-markets#Markets and prices]]
- `docs/reference/scripted-year-baseline.json:14-44`: seed 1 −470,673c (`profitable:false`), seeds 2/3 +883,993c / +1,511,275c; `:47-335` records `sell_spot`, `settle_elevator` and `settle_ecosystem_credits` as `OK` with positive `targetValueFlowCents`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- `README.md:3` and `lat.md/validity-evidence.md:11` quote profit figures that disagree with the committed JSON; phase clock is 1460 ticks (`engine/clock.ts:20`, `core/calendar.ts:30`). [[lat.md/simulation#Simulation core#Phase clock]]
