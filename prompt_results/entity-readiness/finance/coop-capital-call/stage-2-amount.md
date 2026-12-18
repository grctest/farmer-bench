# Stage 2 — Amount

**Gate verdict: Fully functional** (Exposed, Reachable, Effective, Repeatable pass).
Persona: seed `1`, `realism_v1`/standard/baseline, one `join_coop` share (100,000 cents) before day 30, 365-day horizon. All claims **source-verified**.

## Trace

| Field | Value |
|---|---|
| Public tool | `coop_capital_call` and `schedule_coop_capital_call` (`registry/finance.ts`, orders 36.2 / 36.25) — both expose `callPct`/`call`/`dueDay`/`dueYearIndex` only as ignored extras |
| Handler | `coop.ts#capitalCallCents` via `coop-system.ts#coopCapitalCallTerms` |
| Mutation | `amountCents` stamped on the engine-issued `ScheduledItemState`; no separate amount field is writable |
| Night caller | `settlementSweepsNight` line 115 → `scheduleEngineCoopCapitalCall` → `coopCapitalCallTerms` |
| Observation | amount visible as `get_upcoming_obligations.items[].amountCents` (scheduled `coop_capital_call`); `coop.capitalCallCents` in `buildObservation` is cumulative *paid* calls, not the outstanding amount |
| Ledger effect | none at sizing; the amount becomes a cash/equity posting only on payment or default |
| Exact source symbol | `coop.ts#COOP_CAPITAL_CALL_PCT` (0.1), `#capitalCallCents`, `coop-system.ts#coopCapitalCallTerms` |
| Evidence class | source-verified |

## Complete trace

1. `COOP_CAPITAL_CALL_PCT = 0.1` (`coop.ts` line 28), `COOP_CAPITAL_CALL_ISSUE_DAY = 30`, `COOP_CAPITAL_CALL_NOTICE_DAYS = 14` (lines 31, 34).
2. `coopCapitalCallTerms` takes `equityCents = max(0, round(state.extendedSystems?.coop?.equityCents ?? 0))` and returns `amountCents = capitalCallCents(equityCents, COOP_CAPITAL_CALL_PCT)` (`coop-system.ts` lines 100–110).
3. `capitalCallCents` validates finite non-negative equity and a call share in `[0,1]`, then returns `Math.round(equityCents * callPct)` (`coop.ts` lines 115–123) — integer cents, no caller value.
4. Due date is state-derived: `rawDay = clock.day + 14`, folding into the next year when `rawDay > 365` (`coop-system.ts` lines 104–109).
5. Caller-supplied equivalent arguments are ignored and echoed: `coop_capital_call` builds `ignoredArgs` from `callPct`, `call`, `dueDay`, `dueYearIndex` (registry/finance.ts lines 2235–2240) and includes them in the success result (line 2375); `schedule_coop_capital_call` does the same (lines 2392–2397, 2485). Their schemas are closed objects built by `schemaWithExtraArgs` (`registry/schema-extras.ts#`), with `defer` as the only action-specific boolean.
6. With one membership share the call is `round(100000 × 0.1) = 10000` cents, a whole-cent amount; no shadow amount path exists.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 10% of persisted membership equity | source-verified | `coop.ts#COOP_CAPITAL_CALL_PCT`, `#capitalCallCents`; `coop-system.ts#coopCapitalCallTerms` |
| Integer cents | source-verified | `Math.round` in `capitalCallCents` |
| Caller amount/date inputs ignored | source-verified | `registry/finance.ts#coop_capital_call` ignoredArgs block; `#schedule_coop_capital_call` ignoredArgs block |
| Unique per-year id carries the amount | source-verified | `coop-system.ts#scheduleEngineCoopCapitalCall` line 131; `#schedule_coop_capital_call` line 2462 |

## Notes

No monetary arithmetic is left to the agent: the only writable quantity is the boolean `defer`.
