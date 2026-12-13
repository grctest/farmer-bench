# Stage 5 - Pricing, rate curve and reputation

**Claim under test:** `contractorRate` implements 3,500 x (1 + 1.5 x bookedShare^2), capped at 2.5x (8,750c/acre); the per-acre quote is rounded up to whole tens of cents; the offered rate must be at or above the quote; and `reputationAdjustedContractorCapacityPct` applies `0.8 + score/250` to capacity, not price.

## Verdict: Fully functional

The formula, cap and rounding are exactly as published. Standing enters through capacity, and because the rate is a function of remaining capacity, standing also lowers the rate indirectly (Low `CH-06`). The physical-cap gap in published hints is `CH-04` (Medium).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Rate curve | `src/farmbench/engine/commercial-helpers.ts:16-29` | source-verified | Pass - `base*(1+1.5*booked^2)` |
| Ceiling 2.5x | `src/farmbench/engine/commercial-helpers.ts:13,25-28`; re-exported at `src/farmbench/engine/contractor-capacity.ts:16-17` | source-verified | Pass - 8,750c/acre for combine |
| Rounding to 10c | `src/farmbench/engine/commercial-helpers.ts:27` (`Math.ceil(rate/10)*10`) | source-verified | Pass |
| Quote delegates | `src/farmbench/engine/contractor-capacity.ts:192-197` | source-verified | Pass |
| Offered rate >= quote | `src/farmbench/tools/registry/machinery/hire-contractor.ts:578-593` (booked), `:742-763` (immediate) | source-verified | Pass |
| Higher offer cannot raise locked cost | `src/farmbench/tools/registry/machinery/hire-contractor.ts:596-605,764` | source-verified | Pass |
| Standing factor 0.8 + score/250 | `src/farmbench/engine/contractor-capacity.ts:499-514` (`:509`) | source-verified | Pass - score clamped 0..100, default 50 |
| Standing applied to capacity only | `src/farmbench/engine/contractor-capacity.ts:440-453` | source-verified | Pass structurally |
| Standing read from persisted state | `src/farmbench/tools/registry/machinery/hire-contractor.ts:135-144`; `src/farmbench/engine/reputation.ts:208-261` | source-verified | Pass - no caller label |
| Physical cap at booking | `src/farmbench/engine/contractor-capacity.ts:385-395` | source-verified | Pass |
| Rate priced from adjusted capacity | `src/farmbench/engine/contractor-capacity.ts:380-400`; market `src/farmbench/tools/registry/machinery.ts:474-499` | source-verified | Low side effect - trusted standing lowers the rate as well as raising capacity (`CH-06`) |
| Hints capped physically | `src/farmbench/engine/contractor-capacity.ts:238-264` | source-verified | Fail (`CH-04`) |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** As stage 1.
- **Handler.** `contractorWeekQuote` produces the market; `bookContractor` prices the accepted crew-days.
- **Engine mutation.** Reputation changes only through `adjustReputation` (+2 honour, -3 forfeiture).
- **Scheduler/Night caller.** Settlement re-reads the locked `amountCents`; it never re-prices.
- **Persisted state and invariants.** `amountCents` is the locked cost; `ratePerAcreCents` is persisted in the spec.
- **Observation and alerts.** Quote rows publish `baseRateCents`, `quotedRateCents`, `quotedRateCentsPerAcre`, `remainingCapacityPct` and `index`.
- **Ledger/NAV.** The locked cost is the ledger amount.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-06` (Low): reputation-adjusted remaining capacity feeds `contractorRate`, so a trusted farm gets both more capacity and a lower rate; if "capacity only" is the contract, price should use physical remaining.
- `CH-04` (Medium): the readout can advertise crew-days the booking path will refuse.
