# Stage 03 - Capital calls, equity, patronage and durability (stages 4, 6, 13)

Evidence class: **source-verified**; runtime behaviour not re-probed.
Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Capital calls, schedules and capacity

**Verdict: partially functional.**

- Terms are state-derived: `coopCapitalCallTerms` (`engine/coop-system.ts:91`)
  computes 10% of persisted equity (`COOP_CAPITAL_CALL_PCT`) with a 14-day
  notice (`COOP_CAPITAL_CALL_NOTICE_DAYS`), wrapping the due date into the next
  crop year.
- Engine issue: `scheduleEngineCoopCapitalCall` (`:114-140`) runs in the Night
  lending pass on day 30 (`COOP_CAPITAL_CALL_ISSUE_DAY`), guarded by the
  year-derived applications key and the id `COOPCALL-ENGINE-<year>`.
- Agent issue: `schedule_coop_capital_call` (`registry/finance.ts:2263`) uses the
  same terms and the same id, refuses `CALL_ALREADY_SCHEDULED` when a call for
  that year exists, and ignores caller `callPct/call/dueDay/dueYearIndex`.
- Settlement: `settleDueCoopCapitalCalls` (`engine/coop-system.ts:341-466`) posts
  cash -> `coop_equity` and increments `coop.equityCents` and
  `capitalCallCents`; it re-reads the live co-op record each loop iteration
  (`:413-416`), so the former multi-call stale-snapshot corruption is fixed.
  `settleOverdueCoopCalls` (`:283`) defaults calls past the deferral cap.
- Consequence: a missed call defers 7 days up to `COOP_CALL_DEFERRAL_CAP` = 3,
  then `applyCoopCallDefault` (`:195-275`) writes down 5% of equity (bounded by
  the ledger asset), docks 10 standing and 10 `coop_contract` reputation, and
  records a recoverable debt marker.
- Capacity: the co-op's grain capacity is published (4,000 in the channel,
  6,000 in receiving). The two disagree (COOP-M3).
- Observability: `get_upcoming_obligations` includes scheduled co-op calls, the
  observation block publishes the pending call and next tool
  (`engine/observe.ts:3823-3895`), and `coopDefaultExposure`
  (`engine/coop-system.ts:311`) is exposed by `get_upcoming_obligations`
  (`registry/finance.ts:1051,1066`).

## Stage 6 - Payroll analogue: equity, patronage and settlement

**Verdict: fully functional for the mechanics, with one cross-year recovery gap.**

- `coopEquityValueCents` (`engine/coop.ts:134`) applies the 15% haircut;
  `coopEquityFromState` (`:148`) is the single state reader. The haircut value is
  a NAV pricer (`engine/scoring.ts:327-328`) and is included in the NAV fold
  (`:847,935,994,1017,1422`) and the liquidation payout (`:1765`).
- Patronage: delivery-time split via `patronageSplitCents` +
  `patronageCents` at the single published `COOP_PATRONAGE_CENTS_PER_BU`
  (`registry/community.ts:742-770`); year-end pass pays any unpatronized
  delivered bushels once (`finance/transfers-night.ts:62-190`, once-keyed
  `settlement:coop-patronage-*`). Invariants forbid `patronized > delivered` and
  a second `COOP_PATRONAGE` notice per year (`engine/state/invariants.ts:253-292`).
- Equity cannot be minted twice: every writer posts the matching ledger leg
  (`join_coop` `registry/finance.ts:2070-2085`, call settlement, patronage), and
  `assertCoopState` requires `coop.equityCents === coop_equity` ledger balance
  every tick (`invariants.ts:259-263`).
- Cash and receivables settle once through `postOnceKeyedLedgerEntry` at year end
  and ordinary postings at delivery; a delivery consumes inventory so a replay
  cannot re-post (though the advertised receipt id is not persisted, COOP-M2).
- Cross-year gap: `pay_coop_call` (`registry/finance.ts:2481`) reads
  `coopCallDebtKey(state.clock.yearIndex)` only (`:2496`), while the observation
  `defaulted` flag scans every year's `coop_call_default:` marker
  (`engine/observe.ts:3832-3836`). A default carried into the next crop year is
  therefore unreachable by the only recovery tool. COOP-M5.

## Stage 13 - Event-driven equity and patronage durability

**Verdict: partially functional.**

- Calls and patronage mutate persisted `extendedSystems.coop` and the ledger in
  the same transition; the Night pass order is schedule call -> settle due ->
  settle overdue -> schedule failure -> write down
  (`finance/lending-night.ts:118-122`).
- Patronage is settled on day 365 in the transfers pass, before the lending pass;
  on day 365 the tax audit deliberately runs after patronage so patronage cash is
  measured income (`finance-system.ts:167-183`). A same-year call default then
  escalates to a co-op failure at day 365 and can zero the equity the patronage
  just added; that order is deterministic and documented, not a bug, but it means
  a defaulted member can lose the year-end patronage equity in the same night.
- Year boundary: `equityCents`, `capitalCallCents`, delivery history and
  `lastPatronageYearIndex` persist in extended state across years; nothing resets
  them. The debt marker persists too - which is exactly why M5's dead end
  matters.
- Distance/identity: `neighbour-coop` is 4.2 km north and stays a distinct
  neighbour from `npc-prairie`; `get_community` reads the persisted standing, and
  `get_coop_status`/`get_coop_equity` read the persisted equity.
- `leave_coop` forfeits all allocated equity (`coopDeparture`,
  `engine/coop.ts:181`), posts the loss, docks 5 neighbour standing and stamps
  `leftYearIndex/leftDay`; `join_coop` enforces the 30-day cooldown from that
  persisted state (`registry/finance.ts:2017-2035`).

## Evidence matrix

| Stage | Public surface | Handler | Engine mutation | Night caller | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|---|---|
| 4 calls | `schedule_coop_capital_call`, `coop_capital_call`, `pay_coop_call` | `registry/finance.ts:2263,2099,2481` | `coop-system.ts:114,341,195` | `lending-night.ts:118-122` | `scheduled`, `extendedSystems.coop`, `programsState.funds` | obligations + observe block + alerts | `postLedgerEntry` cash/coop_equity | source-verified |
| 6 patronage | `deliver_to_coop`, year-end Night | `registry/community.ts:742`; `transfers-night.ts:62` | `coop.equityCents/cashPatronageCents/patronizedBushels` | finance transfers pass | `coop_*` ledger + extended state | `get_coop_status` | once-keyed cash/equity postings | source-verified |
| 13 durability | `get_coop_status`, `get_coop_equity` | `registry/observe.ts:1535`; `registry/finance.ts:1962` | none (read) | invariants per tick | year-stable fields | NAV + observation | `assertCoopState` | source-verified |
