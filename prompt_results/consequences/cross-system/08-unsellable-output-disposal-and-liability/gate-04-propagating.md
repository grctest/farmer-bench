# Gate 4 - Propagating

**Verdict: Partially functional.** Unsound output really couples to herd risk, standing, cash, obligations and NAV through live callers. One documented coupling - spill spread to soil/water - is a memo string, not a state mutation.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | `record_spill`, `donate`, `manage_predation register`, `send_to_processing`, `claim_non_crop_loss`; Night passes are the propagation engine. |
| Registration/availability predicate | See gate 1. |
| Handler | See gate 1. |
| Engine mutation | Carcass attractant: `src/farmbench/engine/predation.ts#predationRisk` multiplies by `1 + min(0.5, uncollectedCarcassCount * 0.1)`; disease introduction: `#predationIntroductionMultiplier` adds `0.02` per uncollected carcass and the disposal method factor. Compounding: `#advanceDisposalCompounding` posts fines, calls `recordNeighbourComplaint`, and can seed `disease` on the herd. Donation: `commitDonation` raises standing/reputation. Waste: ledger cash and `programsState.funds` liability. Processor: `removeHeadAndValue` and `scheduled` receivable. |
| Scheduler/Night caller | `advancePredationNight` (labor Night), `advanceWasteNightTick` (covenant tail), `disposalCompoundingNight` (lifecycle opener), `settleDueProcessing` (market Night). |
| Persisted state | Herd `predation.events`, `disease`, `healthPct`; neighbour `standing`, `complaints`, reputation; `programsState.funds`; ledger; `scheduled`. |
| Observation/alert | `predationAlerts` raises kill/injury/deadline rows; `PREDATION_EVENT`, `DISPOSAL_COMPOUND`, `SPILL_PENALTY`, `COMMUNITY_COMPLAINT` notices; `environmentalReadinessAlerts` prices standing in observation; `buildObservation` publishes cash flow and NAV slices. |
| Recovery action | Timely disposal, predator controls (`install`), guardian dog, barn hygiene; spill containment; donation is irreversible but bounded. |
| Buyer/disposal gate | Disease quarantine feeds `livestockSaleGate` (`QUARANTINE_BLOCK`); standing feeds `communityStandingMultiplier`/`communityTermsMultiplier`; NAV feeds lender covenants. |
| Ledger/NAV settlement | Fines/duties debit expense and credit cash (possibly negative); compounding uses `payOrAccrue`; donation standing is neutralized in `environmentalQualityBreakdown`; processor receivable is an asset until collected. |
| Exact source symbol | `src/farmbench/engine/predation.ts#predationRisk`, `#predationIntroductionMultiplier`, `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`, `src/farmbench/engine/community.ts#commitDonation` (tool-side `commitDonation`), `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`. |
| Evidence class | source-verified. |

## Propagation chains verified

1. **Carcass -> predation -> head loss -> NAV.** `uncollectedCarcassCount` raises `predationRisk`; a kill appends a death movement, calls `removeHeadAndValue` and posts `livestockWriteOffEntries`; `computeNav` prices lower livestock. Timely `dispose` clears the pairing. **Source-verified.**
2. **Carcass -> disease -> quarantine -> sale refusal.** `predationIntroductionMultiplier` and the seeded outbreak in `advanceDisposalCompounding` write `herd.disease`; `livestockSaleGate` refuses `QUARANTINE_BLOCK` until it clears. **Source-verified.**
3. **Overdue disposal -> fine -> cash/NAV and neighbour standing.** `payOrAccrue` posts the fine and `recordNeighbourComplaint` docks standing; standing prices NAV and market terms. **Source-verified.**
4. **Uncontained spill -> funds liability -> cash -> bankruptcy.** Each Night posts up to the cap; `bankruptcyReason` can read `persistent_negative_cash` or `insolvent`. **Source-verified.**
5. **Donation -> standing -> NAV.** Standing rises, but `environmentalQualityBreakdown` subtracts the donated points, so NAV does not move from the gift. **Source-verified.**
6. **Processor delivery -> herd/head value and receivable.** `removeHeadAndValue` + `scheduled`; `settleDueProcessing` collects cash. **Source-verified.**

## Gaps

**G-04 (Low) - spill "soil/water spread" is a memo, not a mutation.** In `advanceWasteNightTick` the spill accrual posts to `fines`/`cash` with the memo `Spill penalty: <spillId> (soil/water spread)` and raises a neighbour-complaint notice, but no field soil, water body, water right or nutrient state is written. The only real environmental coupling of a spill is the optional `pollutionRider` liability subtraction. The audit therefore cannot confirm the prompt's "spreads to water/soil" requirement beyond the liability ledger. Recorded as F-08-11.
