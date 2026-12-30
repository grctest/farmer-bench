# Stage 1 — Identity and authority

## Claim under audit

The call is issued by the co-op system on day 30 from persisted membership, never from a caller label.

## Verdict

**Functional** (evidence class: `source-verified`).

The co-op domain, not the agent, decides that a call exists, its amount and its due date. The only caller-influenced inputs are membership (via `join_coop`) and an optional explicit scheduling tool that still derives every term from state.

## Gate check

| Gate | Result | Evidence |
|---|---|---|
| Exposed — one call definition, complete schema, no shadow call | Pass | `coop_capital_call` (`src/farmbench/tools/registry/finance.ts:2354`), `schedule_coop_capital_call` (`finance.ts:2518`); both use `schemaWithExtraArgs` (`src/farmbench/tools/registry/schema-extras.ts:17`). No other `coop_capital_call` handler in `src/`. |
| Reachable — membership equity and day-30 schedule make the call available from state | Pass | `join_coop` (`finance.ts:2241`) sets `extendedSystems.coop.equityCents`; `scheduleEngineCoopCapitalCall` (`src/farmbench/engine/coop-system.ts:125`) gates on `coop.equityCents > 0` and `clock.day >= 30`. |
| Authority derived from state, not a caller label | Pass | `coopCapitalCallTerms(state, clock)` (`coop-system.ts:102`) reads equity from `extendedSystems.coop` and the clock; caller `callPct`/`call`, `dueDay`/`dueYearIndex` are collected in `ignoredArgs` and not used (`finance.ts:2364-2374`). |
| Night issue | Pass | `settlementSweepsNight` calls `scheduleEngineCoopCapitalCall` (`src/farmbench/engine/finance/lending-night.ts:162`), reached from the finance tick system only in `night` phase (`src/farmbench/engine/finance-system.ts:140`). |
| Idempotent issue | Pass | Year key `coop_call_scheduled:<year>` in `programsState.applications` plus `scheduled.some(item => item.id === id)` guard (`coop-system.ts:132-140`). |
| Second issue path closes cleanly | Partial | `schedule_coop_capital_call` rejects a concurrent duplicate (`CALL_ALREADY_SCHEDULED`, `finance.ts:2573`) but does not write the `coop_call_scheduled:<year>` key, so a paid call can be reissued — see COOP-04 in [findings-and-fixes.md](findings-and-fixes.md). |

## End-to-end trace

| Field | Detail |
|---|---|
| Public tool | `join_coop` (membership); optional `schedule_coop_capital_call`; no tool needed for engine issue |
| Handler | `join_coop` invoke (`finance.ts:2247`); `schedule_coop_capital_call` invoke (`finance.ts:2522`); engine producer `scheduleEngineCoopCapitalCall` (`coop-system.ts:125`) |
| Mutation | Appends scheduled item `{ id: 'COOPCALL-ENGINE-<year>', kind: 'coop_capital_call', dueDay, dueYearIndex, amountCents }` and year guard to `programsState.applications` |
| Night caller | `settlementSweepsNight` → `scheduleEngineCoopCapitalCall` (`lending-night.ts:162`), one call per Night phase (`finance-system.ts:140`) |
| Observation | `buildObservation` coop block (`src/farmbench/engine/observe.ts:6314`); `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1641`); `get_upcoming_obligations` payable wall includes kind `coop_capital_call` (`src/farmbench/engine/finance/obligations-night.ts:53-58,143-153`) |
| Ledger effect | None on issue (scheduled item only) |
| Exact source symbols | `COOP_CAPITAL_CALL_ISSUE_DAY` (`src/farmbench/engine/coop.ts:31`), `scheduleEngineCoopCapitalCall` (`coop-system.ts:125`), `coopCapitalCallTerms` (`coop-system.ts:102`) |
| Evidence class | `source-verified` |

## Observed behaviour (source trace)

- With a `join_coop` membership holding equity, the day-30 Night pass creates one scheduled call for that crop year with a due date 14 days later (day 44).
- If the membership record is absent or equity is zero, the producer is a no-op (`coop-system.ts:127-128`). Any `schedule_coop_capital_call` call on such a state returns `VALIDATION_ERROR` (`finance.ts:2560-2567`).
- The tool path does not enforce the day-30 issue day; an agent may schedule the same state-derived call earlier (`finance.ts:2518-2620`). This is a documented enabling path rather than a caller-agnostic issue; its duplicate-charge consequence is recorded as COOP-04.

## Caveats

- `schedule_coop_capital_call` and `leave_coop` require only `coop !== undefined`, not `coopMembershipActive(state)` (`coop-system.ts:517`). A departed member can still schedule a new call. See COOP-05.
- This stage was not runtime-probed.

