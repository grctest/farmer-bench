# Stage 5 - Pricing, rate curves and reputation

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Partially functional.** The published curve is exactly `900 × (1 + 1.5 × bookedShare²)`, ceiled to whole dimes and capped at 2.5×, the per-acre quote is enforced as a floor on any offer, and the 0.8-1.2 standing factor is applied to capacity with a physical cap in the booking gate. Two defects: standing also changes the *rate*, and the market readout re-derives a "booked" number from the standing-adjusted remainder rather than the seeded NPC share.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| `contractorRate = base × (1 + 1.5 × booked²)`, ceil to dime, 2.5× cap | `src/farmbench/engine/commercial-helpers.ts:16-29`; `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` at `:13` | source-verified | Pass |
| `contractorQuotedRateCents` delegates to the curve | `contractor-capacity.ts:213-218` | source-verified | Pass |
| Per-acre quote floor on the offer | Booked: offer must be a whole cent ≥ `quotedRatePerAcre` (`hire-contractor.ts:580-601`); immediate: same (`:748-771`); committed tests (`tests/contractor-quote.test.ts:132-162`) | source-verified / committed-artifact | Pass |
| Standing factor is `0.8 + score/250` | `contractorAllocationFactor` (`contractor-capacity.ts:522-527`); 0/50/100 -> 0.8/1.0/1.2 pinned by `tests/contractor-quote.test.ts:90-100` | source-verified / committed-artifact | Pass |
| Factor capped at the physically free crew-days | `contractorAvailableCrewDays` takes the min of standing-adjusted and physical free (`contractor-capacity.ts:464-477`) | source-verified | Pass |
| Standing is read from persisted state | `getCounterpartyReputation(state, 'contractor')` (`hire-contractor.ts:148-153`); persisted by `adjustReputation` (`src/farmbench/engine/reputation.ts:196-249`) | source-verified | Pass |
| Standing applies to capacity only, never the rate | Rate is computed from the standing-adjusted remaining percentage: `remainingCapacityPct = contractorAdjustedRemainingPct(...)`, then `contractorQuotedRateCents(quote.baseRateCents, remainingCapacityPct)` (`contractor-capacity.ts:389-405`; tiling `hire-contractor.ts:155-170`; market view `machinery.ts:463-471`) | source-verified | Fail (CSP-07) |
| Market readout reports the seeded booked share | `bookedCrewDays: Math.round(poolCrewDays * (1 - adjusted / 100))` (`machinery.ts:479-482`) is derived from the standing-adjusted remainder, not `quote.bookedCrewDays` (published separately as `seededBookedCrewDays`) | source-verified | Fail (CSP-08) |
| 100% booked publishes a sane quote | `quotedRateCents: remainingCapacityPct > 0 ? ... : 0` (`contractor-capacity.ts:350-353`; `machinery.ts:436-438`) | source-verified | Low defect (CSP-13) |
| Ceiling is reachable | At exactly 100% booked the code returns 0 instead of the 2,250¢ ceiling; the cap is only approached at vanishing positive remaining capacity (`commercial-helpers.ts:23-28`) | source-verified | Low defect (CSP-13) |

## Full trace

- **Public tool/action and schema**: `get_contractor_market` (no arguments), `get_machinery_status` (`contractor.quotes`), `hire_contractor` (`rateCentsPerAcre`), `get_shared_market` (`service`).
- **Registration and availability**: orders 71.9 / 43 / 72 / 136.
- **Handler**: `contractorMarketView` (`machinery.ts:448-498`); `bookContractor` (`contractor-capacity.ts:363-436`); `tilingRatePerAcre` (`hire-contractor.ts:155-170`).
- **Engine mutation**: none - every rate is a pure function of seed, service, week, booked crew-days and score.
- **Scheduler/Night caller**: the locked rate is persisted on the booking (`ratePerAcreCents`) and settled at Night; no re-pricing.
- **Persisted state and invariants**: booking `ratePerAcreCents`/`amountCents`; reputation score; NAV payable.
- **Observation/alert**: `quotedRateCents`, `quotedRateCentsPerAcre`, `index`, `contractorAllocationFactor`, `contractorBand` (`observe-views.ts:5528-5540, 5809-5811`).
- **Ledger/NAV settlement**: `ratePerAcre × acres` at settlement (`coop-system.ts:1400-1426`).
- **Exact symbols**: `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE`, `contractorQuotedRateCents`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`.
- **Evidence class**: source-verified; committed-artifact for the curve/standing tests.

## Assessment

The arithmetic is correct and the anti-exploit property holds: an offer cannot raise capacity or the locked cost, and reputation cannot buy crew-days beyond the physical pool. But reputation leaks into the price through the capacity input: at 50% physical remaining a score-100 farm is quoted as if 60% remained (lower rate), and a score-0 farm as if 40% remained (higher rate). The docs and the prompt frame standing as a priority signal only. The readout compounds the problem by presenting `pool × (1 - adjusted)` as `bookedCrewDays`, which can report zero NPC bookings when the pool is actually full, and by publishing `availableCrewDays` without the physical cap.
