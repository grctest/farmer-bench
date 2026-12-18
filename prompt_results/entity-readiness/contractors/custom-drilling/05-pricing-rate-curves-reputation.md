# Stage 5 — Pricing, rate curves and reputation

Run basis: see [README.md](README.md). Arithmetic is source-derived; **not runtime-probed**.

## Verdict: Partial

The published curve is implemented exactly as a quadratic in booked share with a 2.5× ceiling, and
the caller's offer can never raise capacity or lower the charged rate. Two parts of the intended
contract fail: reputation is applied to the price as well as to allocation, and the advertised 1.2×
allocation is never effective because availability is capped at the physical pool.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| `2800 × (1 + 1.5 × bookedShare²)` | `src/farmbench/engine/commercial-helpers.ts#contractorRate`: `baseCents * (1 + 1.5 * booked ** 2)`, `booked = 1 - remaining/100` | source-verified | Pass |
| Ceiling `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (7,000 ¢/acre for drill) | same file; re-exported by `contractor-capacity.ts`; `2.5 × 2800 = 7000` | source-verified | Pass |
| `contractorQuotedRateCents` implements the curve | `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents` → `contractorRate` | source-verified | Pass |
| Quote rounding | `Math.ceil(rate / 10) * 10` → cents/acre rounded **up to the next 10 cents**, then capped | source-verified | Pass as written; the prompt's `ceil(rateCents/10)` unit reading is not what the code does (it would be 10× smaller) |
| Offered rate ≥ quote | `hire-contractor.ts` future branch (`offeredRate < quotedRatePerAcre` → `VALIDATION_ERROR`) and immediate branch | source-verified | Pass |
| `reputationAdjustedContractorCapacityPct` = `0.8 + score/250` | `contractor-capacity.ts#contractorAllocationFactor` (0 → 0.8, 50 → 1.0, 100 → 1.2) and `#reputationAdjustedContractorCapacityPct` | source-verified | Pass |
| Standing read from persisted state | `hire-contractor.ts#contractorContext` → `getCounterpartyReputation(state,'contractor').score` | source-verified | Pass |
| Reputation applies to **capacity only** | `bookContractor` computes `remainingCapacityPct` from the reputation-adjusted value and then prices with `contractorQuotedRateCents(base, remainingCapacityPct)`; the market view does the same | source-verified | **Fail** — CD-05 |
| 1.2× allocation is effective | `contractorAvailableCrewDays` = `min(reputation-adjusted, physical free)`; at score 100 the adjusted value exceeds physical, so booked crew-days equal the physical pool | source-verified | **Fail** — CD-05 |
| Below-neutral standing never reduces headcount | at score < 50 the adjusted value is below physical and becomes the binding cap; there is no priority queue anywhere | source-verified | **Fail** — CD-05 |
| Overpaying neither buys capacity nor mints cash | `offeredRateCents` unused inside `bookContractor`; the handler charges `quotedRatePerAcre` | source-verified | Pass |
| Drill 2,800 stays distinct from plant 3,200 | `BASE_RATE_CENTS` table | source-verified | Pass |

## Full trace

1. `bookContractor` builds the week quote: `poolCrewDays = contractorPoolCrewDays(seed, service, week, year)`,
   `bookedCrewDays = round(pool × contractorBookedShare(...))`.
2. `contractorAdjustedRemainingPct(quote, {bookedCrewDays, contractorScore})`:
   `applyContractorBookings(pool, seededBooked, ownBooked)` → `%`; then
   `reputationAdjustedContractorCapacityPct(pct, score)` → `round(pct × (0.8 + score/250) × 100)/100`, clamped 0..100.
3. `contractorAvailableCrewDays` takes `min(floor(adjusted% × pool), floor(physical% × pool))`.
4. On success, `rateCents = contractorQuotedRateCents(baseRate, remainingCapacityPct)` (the adjusted
   value), rounded up to 10-cent steps and capped at 2.5× base.
5. The handler refuses below-quote offers and charges the quote; a higher offer is echoed as ignored.
6. `contractorMarketView` (get_machinery_status / get_contractor_market) repeats steps 1–4 and
   publishes `quotedRateCentsPerAcre`.
7. Persisted: the booking stores `ratePerAcreCents` and `amountCents = round(rate × acres)`.
8. Ledger/NAV: `contractor_expense` debit / cash credit at settlement; standing is not valued into NAV.

## Source-derived arithmetic

Same physical week (50% of the pool already booked), 40-acre field:

| Standing | Factor | Adjusted remaining | Rate ¢/acre | Bookable crew-days (pool 20) |
| --- | --- | --- | --- | --- |
| 0 | 0.8 | 40% | 4,312 → 4,320 | 8 |
| 50 | 1.0 | 50% | 3,850 | 10 |
| 100 | 1.2 | 60% | 3,472 → 3,480 | 10 (physical cap) |

The rate moves 840 ¢/acre (≈ $336 on 40 acres) with standing, and the 1.2× case gains no crew-days.

## Findings

- CD-05 (Medium): reputation changes price; 1.2× never effective; < 50 cuts headcount.
- CD-14 (Medium): the market view's `availableCrewDays` does not apply the physical cap.
- CD-18 (Low): `cancellationPenaltyCents(rateCents, crewDays)` uses a different unit basis from the
  locked cost actually charged.
