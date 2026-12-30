# 05 — Pricing, rate curves and reputation

**Stage verdict: Partially functional.** The rate curve, ceiling, dime rounding, quote floor and standing factor math are implemented and state-derived. Two drifts remain: the tiling quote is derived from the reputation-adjusted remaining percentage while `bookContractor` derives its own rate from the raw quote (F-08), and a tiling booking ignores below-quote offers (F-07).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Base 12,000¢/acre for tiling | `BASE_RATE_CENTS.tiling = 12_000` | source-verified |
| Curve `base × (1 + 1.5 × bookedShare²)` | `contractorRate`: `booked = 1 - remaining/100; rate = base*(1 + 1.5*booked**2)` | source-verified |
| Ceiling 2.5× = 30,000¢/acre | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`; `min(base*2.5, rounded)` | source-verified |
| Quote rounding to whole dimes | `Math.ceil(rate / 10) * 10` (next 10-cent step) | source-verified |
| `contractorQuotedRateCents` is the quote authority | Delegates to `contractorRate`; throws `RangeError('CONTRACTOR_UNAVAILABLE')` when remaining ≤ 0 | source-verified |
| 0% remaining does not mint a rate | `contractorWeekQuote` sets `quotedRateCents: 0`; tool views guard `remaining > 0`; `tilingRatePerAcre` clamps to `Math.max(1, adjusted)` before pricing | source-verified |
| Offered rate ≥ quote | Immediate path enforces for all services; booking path enforces for non-tiling services only (F-07) | source-verified |
| Higher offer cannot raise the charge | Price uses state-derived quote; over-market offer echoed in `ignoredArgs` | source-verified |
| Reputation maps 0/50/100 → 0.8/1.0/1.2 | `contractorAllocationFactor = 0.8 + score/250`; `reputationAdjustedContractorCapacityPct` multiplies remaining pct by this factor, clamped 0..100 | source-verified |
| Standing read from persisted state | `contractorContext` uses `getCounterpartyReputation(state, 'contractor').score` | source-verified |
| Capacity capped at physically free crew-days | `contractorAvailableCrewDays = min(floor(adjusted/100 × pool), floor(physicalFree/100 × pool))` | source-verified |
| Price cannot buy capacity | `bookContractor` never uses `offeredRateCents` for capacity; only seeded pool + persisted bookings + reputation share | source-verified |
| Price cannot mint cash | Only the quote is charged; a higher offer is discarded | source-verified |
| Tiling quote surface equals charged rate | `contractorMarketView.quotedRateCents` and `tilingRatePerAcre` both use `contractorRate(BASE_RATE_CENTS.tiling, adjustedRemaining)`; equal in the tested neutral case | source-verified |
| Consistency between quote surface and `bookContractor` booking record | **Not equal** at non-neutral standing/arena share: `bookContractor` computes `rateCents` from raw `quote.remainingCapacityPct`, while the tiling handler overrides `ratePerAcre` with the adjusted value and returns `booking.quotedRateCents` from the raw quote | source-verified |

## End-to-end trace

- **Tool/action + schema:** `get_machinery_status` (`contractor.quotes`), `get_contractor_market`, `get_shared_market { service }`, `get_contractor_rate { service: 'tiling', weekIndex? }`, `hire_contractor`.
- **Registration/availability:** reads `*`; `hire_contractor` `M/A/E` and external labour.
- **Handler:** `publishedRatePerAcreCents`, `contractorMarketView`, `tilingRatePerAcre`, `bookContractor`, `contractorQuotedRateCents`.
- **Engine mutation:** `bookContractor` returns a pure `ContractorBooking`; pricing writes nothing.
- **Scheduler/Night caller:** settlement charges the stored `item.amountCents`; it does not recompute the rate at Night (`settleDueContractorBookings` posts `item.amountCents`).
- **Persisted state and invariants:** `scheduled[].amountCents` and `ratePerAcreCents` are the persisted locked price; `reputation.counterparties.contractor.score` persisted 0..100.
- **Observation/alert:** observation quotes include `quotedRateCents`, `remainingCapacityPct`, `availableCrewDays`, `peakWeek`; `get_contractor_market` adds `contractorScore`, `cancellationPct`; failure notices point to `get_contractor_market`.
- **Ledger/NAV:** cash debit at `ratePerAcre × acres` on hire/settlement; no other pricing posting.
- **Exact symbols:** `BASE_RATE_CENTS`, `CONTRACTOR_RATE_CEILING_MULTIPLE`, `contractorRate`, `contractorQuotedRateCents`, `contractorWeekQuote`, `tilingRatePerAcre`, `contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `reputationServiceFeeMultiplier` (not used here).

## Gaps in this stage

- **F-08 (Low/Medium):** "standing changes queue priority, never price" is not true for tiling. `contractorMarketView`/`tilingRatePerAcre`/`get_contractor_rate` pass the reputation-adjusted (and arena-adjusted) remaining pct into `contractorRate`, so a trusted farm sees a higher `remainingCapacityPct` than the physical shelf and a lower tiling quote. Meanwhile `contractorAvailableCrewDays` stays physically capped, and `bookContractor.booking.quotedRateCents` uses the raw quote, so the immediate response can carry two different quoted rates.
- **F-07 (Low):** tiling booking ignores a below-quote `rateCentsPerAcre` (accepts at the quote without `ignoredArgs`), unlike the immediate path.
