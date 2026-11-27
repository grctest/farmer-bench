# Stage 4 — Capital calls, schedules and capacity

**Verdict: Partially functional.** `capitalCallCents`, scheduled payables, Night settlement and overdue observation are real; calls are self-authored by the member, have no engine-driven trigger, and a miss only defers.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| `capitalCallCents` computes a real obligation with a due date | source-verified (partial) | `engine/coop.ts:87-95` (bounded 0..1 pct of equity); `tools/registry/finance.ts:1271-1355` immediate call; `:1359-1460` scheduled call with `dueDay`/`dueYearIndex`; no engine/event caller | Executed / partial (OB-CR-04) |
| A missed call reduces equity or standing; consequence published | source-verified (false) | `engine/coop-system.ts:56-154` defers up to 3 times by +7 days and emits `COOP_CAPITAL_CALL_DEFERRED`; no standing/equity debit, no default marker | Effective / fail (OB-CR-04) |
| Calls are observable | source-verified | `engine/finance/obligations-night.ts:48-52` includes `coop_capital_call` in payable wall; `buildObservation` exposes `coop.capitalCallCents` (`observe.ts:1795`); `get_coop_equity` (`finance.ts:1171`) | Observable / pass |
| Co-op capacity to accept grain is bounded by published limits | source-verified (partial) | `ELEVATOR_DAILY_BU_CAP = 5000` (`tools/registry/logistics.ts:85`) enforces a shared physical receiving cap; `coop_contract` catalog has no `daily_capacity_units`; `deliver_to_coop` has no cap at all | Effective / fail (OB-CR-07) |
| Call deadlines/delivery windows act as scheduling limits | source-verified (partial) | `schedule_coop_capital_call` validates due date (`finance.ts:1404-1423`); `applyDeliveryWindowMisses` (`market-system.ts:645`) has delivery windows but canonicalizes co-op to elevator | Executed / partial (OB-CR-03) |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `coop_capital_call` (`finance.ts:1271-1355`): phase `M/A/E`, args `callPct` (alias `call`), `shares` for `join_coop`; fallback keys `callPct`, `call`, `shares` are in `TOOL_ARG_KEYS_BY_NAME`/`all` (`input-schema-fallbacks.json`). `schedule_coop_capital_call` (`:1359-1460`): args `callPct`/`call`, `dueDay`, `dueYearIndex`; schema entry is missing from `TOOL_ARG_KEYS_BY_NAME` but keys resolve through `COMMON_TOOL_ARG_KEYS` (OB-CR-11). `get_upcoming_obligations` exposes the scheduled payable.
2. **Registration/availability predicate.** `financeToolEntries` in `tools/registry/finance.ts`; `TOOL_REGISTRY` assembled at `tools/registry.ts:380`; phase `M/A/E`; no `available`/`prerequisite` predicate. `coop_capital_call` requires membership by handler check (`finance.ts:1279-1286`), not by registry.
3. **Handler.** `coop_capital_call` calls `capitalCallCents(coop.equityCents, callPct)` (`finance.ts:1294`), checks cash, posts `coop_equity` debit / `cash` credit (`:1316-1328`), increments `equityCents` and `capitalCallCents` (`:1337-1343`). `schedule_coop_capital_call` validates pct/cash/date and appends a `COOP_CAPITAL_CALL_KIND` scheduled item with a collision-avoiding id (`:1424-1445`).
4. **Engine mutation.** Immediate call mutates ledger, cash and co-op state synchronously. Scheduled call mutates only `state.scheduled` until Night.
5. **Scheduler/Night caller.** `settlementSweepsNight` (`engine/finance/lending-night.ts:94-129`) calls `settleDueCoopCapitalCalls` (`:103`) then `writeDownCoopFailure` (`:104`), in the fixed Night order. `settleDueCoopCapitalCalls` matches `dueYearIndex`/`dueDay`, defers on insufficient cash up to 3 times, then posts the same balanced entry and removes the scheduled item (`coop-system.ts:105-151`).
6. **Persisted state + invariants.** `coop.equityCents`, `coop.capitalCallCents`, `scheduled[]`, `programsState.funds['coop_call_deferrals:<id>']`. `assertScheduledItems` and `assertLedgerBalanced` run in `assertStateInvariants` (`state/invariants.ts:89-...`); no invariant asserts call uniqueness, due-date bounds after deferral, or equity/ledger parity.
7. **Observation/alert.** `COOP_CAPITAL_CALL` notice on settlement, `COOP_CAPITAL_CALL_DEFERRED` notice on deferral (`coop-system.ts:91-101`, `:140-150`); `get_upcoming_obligations` includes the item (`obligations-night.ts:48`); `coop_capital` opportunity (`engine/profit-opportunities.ts:261-264`, validated at `:696-698`, surfaced via `providers/prompt.ts:283`).
8. **Ledger/NAV settlement.** `coop_equity` debit / `cash` credit (`coop-system.ts:105-121`, `finance.ts:1316-1328`); NAV reads `coopEquityValueCents(coop.equityCents)` at haircut 15% (`coop.ts:101-112`, `scoring.ts:150-151`). Deficit cash can route through operating line (`lending-night.ts:79-89`).
9. **Exact source symbols.** `engine/coop.ts#capitalCallCents`, `#COOP_PATRONAGE_CENTS_PER_BU`, `tools/registry/finance.ts#coop_capital_call`, `#schedule_coop_capital_call`, `engine/coop-system.ts#COOP_CAPITAL_CALL_KIND`, `#settleDueCoopCapitalCalls`, `engine/finance/lending-night.ts#settlementSweepsNight`, `engine/finance/obligations-night.ts#upcomingObligationItems`, `engine/observe.ts#buildObservation`.
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

The payable wall and Night sweep are real, but the co-op never decides to call capital: the member picks `callPct` and the due date. A miss triggers a deferral notice, not a default, standing hit or equity write-down, and `deliver_to_coop` has no bounded receiving capacity of its own.
