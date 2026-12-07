# Stage 9 - When to sell, and price by quality

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Readiness class | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` feedlot branch: `ready = share >= 0.7 && share <= 1.4 && !sick`; `daysOnFeed = daysSinceBirth - WEAN_MIN_AGE_DAYS.feedlot`; `monthsLate` past the ready window | source-verified |
| Sale gate | `livestockSaleGate` (withdrawal, standstill, quarantine, traceability) | source-verified |
| Price by grade | carcass grade from persisted state; grade discounts applied at settlement | source-verified |
| Single settlement | `postLedgerEntry` posts cash once | source-verified |

## Findings

None new. Selling at ~650 kg realises the full carcass; holding past the FCR-6 cap burns feed because weight is capped at 650 kg while maintenance continues.
