# Stage 1 — Trigger

## Scope

Insolvency is reached through documented cash, NAV and payable conditions, never a caller claim.
The documented gate is `bankruptcyReason` (`src/farmbench/engine/scoring.ts#bankruptcyReason`), with a
fixed precedence: `loan_default` → `payment_failure_cascade` → `insolvent` (3 negative-NAV nights) →
`persistent_negative_cash` (5 nights below -200,000 c with debt at the operating line) → `null`.

## Verdict

**Partially functional.** The trigger is single-sourced, written only by Night, and published read-only
by `get_insolvency_status`. It is reachable from documented state conditions and is not caller-settable.
No runtime probe was executed to confirm a specific seed-1 trigger day.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | `get_insolvency_status` is provider-visible with a closed generated input schema; no trigger tool exists by design | `financeToolEntries` order 36.5; `providerVisibleTools()` includes it | source-verified |
| Reachable | Night writers set `defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `negativeCashDays` from real state | `serviceDueTermLoans`, `covenantsNight`, `leaseRentNight`, `propertyTaxNight` | source-verified |
| Executed | Trigger is written at Night, not by a tool call; no caller claim can set it | `covenantsNight` tail; `bankruptcyReason` reads only `state.finance` | source-verified |
| Effective | One authority feeds dispatcher, scoring, snapshots and observation | `bankruptcyReason`, `isBankrupt` | source-verified |
| Observable & recoverable | `get_insolvency_status` returns `insolvent` + `reason`; `forcedWindowDeadline` publishes the last lawful window; observation reports forced NAV basis | `get_insolvency_status` invoke, `forcedWindowDeadline`, `navBasis` | source-verified |
| Settled & durable | Trigger fields are ordinary persisted `FarmState.finance` fields covered by state hashing/invariants | `assertFinance` (loan default must remain in `termLoans`, failure record shape) | source-verified |
| Repeatable & economical | Once non-null, the terminal gate is deterministic and freezes the clock; no replay can re-trigger differently | `isBankrupt`, `endPhase` early return | source-verified |

## Complete trace

| Dimension | Detail | Source symbol | Class |
|---|---|---|---|
| Public tool / action & schema | `get_insolvency_status` — `{name:'get_insolvency_status', domain:'finance', action:'get_insolvency_status', phase:'*', readOnly:true}`. Generated closed input schema has `additionalProperties:false`; published properties are (as emitted by `exportToolSchemas`): `days`, `fromDay`, `limit`, `mode`, `order_id`, `toDay`, `yearIndex`, `zone_id`, `dry_run`. Handler ignores all arguments. Returns `insolvent, reason, navCents, liquidationOrder, recoveredCents, dischargedCents, remainingDebtCents, payoutCents, advisoryOnly`. | `src/farmbench/tools/registry/finance.ts#get_insolvency_status` | source-verified |
| Registration & availability | Registered via `financeToolEntries` at `order: 36.5`; wrapped into `TOOL_REGISTRY`; admitted by `isAgentAdmitted` (not placeholder, agentSafe default true). Availability: `phase:'*'`, no `available` predicate, no `prerequisite`. After bankruptcy `availableTools` keeps it because `isTerminatedCallBlocked` returns false for `readOnly:true`/`get_*`. | `src/farmbench/tools/registry.ts#providerVisibleTools`, `#availableToolsForState`; `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` | source-verified |
| Handler | `invoke` calls `bankruptcyReason(state)`, then `terminalSettlementPayout(state, undefined, absoluteRunDay(...))` (wrapped in try/catch) and returns the fields above. | `src/farmbench/tools/registry/finance.ts#get_insolvency_status` | source-verified |
| Engine mutation | Read-only for this tool (`code:'OK'`, same `state` reference). Trigger mutation happens only in Night writers: `serviceDueTermLoans` sets `finance.defaultedLoanId`; `covenantsNight` builds `mandatoryPaymentFailure` from `ctx.paymentFailureCandidate` and increments `negativeCashDays`/`insolventDays`; `leaseRentNight`/`propertyTaxNight` set the candidate on a shortfall. | `src/farmbench/engine/finance.ts#serviceDueTermLoans`, `src/farmbench/engine/finance/lending-night.ts#covenantsNight`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `#propertyTaxNight` | source-verified |
| Scheduler / Night caller | `createFinanceSystem` composes `... → interestAccrualNight (serviceDueTermLoans) → settlementSweepsNight → ... → covenantsNight` (covenants is last so it observes the complete Night); `endPhase` runs Night only in the `night` phase. | `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/facade.ts#endPhase` | source-verified |
| Persisted state & invariants | `finance.defaultedLoanId`, `finance.mandatoryPaymentFailure`, `finance.insolventDays`, `finance.negativeCashDays`. `assertFinance` requires a defaulted loan to remain in `termLoans` and validates the failure record shape; `assertStateInvariants` runs on Night/phase boundary. | `src/farmbench/engine/state/invariants.ts#assertFinance`, `#assertStateInvariants` | source-verified |
| Observation / alert | Observation `finance.navCents` switches to forced basis when bankrupt; `forcedWindowDeadline` publishes a named deadline when terminal or one day away; `get_insolvency_status` exposes `reason`. `covenantsNight` has no separate bankruptcy alert. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/scoring.ts#forcedWindowDeadline` | source-verified |
| Ledger / NAV settlement | No ledger posting at trigger. NAV basis switches to `forced` in `scoreFarmRun`/`navSnapshot`/observation. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#isBankrupt`; `src/farmbench/engine/facade.ts#navSnapshot` | source-verified |

## Trigger conditions (source-verified)

| Reason | Condition | Writer |
|---|---|---|
| `loan_default` | `finance.defaultedLoanId !== undefined` | `serviceDueTermLoans` (loan due and `cash < loan.balanceCents` after line draw) |
| `payment_failure_cascade` | `finance.mandatoryPaymentFailure !== undefined` (candidate set on lease-rent/property-tax shortfall, then promoted by `covenantsNight` when `cash < -200,000` and `debt >= operatingLine`) | `covenantsNight` + `obligations-night` |
| `insolvent` | `(finance.insolventDays ?? 0) >= 3` where `insolventDays` counts consecutive Nights with `computeNav(next).total < 0` | `covenantsNight` |
| `persistent_negative_cash` | `cash < -200,000`, `debt >= operatingLineCents`, `negativeCashDays >= 5` | `covenantsNight` |

No caller argument can set any of these fields (they are not exposed by a tool handler); the only way
to reach them is Night settlement over real cash/NAV state.

## Status

- Evidence class: `source-verified`; no `runtime-probed` evidence.
- Trigger day: planned `insolvent`; earliest source-derived terminal day is end of day 3 Night if NAV is
  negative from day 1. Not observed at runtime.

