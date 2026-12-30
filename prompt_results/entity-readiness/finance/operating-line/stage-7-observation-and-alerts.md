# Stage 7 — Observation and alerts

## Scope

Verify `get_credit_status` and `buildObservation` disclose the position, its terms, next
payment or deadline, collateral status and the next enabling tool; a hidden covenant
breach or margin call is agent friction. Seed `1`, ruleset `realism_v1`, opening
`standard`, horizon 365 days. Evidence class: `source-verified` only.

## What `get_credit_status` discloses

- Position: `outstandingDebtCents`, `availableLineCents`, `operatingLineCents`,
  `defaultedLoanId`, `termLoans`.
- Terms: `primePct`, `rateBps`, `lineRateBps`, `lenderStandingScore`,
  `lenderStandingFactor`, `operatingLine: { tierCapCents, persistedLineLimitCents,
  rolloverDay }`, `borrowingBaseCents`, `availabilityReason`, `decision`/`rating`/`product`.
- Deadlines: `nextDue` from `upcomingObligationItems(state, 30)[0]` (does **not** include
  `line_due`/`covenant_check`), `processingLagDays`, `lastApplicationDay`.
- Enabling tool: `enablingTool: 'request_credit'` (does not open the operating line).
- Observations: `whatIf` gating; caller overrides echoed in `ignoredArgs`; read-only.

## What `buildObservation` discloses

- Always: `finance: { cashCents, debtCents, operatingLineCents, navCents, ... }`.
- `cashFlow`: `lineHeadroomCents` (nominal headroom capped by the persisted limit +
  collateral headroom minus debt), `runwayDays`, and a critical `cash_flow:payable_wall`
  alert when payables exceed cash + headroom.
- `deadlines`: `namedDeadlines` pushes `lender:line` (`lender_operating_line_due`,
  enablingTool `get_lender_status`, amount = debt) and `lender:covenant`
  (`lender_covenant_check`) on a 60-day horizon; `get_upcoming_obligations` adds
  `line_due` / `covenant_check` within the caller horizon.
- `lender` block: `operatingLineDueDay`, `operatingLineDaysRemaining`,
  `operatingLineHeadroomCents`, pledged/collateral status — **only when** there is a
  pledge, an open breach, or `defaultedLoanId != null` (early return in
  `lenderObservation`).
- Notices: `OPERATING_LINE_FROZEN`, `OPERATING_LINE_RESTORED`, `COVENANT_WAIVER`,
  `COVENANT_DEFAULT`, `OVERDRAFT_DISTRESS`, each mapped by `noticeEnablingTool` to
  `get_lender_status`.
- Alerts: no dedicated operating-line alert. The `finance` alert fires on payables >
  cash (cash-flow), not on line headroom or a covenant breach.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_credit_status` (phase `*`), `get_lender_status`, observation |
| Reachable | pass | reads only; available every phase |
| Executed | pass (source) | handlers build responses from persisted state |
| Effective | partial | fails to disclose line availability & line deadlines in `get_credit_status` (`OL-13`); observation `lender` block omits due-day fields for a plain borrower (`OL-16`) |
| Observable | partial | deadlines/notices reachable; no covenant alert; hidden breach until the nut check is viewed |
| Settled / durable | pass | pure reads, no postings |
| Repeatable | pass | recomputed each round |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`; observation |
| Handler | `financeToolEntries` orders 27, 31, 32 |
| Engine reads | `creditRatingFromApplications`, `operatingLineRateBps`, `lenderStandingTermFactor`, `lenderLineLimitCents`, `lenderPackageStatus`, `borrowingBaseFromState`, `upcomingObligationItems` |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` + `lenderObservation`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Night caller | none (reads) |
| Persisted state | `finance`, `programsState`, `reputation`, `ledger`, notices |
| Invariants | read-only; validated state |
| Ledger / NAV | `navCents` from terminal basis |
| Evidence class | `source-verified` |

## Findings

- **OL-13 (Medium)** — `get_credit_status` does not evaluate `operating_line` as a product:
  `availabilityReason`/`decision`/`product` default to `equipment_term` (or
  `government_direct`), `enablingTool` is `request_credit` (which rejects the operating
  line), and `nextDue` omits `line_due` and `covenant_check`.
- **OL-16 (Low)** — the observation `lender` block (due-day, days remaining, pledge
  status) is omitted for a plain operating-line borrower until a pledge/breach/default
  exists; headroom still appears in `cashFlow.lineHeadroomCents`.
- **OL-17 (Low)** — a refused consent draw records `new_debt_without_consent:<year>`; the
  tool result does not say so.

## What this stage cannot claim

No live observation was generated; the listed fields are from current source, not from a
dispatcher response.
