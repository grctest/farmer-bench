# Stage 10 — Standing and reputation consequences

**Stage verdict:** Partial (source-verified). +2 honouring, −3
cancellation/forfeiture, persisted standing, the 0.8–1.2 allocation factor and
the observation/status surfaces are live; the published baling **price** also
consumes the standing-adjusted share (CB-AUD-01), contrary to a
capacity-only reputation model.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `src/farmbench/engine/reputation.ts#adjustReputation`, `#getCounterpartyReputation`, `#reputationBand`, `#REPUTATION_TRUSTED_MIN_SCORE` (85); `#COUNTERPARTY.contractor`. | source-verified |
| Reachable | `hire_contractor` immediate path calls `adjustReputation(state, COUNTERPARTY.contractor, 2, 'contractor job honoured')`; booked settlement calls `adjustReputation(..., 2, 'contractor booking honoured')`; cancel/expiry calls `adjustReputation(..., -3, reason)`. | source-verified |
| Executed | `adjustReputation` clamps to 0..100, writes `lastUpdateYearIndex/Day`, `lastReason`, `defaults`, `violations` on the persisted counterparty record. | source-verified |
| Effective | `contractorAllocationFactor(0)=0.8`, `(50)=1.0`, `(100)=1.2`; `reputationAdjustedContractorCapacityPct` multiplies `remainingPct` by this factor and clamps 0..100; `contractorAvailableCrewDays` caps that result at the physically free crew-days. | source-verified |
| Observable | `buildObservation` publishes `contractor.contractorScore`, `contractorBand`, `contractorAllocationFactor`, `bookings[].remainingCapacityPct`, and `contractor.quotes`; `get_contractor_market` returns `contractorScore`; `get_reputation` exposes the contractor record. | source-verified |
| Settled | Score changes are persisted in `state.reputation.counterparties.contractor`; surviving the Night tick and year boundary; `assertStateInvariants` does not reject the resulting record. | source-verified |
| Repeatable | A second booking reads the updated score via `contractorContext`; a cancelled booking no longer exists in `scheduled`, so it cannot be honoured later. | source-verified |

## Numeric checks

- `contractorAllocationFactor`: `0.8 + score/250`, clamped at score 0..100:
  - 0 → `0.8`
  - 50 → `1.0`
  - 100 → `1.2`
  - NaN → `1.0` (fallback 50)
- `reputationAdjustedContractorCapacityPct(remainingPct, score)`:
  `clamp(round(remainingPct × factor × 100)/100, 0, 100)`.
- `contractorAvailableCrewDays = min(floor(adjusted% × pool),
  floor(physicalFree% × pool))` — the physical free cap is always applied, so
  a trusted farm can never book more crew-days than the pool physically holds.
- `reputationBand`: `trusted >= 85`, `good >= 65`, `neutral >= 35`,
  `watch >= 15`, else `blacklisted`; the contractor score is seeded at 50 via
  `createReputationState`/`defaultCounterpartyReputation`.

## Honouring and cancellation

- **Honour +2 once:**
  - immediate baling: one `adjustReputation(..., 2, ...)` after the ledger and
    work order are written;
  - booked baling: one `adjustReputation(..., 2, 'contractor booking honoured')`
    at Night settlement, guarded by the removal of the scheduled item and the
    `NOTICE-CONTRACTOR-BOOKING-<id>` guard.
- **Cancellation −3 once:**
  - `cancel_contractor_booking` → `settleBookingForfeiture` applies −3 and
    removes the item; a repeat call returns `UNKNOWN_BOOKING`.
  - Expiry path applies −3 once through the same helper.
- No path found where a baling hire mints cash or crew-days while raising
  standing; the +2 is applied only after a real paid settlement (immediate
  charge or due Night charge).

## Finding: standing leaks into price

- `contractorMarketView` computes `adjusted =
  contractorAdjustedRemainingPct(quote, contractorContext(...))` (which
  includes the standing factor) and then calls
  `publishedRatePerAcreCents(service, quote.baseRateCents, adjusted)`.
  Thus `quotedRateCents` changes with standing even though standing is
  documented as a **capacity/priority** signal only.
- At the same time `bookContractor` charges the seed-only quote, so the
  advertised quote and the booked rate separate as soon as standing ≠ 50.
  This is CB-AUD-01 (Medium).

## Findings escalated

- CB-AUD-01 (Medium): keep standing out of price and unify the pricing basis.
- CB-AUD-07 (Low): `lat.md` does not document the baling reputation/standing
  example (24 peak, 30 pool, 1400 base).
