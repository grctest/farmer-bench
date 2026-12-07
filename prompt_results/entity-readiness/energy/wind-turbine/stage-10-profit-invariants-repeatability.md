# Stage 10 — Profit, invariants and repeatability

## Stage question

Does a fixed-seed 365-day wind year reconcile through capital, decommission, wind generation, floor, export share and 8¢/kWh, does a second year persist history, and do invariants hold?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All tools registered. |
| Reachable | Pass | source-verified | Funded farm + empty field can complete by hand. |
| Executed | Pass | source-verified | Each step mutates synchronously. |
| Effective | Partial | source-verified | Floor non-monotonic; grid gate bypassable. |
| Observable | Pass | source-verified | Status reports each step. |
| Settled & durable | Pass | source-verified | Year and sequence stamps persist; invariants run per call. |
| Repeatable | Pass | source-verified | Second year and new credit re-open settlement. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Capital + 10% decommission | `convertFieldToEnergy` 619-644 | source-verified | Confirmed. |
| Wind kWh formula | `settleEnergyContracts` 811 | source-verified | Confirmed. |
| 40% floor | 822-828 | source-verified | Non-monotonic. |
| 50% export / 8¢ | 820; `powerExportQuoteCents` | source-verified | Confirmed. |
| Second year settles | `due` filter | source-verified | Confirmed. |
| Second export after new credit | sequence guard 635-655 | source-verified | Confirmed. |
| Invariants | `dispatcher.ts` 1518-1535; `invariants-extra.ts` 244-331, 350-363 | source-verified | Meter fields partially covered. |

## Source-verified arithmetic (1 acre, full condition, one year)

- Capital 1,400,000¢; decommission payable 140,000¢.
- Mean wind ≈4.5 m/s → resource multiplier ≈0.75.
- kWh ≈ 6 × 0.35 × 8760 × 0.75 ≈ 13,797.
- Contracted ≈ 6,898 kWh × 8 = 55,188¢; export ≈ 6,898 × 8 = 55,188¢; gross ≈ 110,376¢ vs the published 160,000¢ figure. Payback ≈ 12.7 years before decommission.

Arithmetic only, from source constants. Not a run; not proof of profitability.

## Source-verified specifics and gaps

- Loop complete and repeatable by hand.
- No automatic settlement (EN-WIN-05).
- Meter fields not bounded by invariants (EN-WIN-07).
- Runtime not re-probed; no runtime success claimed.
