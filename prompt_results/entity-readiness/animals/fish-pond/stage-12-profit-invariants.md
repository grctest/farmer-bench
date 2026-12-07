# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified technically; economic result not established).

| Gate | Evidence | Class |
|---|---|---|
| Tick/ledger/NAV | pond capital as an asset; costs and sales through `postLedgerEntry`; `scoreFarmRun` includes pond assets | source-verified |
| Guards | 21st pond, over-stocking, out-of-season harvest, water shortfall, dead-fish sale | source-verified (capacity/season gates) |
| Repeatability | a second 120-day cycle fits 365; durability not run | not verifiable |
| Economic viability | feed 100 + fingerling 200 + care 500 vs 1.5 lb x 500c x grade x survival - arithmetic is positive only above a survival threshold | not established |

## Findings

- Economic viability: not established. With 1.5 lb x 500c = 750c gross per fingerling and 300c stock+feed plus 500c care per pond (not per fish), the margin is sensitive to the 0.005/day mortality over 120 days (~55% survivors before compounding) and to the grade multiplier. A fixed-seed run is required.
- Suggested probe (authorisation required): seed 1, one 1-acre pond, stock 500 fingerlings, care daily, harvest at day 120, sell; compare NAV with a no-care control and with a harvest at day 90.
