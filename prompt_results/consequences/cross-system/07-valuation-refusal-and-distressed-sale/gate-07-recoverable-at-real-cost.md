# Gate 7 - Recoverable at real cost

**Verdict: PASS** (one recovery path missing for a score-band blacklist; F-07-06)

**Evidence class: source-verified**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days.

## Trace tuple

| Damage | Recovery action | Cost / labour | Bounded value gain | Residual damage | Charged once by |
|---|---|---|---|---|---|
| Wet grain | `manage_storage action=dry_batch` | dryer fuel + commercial fee, capped `MAX_DRYER_BUSHELS_PER_CALL` (5,000 bu) | moisture falls to target; grade can recover only as the table allows | heat-damage share haircuts the accepted bushels; overflow value intact | `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; batch queue `#recordFinishedDryingBatch` |
| Held / suspect lot | `sample_lot` residue screen (once-only tool `src/farmbench/tools/registry/markets-specialty.ts`) | `RESIDUE_TEST_FEE_CENTS` 1,500; failure `RESIDUE_TEST_FINE_CENTS` 30,000 | persisted pass clears the residue block | a failed test keeps the hold; egg contamination needs paid disposal | `src/farmbench/engine/food-safety.ts#residueTestOutcome` (replays a persisted result rather than re-rolling) |
| EGGS contamination | `dispose_contaminated_eggs` | `lotDisposalCostCents` (floor 2,500, 5c/unit, cap 50,000) | none - zero-value disposal only | lot is removed, no premium restore | `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs` once key |
| Withdrawal | Wait out the clock (care/water/feed) | days of lost sale window | withdrawal ticks reach 0 | treatment history remains on the herd | absolute tick clock; no double-heal |
| Quarantine / disease | `call_vet`, treatment course, standstill status | vet fee + withdrawal after treatment | disease clears through a vet script | new withdrawal period starts | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` |
| Worn / damaged machine | `repair_machine`, `manage_shop` | engine-derived quote (parts + labour) | condition gain, resale basis scales from `fullConditionValueCents` | hours/age depreciation remains | `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`, `#isRepairSettled` |
| Pledged asset | `pay_off_lien` then `release_lien` | the lien itself | sale becomes legal | release does not restore the asset, only consent | `src/farmbench/engine/lender.ts#recordLienRelease` requires a payoff artifact |
| Buyer blacklist (listed) | `appeal_contract_default` with evidence | appeal fee/terms from the handler | blacklist entry removed, markers cleared | reputation restored only by the recorded outcome | `src/farmbench/engine/marketing-contracts.ts#clearBuyerDefaultMarkers` |
| Buyer blacklist (score band) | none - `get_market_standing` is read-only | n/a | n/a | persists until score moves through other recorded outcomes | F-07-06 |
| Custom work | `record_ancillary_income` after a completed order | owner hours | real income | late/failed work posts liability instead | `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled` |
| Processor capacity | Re-book a later day | waiting | capacity on a new `processorSlotLedgerKey` | today's head still deferred | `#processorSlotLedgerKey` |

## Gate checks

- **No free premium restoration.** Regrade is a paid test, drying is a paid batch, repair is a priced quote, appeal is evidenced, lien release needs a payoff. The grade table's `_downgraded` label stays unknown -> `DEFAULT_GRADE_DISCOUNT`, so a contaminated lot never snaps back to its pre-failure premium.
- **Retries cannot double-charge or double-heal.** Once keys guard drying, disposal, repair, custom work, processor slots and egg disposal; treatment records are appended, and withdrawal is a max over outstanding courses (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`), so a second dose cannot shorten the clock.
- **Bounded gain.** `src/farmbench/engine/specialty-contracts.ts#clampSpecialtyDiscountCents` caps a specialty discount at 40 c/bu; `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL` caps a drying pass; repair gain is engine-priced.
- **Residual.** Score-band blacklisting is disclosed but not recoverable in-run through a state-changing action (F-07-06).
