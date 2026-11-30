# Gate 9 — Settled and durable (guardian dogs)

Chore, vet, disposal and replacement cash, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `perform_species_chore`, `manage_predation`, `manage_livestock`, `buy_livestock` and `end_day` are registered; no raw ledger-edit tool exists. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas` |
| Registration/availability predicate | `postLedgerEntry` is the single writer for these paths; `assertLedgerBalanced` validates the resulting ledger. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/state/invariants.ts` |
| Handler | `performSpeciesChore`, `installPredatorControl`, `checkBarnHygiene`, `chooseDisposalMethod` and `buyLivestock` post or charge once per claim. | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/predation.ts#installPredatorControl`, `#checkBarnHygiene`, `#chooseDisposalMethod`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` |
| Engine mutation | `postLedgerEntry` writes balanced debit/credit rows; `accountBalanceCents` re-derives `finance.cashCents`; `accruedLiabilitiesCents` aggregates disposal/liability. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents` |
| Scheduler/Night caller | `settlementSweepsNight`, `advancePredationNight`, `advanceSpeciesChoresNight` and `advancePhase` carry costs and state across ticks and years without clearing the ledger. | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`; `src/farmbench/engine/labor-system.ts#createLaborSystem`; `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | `HerdState` care/walk/assignment stamps, owner injury seam, `MAX_PREDATION_EVENTS`-capped kill events and the ledger survive rollover. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS`; `src/farmbench/engine/wellbeing-system.ts#OwnerInjurySeam` |
| Observation/alert | `trialBalanceCents`, `profitAndLossCents`, `balanceSheetCents` expose posted costs; `get_species_status` shows the post-disposal dog herd. | `src/farmbench/engine/ledger.ts#trialBalanceCents`, `#profitAndLossCents`, `#balanceSheetCents` |
| Recovery action | Retried walks/chores are guarded once per phase; `assignGuardian` de-duplicates ids; repeated disposal cannot double-post. | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/predation.ts#assignGuardian`, `#chooseDisposalMethod` |
| Buyer/disposal gate | Dog-sale attempts return `INVALID_SALE` before any ledger change; only disposal/replacement posts. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `reconcileNavBreakdown` and `assertNavBreakdownReconciles` recompute replay-consistent terminal values. | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#reconcileNavBreakdown`, `#assertNavBreakdownReconciles` |

Verdict: Fully functional
Evidence class: source-verified
