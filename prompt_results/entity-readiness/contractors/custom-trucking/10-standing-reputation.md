# Stage 10 — Standing and reputation consequences

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## Intent

- +2 for honouring and −3 for cancellation, applied once.
- `reputationAdjustedContractorCapacityPct` reads the updated score on the next
  booking.
- 0/50/100 standing maps to 0.8/1.0/1.2.
- The score is persisted and surfaced in `buildObservation` / status so the
  agent can plan around a damaged relationship or a trusted hauler.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| +2 constant | `CONTRACTOR_BOOKING_SETTLE_STANDING = 2` — `contractor-terms.ts` | source-verified |
| −3 constant | `CONTRACTOR_BOOKING_CANCEL_STANDING = -3` — `contractor-terms.ts` | source-verified |
| +2 at settlement | `adjustReputation(..., +2)` in `settleDueContractorBookings` and immediate hire | source-verified |
| +2 only once | settlement removes the item and guards notice id; replay is a no-op | source-verified |
| −3 at cancellation | `settleBookingForfeiture` calls `adjustReputation(..., -3)` and removes the item | source-verified |
| Capacity factor | `contractorAllocationFactor(score) = 0.8 + clamp(score)/250`; 0→0.8, 50→1.0, 100→1.2 — `contractor-capacity.ts` | source-verified |
| Factor applies to capacity only | `reputationAdjustedContractorCapacityPct` multiplies `remainingCapacityPct`; `contractorAvailableCrewDays` caps at physical free | source-verified |
| Read on next booking | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score`; used by `contractorAdjustedRemainingPct` and `bookContractor` | source-verified |
| Persisted record | `state.reputation.counterparties['contractor']` via `adjustReputation` | source-verified |
| Surfaced in observation | `contractor.contractorScore`, `contractor.contractorBand`, `contractor.contractorAllocationFactor` — `observe.ts` / `observe-views.ts` | source-verified |
| Surfaced in status read | `get_contractor_market` returns `contractorScore`; `get_labor_status` publishes `crewPoolStatus` | source-verified |
| Band constant | `REPUTATION_TRUSTED_MIN_SCORE = 85` drives `reputationBand` → `'trusted'`; contractor band uses it | source-verified |
| Default standing | `DEFAULT_REPUTATION_SCORE = 50` (neutral 0.8+0.2=1.0) | source-verified |

## Complete trace (stage 10)

- **Public tool / action** — `get_contractor_market`,
  `get_machinery_status`, `buildObservation`, `get_labor_status`;
  `hire_contractor` / `cancel_contractor_booking` / Night settlement mutate.
- **Schema** — observation contractor block declares `contractorScore`,
  `contractorBand`, `contractorAllocationFactor`, `bookingsRemainingCapacityPct`.
- **Availability** — read tools `*`; mutators `M/A/E`, external-labour gated.
- **Handler** —
  - `hireContractorToolEntry`: immediate honour +2 via `adjustReputation`;
    bookOnly does not change standing until Night settlement.
  - `settleDueContractorBookings`: +2 at settlement (once).
  - `settleBookingForfeiture`: −3 on cancel/lapse (once).
  - `contractorContext` / `contractorAdjustedRemainingPct` reads persisted
    score for the quote.
- **Engine mutation** — `state.reputation.counterparties['contractor']`.
- **Scheduler/Night caller** — `settleDueContractorBookings`.
- **Persisted state / invariants** — `assertReputation` validates score bounds
  and counters; the record survives tick/year boundary.
- **Observation / alert** — band + factor + score in `buildObservation`;
  daily `contractorBand` lets an agent see `trusted` / `watch` etc.
- **Ledger / NAV** — no direct ledger effect from reputation.
- **Exact source symbols** — `CONTRACTOR_BOOKING_SETTLE_STANDING`,
  `CONTRACTOR_BOOKING_CANCEL_STANDING`, `adjustReputation`,
  `getCounterpartyReputation`, `reputationBand`,
  `REPUTATION_TRUSTED_MIN_SCORE`, `contractorAllocationFactor`,
  `reputationAdjustedContractorCapacityPct`.

## Notes

- Standing cannot be bought: `contractorRate` reads the seeded market's
  `remainingCapacityPct` (not the standing-adjusted capacity), and
  `contractorAvailableCrewDays` caps the standing bonus at physical free
  crew-days.
- The `contractorBand` uses `reputationBand(contractorScore)` which is the
  shared persisted trusted-standing band; the new `REPUTATION_TRUSTED_MIN_SCORE`
  is the single authority for the `trusted` threshold.
