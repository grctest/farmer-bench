# Stage 3 — Flat revenue and settlement

## Stage question

Does `settleBiogasRevenue` pay the flat 1,000,000¢ once per year, reject a duplicate with a specific code, and refuse caller-supplied payment amounts?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | One `settle_biogas_revenue` entry (order 134). |
| Reachable | Pass | source-verified | Requires an installed digester; otherwise `PRECONDITION_FAILED` + `build_digester`. |
| Executed | Pass | source-verified | Ledger posts and record stamp. |
| Effective | Pass | source-verified | Flat annual revenue booked to cash/income; digestate booked to inventory. |
| Observable | Partial | source-verified | Data overstates cash (BG-03). |
| Settled & durable | Pass | source-verified | `lastSettledYearIndex` persists. |
| Repeatable | Pass | source-verified | Next year re-opens. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| No digester guard | `#settleBiogasRevenue` 1099-1106 | source-verified | `PRECONDITION_FAILED`, `build_digester`. |
| Once per year | 1107-1109 | source-verified | `ALREADY_SETTLED`. |
| Flat revenue posted | 1114-1130 | source-verified | `digester.annualRevenueCents` to cash/other_income. |
| Digestate value booked | 1111-1112, 1131-1147 | source-verified | Inventory debit / other_income credit. |
| Production cost posted | 1148-1164 | source-verified | Fertilizer debit / cash credit at the same value. |
| Handling cost posted | 1165-1176 | source-verified | Fertilizer debit / cash credit. |
| Caller cannot supply amount | handler passes no amount (diversification.ts 357-379) | source-verified | Payment comes from the record. |
| Cash readout | tool lines 373-374 set `revenueCents`/`flatCashCents` to 1,000,000 | source-verified | **Gap:** actual cash delta is `1,000,000 − value − cost` (BG-03). |

## Trace

`settle_biogas_revenue` → `settleBiogasRevenue(state, clock)` → digester lookup → year guard → head sum → digestate kg/value/cost → four ledger posts → inventory lot `DIGESTATE-<id>-<year>` → digester stamp → tool decorates data with flat cash and coproduct value → `assertDiversifiedState`.

## Source-verified specifics and gaps

- The once-per-year guard and the no-amount handler are correct (source-verified).
- The net cash received is the flat payment minus digestate value minus handling; the tool's `flatCashCents` is gross. At 100 head the difference is 3,000¢, at 10,000 head it is 300,000¢. Low but real.
- Settlement does not re-check the 100-head gate or power availability; the contract is flat, which is declared, but a herd reduced to zero still collects (BG-05 observation).
- Manual only: no Night caller (BG-02).
