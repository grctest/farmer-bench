# Stage 2 - Co-op

Persona record: seed `1` (fixed; **no run executed**), ruleset `realism_v1`, `standard` opening, 365-day horizon.
Verdict: **Partially functional** - membership, capital calls, deferral, default, failure write-down, patronage and the NAV haircut are live and once-keyed, but the default fires a week early, the unpaid-check exposure leg has no writer, and the membership record is rebuilt destructively on rejoin.

## Scope

`join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop` (plus `pay_coop_call`, `deliver_to_coop`, `get_coop_equity`). Checks: membership shares, cash/equity postings, payable scheduling, Night settlement, patronage split, failure write-down and NAV haircut.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `join_coop` | `finance.ts:2128`, order 36.1, phase `M/A/E`; `shares` in generated schema | buys `shares` membership shares (default 1) | posts `coop_equity` debit / `cash` credit at 100,000c/share | none | writes `extendedSystems.coop`; `assertCoopState` requires state equity == `coop_equity` ledger | observation co-op slice appears | NAV at 85% | `src/farmbench/engine/coop.ts#membershipShareCents` | source-verified |
| Exposed | `coop_capital_call` | `finance.ts:2220`, order 36.2, phase `M/A/E`, explicit extras `callPct/call/dueDay/dueYearIndex/defer` | finds first scheduled call (`dueYearIndex <= now`), pays or defers 7 days | pays cash->equity or shifts the due date and stores a deferral count | Night `settleDueCoopCapitalCalls` is the automatic payer | `scheduled` item, `programsState.funds['coop_call_deferrals:<id>']` | `COOP_CAPITAL_CALL` notice on payment; deferral/cap notices from Night | `coop_equity` + cash, NAV -15% of the call | `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` | source-verified |
| Exposed | `schedule_coop_capital_call` | `finance.ts:2384`, order 36.25, phase `M/A/E` | derives 10% of equity and due day now+14 | appends `COOPCALL-ENGINE-<dueYear>` scheduled item | engine producer `scheduleEngineCoopCapitalCall` uses the same id on day 30 | `scheduled`; payable wall includes `coop_capital_call` | `get_upcoming_obligations` row | none until paid | `src/farmbench/engine/coop-system.ts#coopCapitalCallTerms` | source-verified |
| Exposed | `record_coop_failure` | `finance.ts:2494`, order 36.26, phase `M/A/E` | writes `coop_failure:<year>` application key | none directly | Night `writeDownCoopFailure` | application marker; `assertCoopState` reads default/payable markers | `COOP_FAILURE` notice | clears `coop_equity`, equity 0, NAV loses the 85% value | `src/farmbench/engine/coop-system.ts#writeDownCoopFailure` | source-verified |
| Exposed | `leave_coop` | `finance.ts:2531`, order 36.3, phase `M/A/E` | forfeits all allocated equity | posts `losses` debit / `coop_equity` credit | none | equity 0, shares 0, `leftYearIndex/leftDay`; co-op record stays | `get_coop_equity` reports cooldown | NAV loses the asset | `src/farmbench/engine/coop.ts#coopDeparture` | source-verified |
| Reachable | all five | no `available` predicate; handlers refuse with `VALIDATION_ERROR` when `coop` is absent (join is the only opener) | - | - | - | - | `enablingTool: join_coop` on delivery, `get_coop_equity` on cooldown | - | `src/farmbench/tools/registry/finance.ts#financeToolEntries` | source-verified |
| Executed | capital call cycle | engine issues on day 30 only when equity > 0; tool can schedule any day; Night settles due calls in `settlementSweepsNight` | - | cash/equity postings | `src/farmbench/engine/finance/lending-night.ts:115-119` order: schedule -> settle -> overdue/default -> failure -> write-down | deferral cap 3, call id `COOPCALL-ENGINE-<year>` | notices | once-keyed by id | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | source-verified |
| Executed | patronage | `deliver_to_coop` splits patronage at delivery; `patronageNight` runs on day 365 before the tax audit | `patronageSplitCents` 50/50 | cash+equity postings at delivery; year-end fallback | `finance-system.ts` day-365 branch | `deliveredBushels`, `patronizedBushels`, `lastPatronageYearIndex`; invariant keeps patronized <= delivered and one settlement notice per year | `COOP_PATRONAGE` notice (year-end only) | `coop_patronage` income; `coop_equity` asset | `src/farmbench/engine/finance/transfers-night.ts#patronageNight` | source-verified |
| Effective | NAV haircut | `coopEquityValueCents` = round(equity * 0.85), floored at 0, read by `defaultPricers.coopEquity` | - | - | - | - | - | both bases read the same 85% (CH-13) | `src/farmbench/engine/coop.ts#coopEquityValueCents`; `src/farmbench/engine/scoring.ts#computeNav` | source-verified |
| Settled | failure | `writeDownCoopFailure` clears the whole ledger asset (not just state equity) and zeroes shares | - | loss/equity posting | Night only | written key `coop_failure_written:<year>`; `failedYearIndex` | failure notice with advisory member loss | NAV loses the asset once | `src/farmbench/engine/coop-system.ts#writeDownCoopFailure` | source-verified |

