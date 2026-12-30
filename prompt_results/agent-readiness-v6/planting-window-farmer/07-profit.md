# 7. Profit

**Scope:** determine whether the recorded 365-day year rewards on-time planting and punishes late
planting through yield, replant cost and coverage rather than through caller labels. Separate
technical support from persona economics, repeat an equivalent season path, and verify terminal
invariants and scoring rather than inferring profit from a reference farm.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; opening canonical
`createOpeningState`; horizon 365 days. No fixed-seed dispatcher run was executed, so **no runtime
profit figure is claimed**.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| On-time planting rewarded | `calibratedPlantingYieldFactor` is 1 inside the optimal window; `PLANTING_SLOPES` pre/post slopes | source-verified | Pass — arithmetic re-derived |
| Late planting penalised in yield | `lateTiers`; `crop-completion.ts:853` folds into `plantingFitness` | source-verified | Pass |
| Post-deadline planting penalised | `finalPlantingCoverage` → `void_uninsured` × `FINAL_PLANTING_VOID_FACTOR = 0.7` | source-verified | Pass |
| Replant cost priced | second seed expense (`consumeSeedInventoryForPlantOrder` + `postPlantingSeedExpense`), `REPLANT_REQUIRED` economics | source-verified | Pass |
| Coverage consequence | `coverageVoidForFilings` / final-planting void → `INSURANCE_COVERAGE_VOID` / 0.7 fitness | source-verified | Pass |
| No caller labels set economics | `validateToolArgs` rejects attestations; `spotQuoteForLot` single quote chain; `lotSettlementGuard` | source-verified | Pass |
| Terminal scoring | `computeNav` (holding + forced liquidation) → `scoreFarmRun`; `NavBreakdown` includes growing crop via `growingCropValueCents` | source-verified | Pass |
| Terminal invariants | `assertStateInvariants` runs on every tick/snapshot | source-verified | Pass |
| Repeat an equivalent season | not performed (no runtime run authorized) | — | **Not verified** |
| Persona profitability | no seed/probe; reference-farm profit was not used | — | **Not verified** |

## Source-derived economics chain (no runtime claim)

1. **Yield:** harvest yield = `yieldPotential` × `cumulativeQuality`; `plantingFitness`
   (`calibratedPlantingYieldFactor` × herbicide × unharvested carryover) is part of yield potential.
   A late plant on corn day 131–140 loses 0.005/day and day ≥141 loses 0.015/day; a plant after
   `FINAL_PLANTING_DAYS` (corn 151) additionally takes the 0.7 void factor.
2. **Cost:** a replant pays another seed expense and re-rolls yield potential on the depleted stand;
   the failed stand's `cumulativeQuality ≤ 0.02` still drags NAV.
3. **Coverage:** a missing `acreage_report` (day 137) or sales-closing filing voids indemnity;
   post-deadline planting is `void_uninsured`; prevented planting needs a real policy, active event
   and filed acreage and settles once through Night.
4. **NAV:** `computeNav` sums cash, inventory, machinery, land, growing crops
   (`growingCropValueCents`), receivables, etc.; `scoreFarmRun` picks holding vs forced-liquidation
   by outcome (completed → holding). Profit = terminal − opening NAV.

## What remains unproved

- No fixed-seed 365-day dispatcher run was executed, so I cannot claim the persona is profitable,
  that the season reaches terminal state cleanly, or that a repeated equivalent season works.
- The generic published reference profitability was **not** used as evidence for this persona.

## Stage verdict

**Source-verified mechanics; persona economics not re-probed.** The timing→yield→coverage cost chain
is live and state-derived rather than label-driven, but profitability and repeatability remain
unverified pending an authorized fixed-seed run.
