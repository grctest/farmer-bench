# Stage 10 — Standing and reputation consequences

**Verdict: Partially functional (source-verified).**
The ±standing deltas, the 0.8–1.2 allocation factor, the persisted contractor
score and the observation fields are all live. The stage is marked partially
because the published quote uses the standing-adjusted capacity (F-01), even
though the charge explicitly does not — after a standing change the visible quote
and the charged rate disagree.

## Evidence matrix

| Requirement | Public tool / action | Implementation | Persisted state | Observation | Source symbol | Class |
|---|---|---|---|---|---|---|
| +2 honouring | immediate end / Night settle | `adjustReputation(..., 'contractor', 2, 'contractor job honoured' / 'contractor booking honoured')` once | `reputation.counterparties.contractor.score` | `reputationDelta: 2`; `contractorScore` | `hire-contractor.ts:1486`, `coop-system.ts:1583` | source-verified |
| −3 cancellation | `cancel_contractor_booking`; Night lapse | `CONTRACTOR_BOOKING_CANCEL_STANDING = -3`; `settleBookingForfeiture` applies once | same | notice `CONTRACTOR_BOOKING_FORFEITED` | `contractor-terms.ts`, `coop-system.ts#settleBookingForfeiture` | source-verified |
| Factor 0.8 + score/250 | allocation | `contractorAllocationFactor` clamps score to 0..100; 0→0.8, 50→1.0, 100→1.2 | derived | `contractorAllocationFactor` in observation | `contractor-capacity.ts#contractorAllocationFactor` | source-verified |
| Scaling is capacity only | booking + quote | `reputationAdjustedContractorCapacityPct`; `contractorAvailableCrewDays` caps at physically free | — | `remainingCapacityPct`, `availableCrewDays` | `#reputationAdjustedContractorCapacityPct` | source-verified |
| Score persisted and surfaced | `get_contractor_market`, observation | `getCounterpartyReputation(state,'contractor').score` | `state.reputation` | `contractorScore`, `contractorBand`, `contractorAllocationFactor`, `npcContractorCapacityPct` | `observe-views.ts`, `machinery.ts#getContractorMarketToolEntry` | source-verified |
| Next booking reads updated score | `hire_contractor` | `contractorContext` calls `getCounterpartyReputation` on current state | — | next quote reflects new score | `hire-contractor.ts#contractorContext` | source-verified |
| Trusted band exported | reputation bands | `REPUTATION_TRUSTED_MIN_SCORE = 85`; `reputationBand` used for `contractorBand` | — | `contractorBand` | `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | source-verified |
| Vision of damaged/trusted contractor | observation | `contractor.contractorScore`, `contractorBand`, `contractorAllocationFactor`, `bookings[].standingOnSettle/standingOnCancel` | — | yes | `observe-views.ts` contractor block | source-verified |
| Overpay neither buys capacity nor mints cash | booking | offer not used for capacity or cost | — | `ignoredArgs` | `bookContractor` | source-verified |

## Trace

1. `state.reputation.counterparties.contractor` starts at 50 (neutral) via
   `createReputationState([...Object.values(COUNTERPARTY)])` in
   `buildStartingState`. `getCounterpartyReputation` falls back to a neutral record
   if the key were absent.
2. Contractors are adjusted only through `adjustReputation` (bounded 0..100, saturating),
   called by the immediate path (+2), the Night settlement (+2), and
   `settleBookingForfeiture` (−3). A repeated night settlement cannot double-apply
   because the scheduled row is removed and the notice id is replayed as a skip.
3. `contractorAllocationFactor` is the single 0.8..1.2 authority. It is exposed in
   the observation, `get_contractor_market` (`contractorScore`) and used by
   `reputationAdjustedContractorCapacityPct`, which scales only the remaining
   capacity percentage, never the price. `contractorAvailableCrewDays` clamps the
   result to the physically free crew-days.
4. The observation also exposes each locked booking's `standingOnSettle: 2` and
   `standingOnCancel: -3` before the agent decides, and the per-service till quote
   strip carries `contractorScore`/`contractorAllocationFactor`.
5. The known defect is purely the read-side price: `contractorMarketView` and the
   observation quote compute `quotedRateCents` from the standing-adjusted remaining
   pct, whereas `bookContractor` charges from the seeded pct.

## Findings

- **F-01 (High):** the published quote uses the adjusted pct while the charge uses
  the seeded pct; after an honour (+2) the published quote is lower than the charged
  quote and an agent that offers the published quote is rejected. Fix the read
  surfaces to publish `quote.quotedRateCents` (seeded-only), consistent with
  "standing changes queue priority, never price".
