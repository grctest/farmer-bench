# Stage 1 — Trigger

**Question:** Is insolvency reached through documented cash and payable conditions,
never a caller claim? Does a real liquidity failure make the support and terminal paths
available?

## Evidence matrix

| Gate | Status | Evidence (class) | Exact symbol |
|---|---|---|---|
| Exposed (readout + insolvency tools provider-visible, complete schema) | PASS | source-verified | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#exportToolSchemas`; `finance.ts` `get_insolvency_status` (order 36.5, phase `*`, auto-closed schema `additionalProperties:false`) |
| Reachable (a real liquidity failure makes support/terminal paths available) | PASS | source-verified | `src/farmbench/engine/scoring.ts#bankruptcyReason` (1788–1806); `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (176–187) |
| Executed (terminal settlement runs once, records a specific reason) | PARTIAL — reason recorded state-side; settlement is manifest-only, not an agent call | source-verified | `bankruptcyReason` returns the reason; `src/farmbench/season/attempt.ts#terminalSettlementPosting` computes it once per bankrupt attempt |
| Effective (insolvency derived from creditor truth) | PASS | source-verified | `bankruptcyReason` reads only `state.finance.*`; no caller-supplied reason is accepted |
| Observable & recoverable (reason disclosed) | PASS | source-verified | `finance.ts#get_insolvency_status` publishes `insolvent`, `reason`, `navCents` |
| Settled & durable (one terminal post, identical hashes) | N/A at trigger; covered in stage 4 | — | — |
| Repeatable & economical | N/A at trigger | — | — |

**Stage verdict:** **Fully functional for detection/disclosure** (all applicable gates
pass). The trigger itself is state-derived and cannot be manufactured by a tool claim.

## Complete trace

- **Public tool / action:** `get_insolvency_status` (`finance` domain, action
  `get_insolvency_status`, phase `*`, `readOnly: true`). No arguments; closed generated
  schema `{"type":"object","additionalProperties":false}` (`registry.ts#exportToolSchemas`
  1178–1185). Also `request_emergency_micro` (order 21.5, `M/A/E`) names
  `get_insolvency_status` as its `enablingTool` on a `NOT_ELIGIBLE / NO_DISTRESS`
  refusal — `finance.ts` 584–595.
- **Registration & availability predicate:** `financeToolEntries` entry order 36.5
  (`src/farmbench/tools/registry/finance.ts:1775`). Admitted by
  `registry.ts#isAgentAdmitted` (`placeholder !== true && agentSafe !== false`, 962–964)
  and `providerVisibleTools()` (968–969); phase `*` means every phase in
  `availableToolsForState` (1054–1078). No `available` or `prerequisite` predicate on
  this tool.
- **Handler:** `finance.ts:1785–1819`. Calls `bankruptcyReason(state)`; on a non-null
  reason calls `terminalSettlementPayout(state, undefined,
  absoluteRunDay(state.clock.yearIndex, state.clock.day))` inside a `try/catch` and
  publishes the insolvency result. Returns the **unchanged** `state` (read-only).
- **Engine mutation:** none by the tool. The trigger counters are advanced only by
  `covenantsNight`: `negativeCashDays` increments when `cashCents < -200_000`;
  `insolventDays` increments when `computeNav(next).total < 0`
  (`lending-night.ts:176–181`). A `mandatoryPaymentFailure` candidate is promoted when
  `cashCents < -200_000 && debtCents >= operatingLineCents` (169–175).
- **Scheduler / Night caller:** `src/farmbench/engine/finance-system.ts:192`
  `next = covenantsNight(next, ctx)` — deliberately the last Night pass so cash/NAV from
  inventory carry and auxiliary settlements are observed first (comment 190–191).
  Finance composer is a no-op outside the night phase (`lat.md/finance.md#Night settlement`).
- **Persisted state & invariants:** `FinanceState` (`src/farmbench/engine/state/finance-state.ts:21–24`)
  holds `negativeCashDays`, `insolventDays`, `defaultedLoanId`,
  `mandatoryPaymentFailure`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
  validates `defaultedLoanId` still names a real term loan (1291–1298) and the failure
  record's year/day/amount/shortfall (1314–1328); it bounds the two counters as
  non-negative at 1551–1556.
- **Observation / alert:** `bankruptcyReason` is re-read by
  `src/farmbench/engine/observe.ts` (observation `ledger.bankruptcyReason` at
  `src/_elysia/app/src/sessions/observation.ts:1782`), by `forcedWindowDeadline`
  (`scoring.ts#forcedWindowDeadline`, 1831–), and by dispatcher/scripted loops. The
  read-only status tool is the agent-facing disclosure.
- **Ledger / NAV settlement:** the trigger is NAV-based (`computeNav`); no ledger entry
  is posted by the trigger. Ledger posting is a stage-4 concern.
- **Exact source symbols:** `bankruptcyReason`, `isBankrupt` (scoring.ts 1042, 1788);
  `covenantsNight` (lending-night.ts 149); `emergencyMicroDistressReason` (credit.ts 268,
  mapped `NEGATIVE_CASH|LOAN_DEFAULT|MANDATORY_PAYMENT_FAILURE|INSOLVENT|AT_CREDIT_LIMIT`);
  `get_insolvency_status` handler (finance.ts 1785).
- **Evidence class:** source-verified throughout. Runtime behavior **not re-probed**
  (fixed-seed dispatcher probe not authorized).

## Persona-specific trigger note

For seed `'3'` / `realism_v1` / full-field 365-day opening, the source-derived trigger is
`insolventDays >= 3`, i.e. **three consecutive Night closes with negative `computeNav`**.
The exact calendar day is a function of the run's Night NAV path and was not probed;
per the gate rule it is reported as a condition, not a claimed specific day. Committed
reference attempts (seeds 1/2/3, `docs/reference/scripted-year-baseline.json`) are all
`completed`/unprofitable and therefore exhibit **no** insolvency — they cannot be used
to assert an exact day (committed-artifact, historical lead only).
