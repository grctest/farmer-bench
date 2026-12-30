# Stage 5 — Pricing, rate curves and reputation

Status: **partially functional**. The 900¢ base, quadratic curve, 2.5× ceiling, 10-cent rounding, offer floor and `0.8 + score/250` capacity factor are live. However, the published quote is computed from the reputation/arena-adjusted remainder while `bookContractor` locks the rate from the raw seeded remainder, so the displayed price can be below the booking floor (F2).

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Rate curve | `contractorRate(baseCents, remainingPct)` computes `base × (1 + 1.5 × (1 − remaining/100)²)` and rounds up to the next 10 cents | source-verified |
| Ceiling | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`; `min(base × 2.5, curve)` | source-verified |
| Base / ceiling for spraying | `BASE_RATE_CENTS.spraying = 900`; ceiling 2250¢/acre | source-verified |
| Rate at 0% | `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')`; `contractorWeekQuote` / public quote surfaces map 0% to `quotedRateCents = 0` | source-verified |
| Quote floor | Booking requires `rateCentsPerAcre` to be a whole cent ≥ `quotedRatePerAcre`; below floor → `VALIDATION_ERROR`; above quote is echoed in `ignoredArgs` and not charged | source-verified |
| Reputation factor | `contractorAllocationFactor(score) = 0.8 + score/250` (score clamped 0..100): 0→0.8, 50→1.0, 100→1.2; `reputationAdjustedContractorCapacityPct` applies it to capacity only | source-verified |
| Capacity source | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` and the farm's own bookings (`bookedCrewDaysForWeek`) | source-verified |
| Quote surface | `contractorMarketView` publishes `quotedRateCents` from `contractorAdjustedRemainingPct(quote, contractorContext(...))` (standing + own bookings + arena share) | source-verified |
| Locked rate | `bookContractor` checks availability via `contractorAdjustedRemainingPct` but prices with `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)` (raw seeded remainder) → quote/charge divergence (F2) | source-verified |
| Standing persisted | `state.reputation.counterparties.contractor`; `buildObservation` publishes `contractorScore`, `contractorBand`, `contractorAllocationFactor` | source-verified |
| Trusted band | `REPUTATION_TRUSTED_MIN_SCORE = 85`; `reputationBand` returns `trusted` ≥85; observation publishes `contractorBand` | source-verified |
| Offer neutral | `offeredRateCents` never changes capacity or the locked rate | source-verified |
| Per-acre rounding | The quote is rounded up to whole 10-cent units (`Math.ceil(rate/10)*10`), not the prompt's literal `ceil(rateCents/10)`; locked cost is `round(ratePerAcre × acres)` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `get_machinery_status` (read, `'*'`), `get_contractor_market` (read, `'*'`), `get_shared_market` (service block), `hire_contractor` (`rateCentsPerAcre` validated), observation `contractor.quotes.spraying`. |
| Registration / availability predicate | Read tools are phase `'*'`; `hire_contractor` requires external labour. |
| Handler | `machinery.ts#contractorMarketView`/`#publishedRatePerAcreCents`; `hireContractorToolEntry` booking branch; `tilingRatePerAcre` for tiling. |
| Engine mutation | `bookContractor` returns a `ContractorBooking` with `rateCents = contractorRate(base, quote.remainingCapacityPct)`; no ledger entry. |
| Scheduler / Night caller | Night settlement charges the persisted `amountCents` (no repricing). |
| Persisted state & invariants | `contractorSpec.ratePerAcreCents` and `ratePerAcreCents` persisted; `amountCents` is the locked cost; reputation persisted in `state.reputation`. |
| Observation / alert | `contractorScore`, `contractorBand`, `contractorAllocationFactor`, `npcContractorCapacityPct`, `bookingsRemainingCapacityPct`, per-week `quotedRateCents`. |
| Ledger / NAV settlement | `contractor_expense` debit / `cash` credit at settlement; locked cost is a liability while pending (`scoreFarmRun`/`outstandingObligationsCents`). |
| Exact source symbols | `engine/commercial-helpers.ts#contractorRate`, `#CONTRACTOR_RATE_CEILING_MULTIPLE`; `engine/contractor-capacity.ts#contractorQuotedRateCents`, `#contractorWeekQuote`, `#contractorAdjustedRemainingPct`, `#reputationAdjustedContractorCapacityPct`, `#contractorAllocationFactor`, `#contractorAvailableCrewDays`, `#bookContractor`; `tools/registry/machinery.ts#contractorMarketView`, `#publishedRatePerAcreCents`; `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `#reputationBand`; `engine/coop-system.ts` settlement. |
| Evidence class | source-verified |

## Worked curve examples (source-derived)

| Remaining capacity | Booked share | Curve `900 × (1 + 1.5·s²)` | Published (rounded up to 10¢) |
|---|---|---|---|
| 100% | 0 | 900 | 900 |
| 50% | 0.5 | 1237.5 | 1240 |
| 20% | 0.8 | 1764 | 1770 |
| 5% | 0.95 | 2118.75 | 2120 |
| ~0% | 1.0 | 2250 (ceiling) | 2250 |

## F2 detail — quote vs locked rate

`contractorMarketView` computes `adjusted = remaining × (0.8 + score/250) × (1 − npcShare/100)` and publishes `contractorRate(base, adjusted)` as `quotedRateCents`. `bookContractor` checks availability against `adjusted` but computes the locked rate as `contractorRate(base, quote.remainingCapacityPct)`, the raw seeded remainder.

- With `score = 100` (factor 1.2) and a raw 50% remainder, the published quote is for 60% (`1120`), while the handler charges for 50% (`1240`). An agent that offers the displayed quote (`1120`) is refused with `VALIDATION_ERROR` naming `quotedRatePerAcre: 1240`.
- With `score = 0` (factor 0.8), the displayed quote is lower again (`980`) while the charge remains `1240`; an agent following the display overpays if it offers above the floor.
- Each honoured booking (+2 standing), any prior booking in the week, or an NPC arena share (`npc_contractor_share`) moves the displayed quote away from the locked rate.
- A fresh neutral farm with no bookings and no arena happens to agree, which hides the defect in simple observation.

**Fix:** introduce one shared effective-context quote helper (for example `contractorEffectiveQuote(seed, service, week, year, context)`) and use it for the published `quotedRateCents`, the booking offer floor and the locked rate; do not apply standing/arena to the price unless the quote tool and the booking both apply it identically. See `findings-and-fixes.md#f2`.

## Reputation mapping check

`contractorAllocationFactor(0) = 0.8`, `(50) = 1.0`, `(100) = 1.2`; `reputationAdjustedContractorCapacityPct(x, score)` round-clamps `x × factor` to `[0, 100]`. The factor is applied to capacity only in the booking gate, as the prompt expects; the defect is in the public quote surface.
