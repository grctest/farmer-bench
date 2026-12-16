# Stage 7 — Observation and alerts (operating line)

Verdict: **Partially functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Status tool | `get_credit_status` (order 27, phase `*`) publishes rating, product, amount, denial screen, filed docs, `primePct`, `operatingLine` block, term loans, `defaultedLoanId`, standing, `nextDue`, `enablingTool` | Pass |
| Lender status tool | `get_lender_status` registered at `src/farmbench/tools/registry/finance.ts:1492` | Pass |
| Deadline wall | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` pushes `lender_review_window` (day 30, `file_report`), `lender_operating_line_due` (day 275, `get_lender_status`, amount = debt), `lender_covenant_check` (day 306, `get_lender_status`) | Pass |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` publishes `cashFlow` from the same obligation items and `operatingLineCents`; notices carry freeze/waiver/default events | Pass |
| Line rate disclosed | The actual rate charged by `interestAccrualNight` is not in any readout; `rateBps` is the `equipment_term` rate | **Fail (OL-A)** |
| Next enabling tool | `get_credit_status.enablingTool = 'request_credit'`; draw/repay tools exist and are advertised in `M/A/E` | Pass |

## Trace

- Read tools: `get_credit_status` → `creditDecision`/`creditProductAvailable`/`creditRateBps`; `get_lender_status` → lender package, covenant and lien readouts.
- Alerts: `namedDeadlines` → observation `deadlines`; `OPERATING_LINE_FROZEN`, `COVENANT_WAIVER`, `COVENANT_DEFAULT` notices.

## Findings

- **Medium (OL-A)** repeated from stage 1: a hidden charged rate is agent friction; the agent can read prime and standing factor but must recompute the spread itself.
- No hidden covenant breach: breach/waiver/default state is written to applications markers and notices and appears in `get_lender_status`.
