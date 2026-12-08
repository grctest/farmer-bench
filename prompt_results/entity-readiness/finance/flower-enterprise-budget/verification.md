# Flower enterprise budget - verification

## Evidence setup

- Seed: **42**; Ruleset: **current**; Opening scenario: **standard diversified farm**; Horizon: **365 days**.
- Runtime: **not re-probed**. No dispatcher probe authorized; no test runner, provider or lat CLI was run.

## Verified in source

- Flower crop catalog rows (bunch yield, bunch price, provenance): `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`.
- Indicator maths: `catalog/economics.ts:61-216`.
- Demand cap, headroom, settlement, disposal, budget, observation: `engine/flower-enterprise.ts:28-699`.
- Tools: `tools/registry/diversification.ts:561-641`.
- Grade ladder and persisted sale grade: `engine/grade-discounts.ts:58-64`; `engine/flower-quality.ts:240`.
- Cut labour rate and posting: `engine/labor.ts:19`, `:193-314`.
- Cooler capital/spec/operating cost and capacity gate: `engine/infrastructure-assets.ts:344-522`; `engine/market-system.ts:438`.
- Grading/packing lines: `engine/value-added-processing.ts:152-196`, `:619-701`.
- NAV infrastructure bucket: `engine/scoring.ts:578-589`.
- Observation inclusion: `engine/observe-views.ts:3648`; `engine/observe.ts:3231-3238`.

## Not verified

- A seed-42 365-day flower run and terminal state (not run).
- Actual realized bunch revenue and margin (not run; and the budget is incomplete).
- Whether every flower sale outlet has been enumerated (grep evidence, not proof).

## Queries used

`rg`: `cut_flowers|sunflower_flowers`; `cropEconomicIndicators|grossRevenueCentsPerAcre|seedCostCentsPerAcre|nitrogenCostCentsPerAcre|provenanceGaps`; `floristDemandCapBunches|flowerDemandHeadroom|settleFloristDemand|FLOWER_COOLER_CAPITAL_CENTS|flowerCoolerCapacityGate|GRADE_DISCOUNTS|settledLotPriceCents`; `flowerCutLabour|FLOWER_CUT_HOURS_PER_ACRE|flowerCutHoursForAcres|flowerCutPostingKey|FLOWER_COOLER_OPERATING_MEMO_PREFIX|flower_cooler`; `isFlowerLot|FLOWER_SALE_UNIT`.

## Evidence-class summary

| Class | Notes |
|---|---|
| source-verified | all technical claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt FBE-02..06 used as leads; FBE-05 confirmed resolved for NAV, FBE-02/03/04/06 re-confirmed in current source |

## Verdict

**Partially functional.** Technical support partial; economic result not established.

## Enhancement pass

Re-verified against current source (runtime not re-probed; setup unchanged: seed 42, current ruleset, standard diversified farm, 365 days):

- FBE-01 budget cost stack: `engine/flower-enterprise.ts:629` - reproduced.
- FBE-02 partial-sale cull: `engine/flower-enterprise.ts:373-403`, settlement record `:443` - reproduced.
- FBE-03 demand-cap coverage: `flowerDemandHeadroom` callers are only `settleFloristDemand`, the rollover snapshot, the budget and `tools/registry/diversification.ts:610`; generic outlet `market-channels.ts:699-738` and specialty outlet `markets-specialty.ts:1083-1145` still do not consult it - reproduced.
- FBE-04 24-hour clamp: `engine/labor.ts:26-39`, `:193-197` - reproduced (two helpers clamp).
- FBE-05 cooler capital in margin vs NAV: `flower-enterprise.ts:197-217`, `scoring.ts:578-590` - reproduced.
- FBE-06 cull share/observation: `flower-enterprise.ts:598-605`, `:652-698` - reproduced.
- FBE-07 cooler attribution: corrected - every per-crop budget carries the full state cooler (`:627`), and the observation takes `byCrop[0]` (`:667`); re-graded Low -> Medium.
- FBE-08 prompt premise: `prompts/plan-prompt/finance-08-flower-enterprise-budget.md:3`, `:45` - still stale.
- NEW-01 year scoping: `cropRevenueCents` (`:180-195`) and `coolerCostCents` (`:197-217`) have no year filter while labour is year-scoped (`:606-620`); `closePeriod` (`engine/ledger.ts:502-549`) does not prune postings, so the ledger is cumulative.
- NEW-02 lien bypass: no `lienSaleGuard` in `settleFloristDemand` or its handler, while every other sale outlet calls it.

What could not be re-verified: a seed-42 365-day flower run and terminal state, actual realized margin, and dispatcher-level behaviour of the florist settlement (no probe authorized).

Queries used: `grep`/`glob` for `flowerDemandHeadroom|settleFloristDemand`, `lienSaleGuard`, `closedPeriods|closed_period|closeLedgerPeriod`, `closePeriod\(`; direct reads of `engine/flower-enterprise.ts`, `engine/labor.ts`, `engine/ledger.ts`, `engine/scoring.ts:565-604`, `tools/registry/diversification.ts:555-654`, `tools/registry/market-channels.ts:670-749`, `tools/registry/markets-specialty.ts:1080-1159`, `prompts/plan-prompt/finance-08-flower-enterprise-budget.md`.

Evidence-class summary (enhancement): source-verified - all findings; committed-artifact - none; runtime-probed - none; historical - the prompt's "resolved since audit" notes (FBE-05 NAV part confirmed resolved; the margin-side double count still open).
