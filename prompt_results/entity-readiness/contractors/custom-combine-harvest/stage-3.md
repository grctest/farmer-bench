# Stage 3 — Seasonal capacity windows

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe (no seeded weekly values are claimed).

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Peak week 30, 3-week Gaussian share | `contractor-capacity.ts:74,86,150-175` | source-verified | Present |
| Pool 24 × 0.85–1.15 weekly | `contractor-capacity.ts:89-99,121-142` | source-verified | Present |
| Booked share visible before week 30 | `machinery.ts#contractorMarketView:531-581`; `get_contractor_market:1967-2002` | source-verified | Present (9 weeks) |
| Peak exhaustion → `CONTRACTOR_UNAVAILABLE`, not invisible queue | `machinery.ts:2483-2497,2325-2339`; `contractor-capacity.ts:398-415` | source-verified | Present |

## Trace
`contractorBookedShare` uses `exp(-0.5*((week-30)/3)^2) * (0.55+0.45*noise)` clamped to 0..1 (`contractor-capacity.ts:162-175`); `contractorWeekQuote` rounds `pool*share` into `bookedCrewDays` (`321-323`). An early low-share week therefore has real free crew-days, and a peak week can reach zero. `bookContractor` refuses at `remainingCapacityPct <= 0` or insufficient crew-days and names `nextAvailableWeek` from a 9-week crew-day-aware scan (`400-414`). The refusal notice is appended via `withContractorRefusalNotice` (`machinery.ts:448-471`) and is non-destructive. Maturity and capacity must be reconciled by the agent: the maturity gate (`2579-2593`) is independent of the quote window.

## Verdict
**Partially functional** — the capacity mechanics are source-verified; the prompt's 8-week surface differs from the shipped 9-week surface (CH-01).
