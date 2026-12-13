# Findings and fixes

Severity counts: **3 Medium, 4 Low** (7 findings). Source-verified only; no
dispatcher probe was run in this batch (`verification.md`).

## Medium

### D-01 - Actionable named deadlines without an enabling tool

- **Evidence:** `src/farmbench/engine/observe-alerts.ts` pushes
  `insurance:rma:premium_due` (642-647), `insurance:<policy>:premium_due`
  (672-677) and `certification:<id>:expiry` (685-691) with no tool argument.
- **Caller chain:** `namedDeadlines:512-940` -> `observe-views.ts:4457-4461` ->
  `Observation.deadlines` (`observe.ts:3973`).
- **Impact:** a premium or certification expiry arrives with a date but no next
  step.
- **Fix:** pass the appropriate registered tool (for example the premium/policy
  management tool, or `get_insurance_status`/`get_certifications` when no
  mutation exists) through the same `push` that validates references.

### D-02 - Overdue payables are excluded from the payable wall

- **Evidence:** `obligations-night.ts#upcomingObligationItems`'s `push`
  rejects ordinals before today (75-88); overdue term loans (158-161), payroll
  (102), property tax (240) and mandatory failure (241-254) are dropped.
  `overdueCents` sums only surviving rows (255-257), so it is structurally
  zero, and `cashFlow.critical` (`observe-views.ts:4651`) ignores overdue
  amounts.
- **Impact:** the most urgent payables do not raise the cash-flow alert or
  runway.
- **Fix:** include overdue rows regardless of horizon (clamp ordinal to
  `start`), compute `overdueCents` from the full set, and add overdue amounts to
  `critical`.

### D-03 - The same obligation is overdue in `deadlines` and upcoming in `cashFlow`

- **Evidence:** `ObligationState` has only `dueDay`
  (`state/finance-state.ts:53-58`); `observe-alerts.ts#obligationDeadline:272-287`
  pins the current year while `upcomingObligationItems:127-142` rolls past days
  into next year.
- **Impact:** contradictory due dates for one record near year end.
- **Fix:** persist an explicit year on the obligation (or share one rollover
  helper between both projections).

## Low

### D-04 - No lower bound or cap on the near-term deadline merge

- **Evidence:** `observe-views.ts:4462-4470` keeps every row with
  `daysUntil <= 3`; the named group stops at `-7` (4457-4461); the merged array
  is uncapped (4490-4492).
- **Fix:** apply a bounded negative window and a cap with a dropped-count
  disclosure.

### D-05 - The 60-day obligation report is computed then mostly discarded

- **Evidence:** `observe-alerts.ts:740-750` calls
  `upcomingObligationItems(state, 60)` and keeps only `lease_rent` rows.
- **Fix:** merge all report rows into `namedDeadlines` with their enabling
  tools (or pass a kind filter into the report to avoid the wasted work).

### D-06 - Obligation deadline hint is not `ok`-gated

- **Evidence:** `observe-alerts.ts:272-287` reads `.tool` from
  `validateRegisteredToolReference` without checking `.ok`;
  `enabling-tool-integrity.ts:16-28` keeps `tool` on the failure branch.
- **Fix:** gate on `ok === true` as `namedDeadlines`' `push` does
  (`observe-alerts.ts:526-546`).

### D-07 - Paid lease rent keeps its deadline

- **Evidence:** `obligations-night.ts:201-224` lists every lease installment in
  the window without a payment check; `observe-alerts.ts:740-750` pushes them.
- **Impact:** paying early does not clear the deadline, so the agent gets no
  feedback.
- **Fix:** filter installments already stamped in the ledger (the night
  settlement's once keys) or mark the deadline `settled: true`.

## Verified negatives (suspicions that did not reproduce)

- The lease-notice and RMA-cutoff omissions suspected by the prompt do **not**
  reproduce: `lease:<id>:notice`/`:renewal` are pushed with tools
  (`observe-alerts.ts:704-720`), and the Dec 10 cutoff is always added
  (`observe-views.ts:4472-4489`).
- Term-loan dues and RMA dates are in the 60-day named horizon
  (`observe-alerts.ts:618-652`).
- The short payable window is not the only horizon: cash flow uses 14 days and
  the obligations tools accept a caller horizon
  (`observe-views.ts:4627`; `tools/registry/finance.ts:1056,1116`).
