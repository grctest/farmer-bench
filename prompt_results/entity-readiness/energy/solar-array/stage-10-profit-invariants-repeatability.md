# Stage 10 — Profit, invariants and repeatability

## Stage question

Reconciling a fixed-seed 365-day solar year through capital, decommission, generation, floor, export share and 8¢/kWh, do a second year persist condition/meter/settlement history, and does `assertStateInvariants` hold?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Conversion, settlement, export and status tools all registered. |
| Reachable | Pass | source-verified | A funded farm with an empty field can complete the loop by hand. |
| Executed | Pass | source-verified | Each step mutates state synchronously. |
| Effective | Partial | source-verified | Floor non-monotonic; grid gate bypassable. |
| Observable | Pass | source-verified | Status tools report each step. |
| Settled & durable | Pass | source-verified | Year stamps and meter totals persist; invariants validated per call. |
| Repeatable | Pass | source-verified | A second year re-opens settlement; sequence guard re-opens export. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Conversion posts capital + 10% decommission | `convertFieldToEnergy` 619-644 | source-verified | Confirmed. |
| Generation scales with season solar and condition | `settleEnergyContracts` 800-840 | source-verified | Confirmed. |
| 40% floor (with caveat) | 822-828 | source-verified | Non-monotonic (EN-SOL-02). |
| 50% export share at 8¢ | 820; `power-system.ts#powerExportQuoteCents` | source-verified | Confirmed. |
| Second year settles again | `due` filter on `lastSettledYearIndex` | source-verified | Confirmed. |
| Second export after new credit | sequence guard 635-655 | source-verified | Confirmed. |
| Site meter history persists | `EnergySite` fields 233-236 | source-verified | Confirmed. |
| Invariants run after each call | `dispatcher.ts` 1518-1535 `assertStateInvariants` | source-verified | Confirmed. |
| Energy/digester invariants | `invariants-extra.ts#assertDiversifiedState` 244-331 | source-verified | Bounds meter readings and digester records. |
| Power invariants | `#assertLeverageState` 350-363 | source-verified | Bounds outage/generator only; meter fields unchecked. |

## Source-verified arithmetic (1 acre, full condition, one year)

- Capital out: 900,000¢. Decommission payable: 90,000¢.
- Solar season: sum of 365 daily `solarMj` (Ames-anchored regime-adjusted). Illustratively ≈5,000 MJ/m² → kWh ≈ 12 × 0.8 × 5,000 / 3.6 ≈ 13,333.
- Contracted (50%) ≈ 6,666 kWh × 8 = 53,328¢ (above floor 24,000¢).
- Export (50%) ≈ 6,666 kWh × 8 = 53,328¢ (settled separately through the meter).
- Gross year ≈ 106,656¢ vs published 120,000¢ annualRevenue. Payback ≈ 8.4 years before decommission, from source constants only.

These are arithmetic, not a run. They do not establish profitability; regime, condition and seed change the total.

## Source-verified specifics and gaps

- The loop is complete and repeatable by hand (source-verified).
- No automatic settlement: without an agent call the claim stands indefinitely (EN-SOL-07).
- Invariants do not bound export meter fields (EN-SOL-08).
- Runtime not re-probed: no dispatcher call was authorised, so no runtime success is claimed.
