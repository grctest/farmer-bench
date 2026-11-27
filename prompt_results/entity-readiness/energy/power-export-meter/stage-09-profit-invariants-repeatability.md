# Stage 09 — Profit, invariants and repeatability — power export meter

Gate classification: **Partial (incremental cash source-derived; durability unverified)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: export tariff 8¢ and share 0.5 | `power-system.ts:35`, `diversified-enterprises.ts:270` |
| source-verified: cash posted once per balance | `power-system.ts#settlePowerExport:454-493` |
| source-verified: totals persist across ticks | `PowerState.exportMeterKwh/exportedKwh/exportCreditTotalCents:22-28` |
| source-verified: year stamp written, never read | `power-system.ts:491-492` (F-14) |
| source-verified: outage erases totals | `power-system.ts#reportGridOutage:146-163` (F-02) |
| source-verified: neutral power NAV bucket | `scoring.ts#environmentalQualityBreakdown:446-453` |
| committed-artifact: 365-day horizon | `lat.md/glossary.md:9`, `README.md:3-5` |

## Full implementation trace

Public tool/actions: `settle_energy_contracts` (credit), `sell_power_export`/`settle_power_export` (cash), `get_power_status`, `advance_one_day`/`end_phase`.
Schema/registration: each registered once; generated schemas; dispatcher horizon guard at `dispatcher.ts:1217-1234`.
Availability: export mutations M/A/E; no meter or grid predicate; first enabling tool disclosed only on empty-meter rejection.
Handler → engine mutation: crediting from upstream site settlement; settlement from state quote; no caller values. No Night auto-settlement.
Engine mutation: `exportedKwh` and `exportCreditTotalCents` accumulate across settlements and years; `exportMeterKwh` resets to zero; `lastExportYearIndex/Day` written but never read (F-14). Any `reportGridOutage` in a later tick erases all of them (F-02).
Scheduler/Night: canonical order puts `events` before `markets`/`finance`, so a storm in a tick can precede settlement; `advancePowerNight` preserves meter fields.
Observation/alert: status and quote slices show the current balance, not cumulative totals as a due-day ledger; conflicting enabling tool (F-08).
Ledger/NAV/settlement: one cash posting per balance; no receivable; NAV power bucket neutral with no producer, so the meter adds value only through cash.
Invariants: hub validates ledger/cash but not meter fields (F-10).

## Economic reconciliation (source-derived, not runtime)

Assumptions: one upstream acre of solar settled with a full-year metered total (~14,900 kWh); 50% export share → ~7,450 kWh; 8¢/kWh → **≈59,600¢** of incremental cash with no capital or liability of its own. A below-floor season reduces metered kWh and the quote proportionally; an above-floor season raises both. Wind's 8760-hour basis yields a larger meter balance than solar's season-to-date sum (F-06 in the site packs). No fixed-seed run was executed; these are arithmetic bounds, not measured profit.

Technical support: **Partially functional**. Economic viability: **positive but conditional on an upstream site**; standalone meter profitability is not independently verifiable, and durability defects prevent a runtime claim.
