# 5. Pricing, rate curves and reputation

## Scope

Verify the 700¢ base curve `700 × (1 + 1.5 × booked²)` capped at 2.5× (1750¢/acre), the 10-cent quote rounding, offer ≥ quote, the `0.8 + score/250` capacity factor applied only to capacity, persisted standing, and that overpaying cannot reduce freight or mint cash.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `CONTRACTOR_RATE_CEILING_MULTIPLE=2.5`; `contractorRate(base, remaining)` computes `booked = 1 - remaining/100`, `base*(1+1.5*booked**2)`, `Math.ceil(rate/10)*10`, capped at `base*2.5`, throws `RangeError('CONTRACTOR_UNAVAILABLE')` at ≤0 remaining. `contractorQuotedRateCents` delegates. `BASE_RATE_CENTS.hauling=700` → ceiling 1750c. | `src/farmbench/engine/commercial-helpers.ts:13-31`; `contractor-capacity.ts:100-110,233-236` | source-verified |
| **Reachable** | `contractorWeekQuote` guards exhausted weeks by returning `quotedRateCents:0`; `bookContractor` checks remaining before quoting; `tilingRatePerAcre` clamps remaining to ≥1. | `contractor-capacity.ts:235-266`; `machinery/hire-contractor.ts:186-199` | source-verified |
| **Executed** | Probe charged `quotedRatePerAcre`/`ratePerAcre` from `bookContractor`: 700c at day 1 week 0 and 1250c at day 218 week 31 after a +2 honour. `hire_contractor` rejects non-integer or below-quote offers and ignores over-market offers. | probe `bookedHire`, `quoteConsistency`; `hire-contractor.ts:666-699` | runtime-probed |
| **Effective** | Formula and cap hold: `contractorRate(700,0.01)===1750` in committed test; probe query. `reputationAdjustedContractorCapacityPct` uses `contractorAllocationFactor` (`0.8 + score/250`, clamped score) and caps remaining percent to 0..100; `contractorAvailableCrewDays` caps by physically free days. It is applied only to capacity (and allocation), not to the charged rate in `bookContractor`. | `contractor-capacity.ts:481-510,561-591`; committed test `contractors-custom-hauling.test.ts` (not executed) | source-verified |
| **Observable & recoverable** | `contractorScore`, `contractorBand`, `contractorAllocationFactor` are published in observation; `get_contractor_market` publishes `contractorScore`; quote surfaces publish `quotedRateCents`. However the advertised rates are on a different basis than the charge (F-03). | `observe-views.ts:8514-8525`; `machinery.ts:2081-2115`; probe `discovery`, `quoteConsistency` | runtime-probed + source-verified |
| **Settled & durable** | Charged rate is stored on the booking (`ratePerAcreCents`) and locked cost = `Math.round(ratePerAcre * acres)`; standing is persisted through `adjustReputation`; no caller offer is stored as price. | `hire-contractor.ts:690-770`; `reputation.ts:196-244` | source-verified + runtime-probed |
| **Repeatable & economical** | On the same seed, quote varies by week/seed; probe demonstrates exact reproducibility. Overpaying cannot change cash beyond the quoted cost or capacity. Economic viability remains unestablished. | probe; `contractor-capacity.ts:162-228` | runtime-probed |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| Curve and 2.5× cap | `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE` | source-verified | pass |
| 700c base / 1750c ceiling | `BASE_RATE_CENTS.hauling` | source-verified | pass |
| Quote is ceiling-to-10-cents | `contractorRate` line 23 | source-verified | pass |
| Offer ≥ quote enforced | `hire-contractor.ts:670-687` | source-verified | pass |
| Higher offer cannot price/mint | `hire-contractor.ts:688-699`; `bookContractor` | source-verified + runtime-probed | pass |
| `0.8 + score/250` capacity factor | `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct` | source-verified | pass |
| Standing read from persisted state | `contractorContext` → `getCounterpartyReputation` | source-verified | pass |
| Advertised quote equals charge | `publishedRatePerAcreCents` vs `bookContractor` | runtime-probed | F-03 High |

## Findings

- **F-03 (High)** quote displayed by `get_machinery_status`/`get_contractor_market`/observation is based on standing/bookings-adjusted remaining while the charge is based on raw seeded remaining (probe: 1560c advertised vs 1250c charged at peak week after a +2 honour).

## Stage verdict

**Partially functional.** The rate formula, ceiling, offer rejection and standing factor are implemented correctly, but advertised quote and charged rate diverge after any non-neutral standing or own booking (F-03).

