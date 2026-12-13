# Stage 5 - Pricing, rate curves and reputation

Verdict: **Fully functional** for the published curve (one Low: standing also moves the price; DRL-12).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Base 2,800c/acre | `BASE_RATE_CENTS.drill = 2800` | source-verified: `src/farmbench/engine/contractor-capacity.ts:60-71` |
| Quadratic share curve | `contractorRate`: `booked = 1 - remaining/100`; `rate = base * (1 + 1.5 * booked^2)` | source-verified: `src/farmbench/engine/commercial-helpers.ts:16-29` |
| 2.5x ceiling = 7,000c | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`; `min(base*2.5, ceil(rate/10)*10)`; 2,800 * 2.5 = 7,000 | source-verified: `commercial-helpers.ts:13,24-28` |
| Whole-cent quote | rate is rounded up to a 10c step, so the per-acre quote is a whole number of cents | source-verified: `commercial-helpers.ts:24-28`; `contractor-capacity.ts:192-194` |
| Offered rate must meet the quote | below-quote or non-integer offers return `VALIDATION_ERROR`; a higher offer is echoed as `ignoredArgs` and the quote is charged | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:572-605` |
| Zero capacity has no rate | `contractorWeekQuote` publishes 0 and `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` if called at <= 0; the hire path checks capacity first | source-verified: `contractor-capacity.ts:311-352`; `commercial-helpers.ts:20-22` |
| Reputation factor | `factor = 0.8 + clamp(score)/250`, applied to remaining pct and clamped 0..100 | source-verified: `contractor-capacity.ts:499-522` |
| Published factor points | score 0 -> 0.8; 50 -> 1.0; 100 -> 1.2 | source-verified: arithmetic on `contractor-capacity.ts:499-522` |
| Standing is persisted state | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` | source-verified: `hire-contractor.ts:143-152`; `src/farmbench/engine/reputation.ts:144-155` |
| Standing cannot create headcount | `bookContractor` caps the adjusted figure at the physically free crew-days | source-verified: `contractor-capacity.ts:400-418` |
| No cash mint | the rate and locked cost are derived from state; a higher offer is never charged | source-verified: `hire-contractor.ts:585-605` |
| `drill` distinct from `plant` | 2,800 vs 3,200 base, 20 vs 30 pool | source-verified: `contractor-capacity.ts:60-71,89-100` |
| Applied to capacity only | false in part: the adjusted remaining pct is also the input to the quoted rate, so better standing lowers the price as well as raising allocable capacity | source-verified: `contractor-capacity.ts:311-352,499-522`; `hire-contractor.ts:143-152` (DRL-12) |

## Notes

- At neutral standing (50) the factor is exactly 1, so the quote equals the physical-share quote.
- At standing above 50 `contractorAdjustedRemainingPct` can exceed the physically free share; market views publish that higher figure, while `bookContractor` caps allocation. This is the same capacity-hint mismatch recorded as NEW-02 in `custom-combine-harvest`; it is not duplicated as a separate finding here beyond DRL-12's price note.
