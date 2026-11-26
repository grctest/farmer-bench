# Stage 08 — Profit, invariants and repeatability — biogas digester

Gate classification: **Partial (technical loop source-reachable; cash-negative within horizon)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 2,000,000¢ capital, 1,000,000¢ flat revenue | `diversified-enterprises.ts:273-274` |
| source-verified: digestate 10 kg/head × 2¢/kg | `diversified-enterprises.ts:277-279` |
| source-verified: year stamp persists on digester and field application | `DigesterState.lastSettledYearIndex:241`, `field.lastDigestateYearIndex` |
| source-verified: `digesterNavDeltaCents` = +200,000¢ | `diversified-enterprises.ts:870-877` |
| source-verified: invariants after every tick | `tick.ts#runTick:99-104` |
| committed-artifact: 365-day horizon | `lat.md/glossary.md:9`, `README.md:3-5` |

## Full implementation trace

Public tool/actions: `buy_livestock` (reach 100 head), `build_digester`, `settle_biogas_revenue`, `apply_digestate`, `get_enterprise_status`, `advance_one_day`/`end_phase`.
Schema/registration: each registered once; generated schemas; no caller amount/price argument on digester tools.
Availability: M/A/E mutations, `*` reads; horizon guard at `dispatcher.ts:1217-1234` prevents stepping past the final day.
Handler → engine mutation: build posts capital and creates structure; settlement posts 1,000,000¢ and mints one digestate lot per year; application consumes lot into soil; no Night auto-settlement.
Engine mutation: `lastSettledYearIndex`, inventory lot id (year-stamped) and field `lastDigestateDay/YearIndex` persist across ticks and year boundaries.
Scheduler/Night: canonical tick order includes livestock, markets, finance and scoring; `powerAvailable` can change on storm nights and gates only new builds.
Observation/alert: status returns last-settled year; no due day or lot balance (F-09); second-year re-settlement is source-possible via a new year index.
Ledger/NAV/settlement: cash once per year; digestate inventory consumed once per field-day; NAV delta computed as structure resale + annual revenue − capital; no decommission liability.
Invariants: hub checks ledger/cash equality and inventory quantities; digester records unchecked (F-10).

## Economic reconciliation (source-derived, not runtime)

At 100 head: capital **−2,000,000¢**, annual flat cash **+1,000,000¢**, digestate 1,000 kg × 2¢ = **+2,000¢** of inventory basis (not cash). First-year net cash ≈ **−1,000,000¢**; NAV delta = 1,000,000 + 1,200,000 − 2,000,000 = **+200,000¢** plus up to 2,000¢ of soil/inventory value if applied. Break-even needs roughly two annual settlements, beyond a single 365-day scored year. No fixed-seed run was executed; this is arithmetic, not a measured profit.

Technical support: **Partially functional**. Economic viability: **Not profitable in year one** under source arithmetic; multi-year viability source-plausible but not runtime-verified.