## Full trace

1. **Join.** `join_coop` validates a positive safe-integer share count, checks the rejoin cooldown from persisted `leftYearIndex/leftDay`, checks cash, then posts one balanced entry and writes `coop.equityCents` and `membershipShares`. `assertCoopState` reconciles state equity to the `coop_equity` ledger balance on every validated tick.
2. **Engine call.** On day 30 with equity > 0, `scheduleEngineCoopCapitalCall` appends `COOPCALL-ENGINE-<dueYear>` (10% of equity, due day 44) and a `coop_call_scheduled:<year>` marker. A member who joins later uses `schedule_coop_capital_call`, which derives the same terms from the current day and refuses a second call for the same due year.
3. **Settlement.** `settleDueCoopCapitalCalls` pays a call due today when cash covers it: `coop_equity` debit / `cash` credit, then state equity and `capitalCallCents` increase. With insufficient cash it shifts the item seven days and increments the per-id deferral count.
4. **Default.** `settleOverdueCoopCalls` defaults any call whose deferrals exceed the cap: it writes down 5% of equity, books the remainder as `accounts_payable`, records a debt marker and a payable marker, docks 10 standing points with the co-op neighbour and the co-op counterparty, and files a notice. `pay_coop_call` can later restore the written-down equity and clear the payable marker.
5. **Failure.** `scheduleEngineCoopFailure` queues a failure on day 365 if a call defaulted that year; `writeDownCoopFailure` posts the loss, zeroes equity and shares, stamps `failedYearIndex`, docks 15 standing points and files `COOP_FAILURE`.
6. **Patronage.** `deliver_to_coop` pays `5c/bu` on conforming bushels, split 50/50 cash/equity, and increments both delivered and patronized bushels. The day-365 `patronageNight` fallback pays the unpatronized remainder, then stamps the year. Patronage cash is taxable income (`coop_patronage` is in the tax income list), and the day-365 ordering puts it before the tax audit.
7. **NAV.** Holding NAV prices co-op equity at 85%. Forced liquidation applies no further haircut (factor 1), so both bases carry 85%.

## Defects and notes

- **CH-11 (Medium):** the fourth deferral is immediately defaulted. `settleDueCoopCapitalCalls` shifts the due date seven days and records deferral 4, then `settleOverdueCoopCalls` (same Night) defaults on `deferrals > COOP_CALL_DEFERRAL_CAP` without checking the shifted due date.
- **CH-12 (Low):** `writeDownCoopFailure` reads `programsState.funds['coop_unpaid_check_<year>']` for the unpaid-grain-check exposure, but no writer exists; the "unpaid checks exposed" leg is always 0.
- **CH-13 (Low):** `NAV_BUCKET_BASES.coopEquity` is `'par'` while the pricer already applies a 15% haircut, and forced liquidation adds none (`FORCED_LIQUIDATION_HAIRCUTS.coop = 1`).
- **CH-14 (Low):** `join_coop` rebuilds the co-op record from scratch and drops `deliveredBushels`, `patronizedBushels`, `capitalCallCents`, `leftYearIndex/leftDay` and `failedYearIndex`; it also has no already-member guard, so repeated joins silently buy more shares.
- **CH-15 (Low):** the co-op observation slice labels patronage as `retainedMarginCents`, publishes the average-neighbour terms multiplier as the "co-op buyer standing multiplier", and points `preferredTool` at `schedule_coop_capital_call` when a call is already scheduled.
- **Note (Low):** `leave_coop` leaves scheduled calls and default debt behind; the co-op record persists, so a later Night can still settle a call into equity after departure.
- **Note (Low):** `deliver_to_coop` bypasses the co-op channel capacity on repeat deliveries, ignores delivery slots and skips the lien gate (CH-07, detailed in Stage 3 because it is a sale path).
- **Historical lead re-checked:** `entity-readiness/finance/coop-capital-call` COOP-B is the same defect as CH-11 and is still present. COOP-A (default debt invisible to NAV) is partly fixed: the payable leg now posts to `accounts_payable`; the restorable debt marker itself stays memo-only.

## Residual variance

- No run executed: the day-30 issue, the deferral/default sequence and the day-365 patronage ordering are traced from source, not observed.
- The patronage path depends on a real co-op delivery of a conforming bushel lot; production and harvest are outside this audit's depth.
