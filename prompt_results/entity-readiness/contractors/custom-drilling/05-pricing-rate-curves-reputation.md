# Stage 5 — Pricing, rate curves and reputation

## Verdict

**Partially functional** (source-verified). The curve, ceiling, 10¢ rounding,
offer floor, reputation mapping and "capacity only" helper are present, but
public quotes apply reputation/own-booking adjustments to the **rate** while
`bookContractor` locks the raw seeded rate (F-03).

## Scope

Verify the 2800¢/acre base, `1 + 1.5 × bookedShare²`, 2.5× ceiling (7000¢),
rounding, offered ≥ quote, the 0.8/1.0/1.2 reputation factor applied to
capacity only, persisted standing, and the 2800 vs 3200 distinction.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Pure rate | `commercial-helpers.ts#contractorRate` (line 16) | `base * (1 + 1.5 * booked²)`, capped at `base * CONTRACTOR_RATE_CEILING_MULTIPLE` (2.5), rounded up to 10¢ | source-verified |
| Quote wrapper | `contractor-capacity.ts#contractorQuotedRateCents` (line 233) | Delegates to `contractorRate` | source-verified |
| Ceiling constant | `commercial-helpers.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` = 2.5; re-exported from `contractor-capacity.ts` | 2800 × 2.5 = 7000¢/acre | source-verified |
| Reputation factor | `contractor-capacity.ts#contractorAllocationFactor` (line 561) | `0.8 + clamp(score)/250` → 0 → 0.8, 50 → 1.0, 100 → 1.2 | source-verified |
| Reputation adjustment | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` (line 574) | Multiplies remaining capacity, clamps 0..100; called with persisted score via `getCounterpartyReputation(state,'contractor').score` | source-verified |
| Capped by physical days | `contractor-capacity.ts#contractorAvailableCrewDays` (line 504) | `min(adjusted share, physical free share) * pool` — reputation cannot book more crew-days than exist | source-verified |
| Booking lock | `contractor-capacity.ts#bookContractor` (line 429) | `rateCents = contractorQuotedRateCents(baseRate, quote.remainingCapacityPct)` (raw seeded share); offered price ignored | source-verified |
| Published quote | `machinery.ts#contractorMarketView` (line ~468), `markets.ts#get_contractor_rate` (~427), `observe-views.ts` (~8230) | `quotedRateCents` computed from `contractorAdjustedRemainingPct` (reputation + own bookings + NPC share) | source-verified (defect) |
| Offer gate | `hire-contractor.ts` lines 672–697 | Below quote → `VALIDATION_ERROR`; above quote → `ignoredArgs`, locked cost unchanged | source-verified |
| Service distinction | `BASE_RATE_CENTS.drill = 2800` vs `.plant = 3200` | Two separate service ids/pools; never an alias | source-verified |
| Paid never mints | No code path credits cash for a booking; only debits | Overpaying cannot mint cash | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Rate curve and ceiling exactly match the spec | source-verified | `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE` |
| 10¢ rounding | source-verified | `Math.ceil(rate / 10) * 10` |
| Offered rate must be ≥ quote, > quote ignored | source-verified | handler lines 672–697 |
| 0/50/100 → 0.8/1.0/1.2 on capacity | source-verified | `contractorAllocationFactor` |
| Standings read from persisted state | source-verified | `getCounterpartyReputation` in `contractorContext` |
| Reputation applies to capacity only | **broken at the price read surfaces** | F-03 |
| Quote equals locked rate | **no when rep≠50 / own bookings exist** | F-03 |
| 2800 distinct from plant 3200 | source-verified | `BASE_RATE_CENTS` |

## Findings

- **F-03 (High):** the published `quotedRateCents` (reputation/booking
  adjusted) differs from the rate locked by `bookContractor` (raw seeded),
  so an agent offering the published quote can be refused, and the advertised
  "capacity only" reputation rule is not held by the read surfaces.

## Notes

- Source arithmetic: at base 2800 and a raw remaining 50% (booked share 0.5),
  `bookContractor` locks 3850¢; at reputation 100 the read surfaces quote
  3480¢ (remaining 60%). The two numbers reconcile only at reputation 50 with
  no own bookings.

