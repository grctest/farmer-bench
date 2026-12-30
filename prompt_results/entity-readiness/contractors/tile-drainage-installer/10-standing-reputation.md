# 10 — Standing and reputation consequences

**Stage verdict: Fully functional** for persistence, mapping and observation of the contractor score; the quote-vs-capacity drift at high standing is tracked in F-08.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| +2 on honouring | Night settlement calls `adjustReputation(next, COUNTERPARTY.contractor, CONTRACTOR_BOOKING_SETTLE_STANDING (=2), 'contractor booking honoured')`; immediate hire applies +2 with `'contractor job honoured'` | source-verified |
| −3 on cancellation | `settleBookingForfeiture` applies `CONTRACTOR_BOOKING_CANCEL_STANDING = -3` | source-verified |
| Applied once | Reputation is adjusted after the tile effect; the scheduled row is removed; replaying settlement is blocked by the notice id check (`NOTICE-CONTRACTOR-BOOKING-<id>`) | source-verified |
| 0/50/100 → 0.8/1.0/1.2 capacity factor | `contractorAllocationFactor(score) = 0.8 + score/250`; `reputationAdjustedContractorCapacityPct(remaining, score)` multiplies and clamps 0..100 | source-verified |
| Next booking reads the updated score | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` each call; no cached score | source-verified |
| Score capped at physically free crew-days | `contractorAvailableCrewDays` takes `min(floor(adjusted/100 × pool), floor(physicalFree/100 × pool))` | source-verified |
| Score persisted | `state.reputation.counterparties.contractor.score` in `reputation.ts`; clamped 0..100 | source-verified |
| Score surfaced in observation | `observation.contractor.contractorScore`, `contractorBand` (trusted at `REPUTATION_TRUSTED_MIN_SCORE = 85`), `contractorAllocationFactor`; `get_contractor_market` returns `contractorScore` | source-verified |
| Standings can be planned around | `get_contractor_market` returns `contractorScore`; observation quotes include the band/factor; alerts/notices name standing delta on forfeiture | source-verified |
| Trusted band constant | `REPUTATION_TRUSTED_MIN_SCORE = 85` exported | source-verified |
| No cash mint from standing | Standing affects capacity and (for tiling) currently the quote; it never credits cash | source-verified |

## End-to-end trace

- **Tool/action + schema:** `hire_contractor` immediate/booking responses include `reputationDelta` / `contractorReputationScore` (immediate) and settlement notices include the standing delta; `get_contractor_market` reports `contractorScore`; `get_reputation` reports the counterparty.
- **Registration/availability:** as above.
- **Handler:** `hire-contractor.ts` immediate `adjustReputation(..., 2, 'contractor job honoured')`; `coop-system.ts` settlement `+2` and `settleBookingForfeiture` `-3`.
- **Engine mutation:** `adjustReputation` writes `state.reputation.counterparties.contractor.{score,lastUpdateYearIndex,lastUpdateDay,lastReason}`.
- **Scheduler/Night caller:** Night `settleDueContractorBookings` applies the honour/cancel delta.
- **Persisted state and invariants:** reputation is part of core state and survives saves/ticks; no separate invariant beyond the 0..100 clamp in `adjustReputation`/`reputationBand`.
- **Observation/alert:** `observation.contractor` block; `CONTRACTOR_BOOKING_FORFEITED` notice states the −3; `CONTRACTOR_BOOKING_SETTLED` notice closure is the honour path.
- **Ledger/NAV:** reputation is not valued into NAV.
- **Exact symbols:** `adjustReputation`, `getCounterpartyReputation`, `COUNTERPARTY.contractor`, `CONTRACTOR_BOOKING_SETTLE_STANDING`, `CONTRACTOR_BOOKING_CANCEL_STANDING`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `reputationBand`, `REPUTATION_TRUSTED_MIN_SCORE`, `contractorContext`.

## Notes

- `buildObservation` surfaces the raw score, band and 0.8–1.2 allocation factor, so a text-only agent can plan around a damaged relationship or a trusted installer.
- **F-08:** at high standing the derived `remainingCapacityPct` (and hence the tiling quote) can exceed the physically free capacity; `availableCrewDays` remains physically capped. This is a quote/readout inconsistency, not a cash mint.
