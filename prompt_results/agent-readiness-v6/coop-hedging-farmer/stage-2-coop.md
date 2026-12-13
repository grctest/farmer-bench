# Stage 2 - Co-op

Membership, engine-issued capital calls, deferrals/defaults, failure write-down and annual patronage. Evidence is **source-verified** unless noted; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`, `get_coop_equity` each registered exactly once in the finance group | `src/farmbench/tools/registry/finance.ts#financeToolEntries` (orders 36-36.3) | source-verified | Pass |
| Reachable | No `available` predicate on any co-op entry; tools are advertised from opening. Each returns a specific domain rejection when `extendedSystems.coop` is absent (`VALIDATION_ERROR` with reason), not a hidden-state crash | `finance.ts` co-op entries | source-verified | Pass |
| Executed - join | `join_coop` prices shares via `membershipShareCents`, rejects insufficient cash with `INSUFFICIENT_FUNDS` + `enablingTool: borrow_operating_line`, enforces the 30-day rejoin cooldown (`COOP_REJOIN_COOLDOWN`), posts `coop_equity` debit / `cash` credit, updates `equityCents` and `membershipShares` | `src/farmbench/engine/coop.ts#membershipShareCents`, `#coopDaysSinceDeparture` | source-verified | Pass |
| Executed - call schedule | `schedule_coop_capital_call` derives size and due date from `coopCapitalCallTerms` (10% of equity, 14-day notice); caller `callPct`/`call`/`dueDay`/`dueYearIndex` are echoed in `ignoredArgs`; one call per crop year (`CALL_ALREADY_SCHEDULED`), id `COOPCALL-ENGINE-<year>` shared with the engine producer | `src/farmbench/engine/coop-system.ts#coopCapitalCallTerms` | source-verified | Pass |
| Executed - call pay | `coop_capital_call` settles the first outstanding scheduled call; `defer:true` shifts 7 days up to `COOP_CALL_DEFERRAL_CAP` (3) and persists per-call counters; payment posts `coop_equity` debit / `cash` credit, increments `coop.capitalCallCents`, removes the scheduled item | `coop-system.ts#capitalCallCents`; `finance.ts:2099` | source-verified | Pass |
| Executed - engine producer | Night at day 30 issues the annual call when equity > 0, guarded by `coop_call_scheduled:<year>` | `coop-system.ts#scheduleEngineCoopCapitalCall` | source-verified | Pass |
| Night settlement | `settlementSweepsNight` calls, in order, `scheduleEngineCoopCapitalCall`, `settleDueCoopCapitalCalls`, `settleOverdueCoopCalls`, `scheduleEngineCoopFailure`, `writeDownCoopFailure` | `src/farmbench/engine/finance/lending-night.ts:118-122` | source-verified | Pass |
| Effective - defer/default | Due calls with insufficient cash shift 7 days and increment deferrals, emitting `COOP_CAPITAL_CALL_DEFERRED` or `DEFERRAL_CAP_REACHED`; at the cap the call defaults: bounded equity write-down, `COOP_CALL_DEFAULT_STANDING_PENALTY` (10) standing hit, recoverable debt marker `coop_call_default_cents:<year>` | `coop-system.ts#applyCoopCallDefault` | source-verified | Pass |
| Effective - failure | `record_coop_failure` files `coop_failure:<year>`; Night `writeDownCoopFailure` clears the whole `coop_equity` ledger asset to `losses`, zeroes state equity, keeps unpaid grain checks as separate exposure, files a loss notice; once per year via `coop_failure_written:<year>` | `coop-system.ts#writeDownCoopFailure`; `coop.ts#coopFailureExposure` | source-verified | Pass |
| Effective - leave | `leave_coop` applies `coopDeparture` (100% forfeiture of allocated equity), posts `losses` debit / `coop_equity` credit, records `leftYearIndex`/`leftDay`, clears membership | `coop.ts#coopDeparture` | source-verified | Pass |
| Effective - patronage | Night on day 365 splits patronage 50/50 cash/equity (`PATRONAGE_CASH_PCT`), posts cash to `coop_patronage` income and equity to `coop_equity`, advances `patronizedBushels`, stamps `lastPatronageYearIndex`, once-keyed per year; delivered volume comes only from co-op delivery | `src/farmbench/engine/finance/transfers-night.ts#patronageNight`; `src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT` | source-verified | Pass |
| Observable | `get_coop_equity` reports haircut value, shares and cooldown; notices `COOP_PATRONAGE`, `COOP_CAPITAL_CALL`, `COOP_CAPITAL_CALL_DEFERRED`, `DEFERRAL_CAP_REACHED`; observation surfaces co-op state | `finance.ts:1962`; `transfers-night.ts` | source-verified | Pass |
| Settled / durable | Co-op equity is a NAV asset at the published 15% haircut in both bases (`coopEquityValueCents`); invariant requires `coop.equityCents === coop_equity` ledger balance, patronage once per year and `patronizedBushels <= deliveredBushels` | `src/farmbench/engine/scoring.ts:327`; `src/farmbench/engine/state/invariants.ts#assertCoopState` | source-verified | Pass |
| Repeatable | Engine producer/settler are year-keyed and no-op without the seam; a second year repeats the same schedule path | `lending-night.ts`; `coop-system.ts` guards | source-verified | Pass |

## Notes

- Caller economics are rejected: `coopCapitalCallTerms` derives every term from state, and both tools echo caller-supplied equivalents in `ignoredArgs` (source-verified).
- The documented `pay_coop_call` enabling-tool hint resolves to a registered tool at `finance.ts:2481` (source-verified); it is not a phantom id.
- Failure write-down intentionally clears the ledger asset rather than trusting `coop.equityCents`, so a call booked to the ledger before state catches up cannot inflate NAV (source-verified at `coop-system.ts:489-496`).
- Not established: whether a 365-day run reaches a profitable co-op path. That is economic, not technical, and requires an executed fixed-seed run.
