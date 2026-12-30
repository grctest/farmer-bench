# Stage 2 — Amount

## Claim under audit

`COOP_CAPITAL_CALL_PCT` sizes the call from equity with integer cents and a unique id.

## Verdict

**Functional** (evidence class: `source-verified`); the per-year id uniqueness claim is weakened by COOP-04.

## Gate check

| Gate | Result | Evidence |
|---|---|---|
| Published rate | Pass | `COOP_CAPITAL_CALL_PCT = 0.1` (`src/farmbench/engine/coop.ts:28`). |
| Sized from string equity | Pass | `coopCapitalCallTerms` reads `extendedSystems.coop.equityCents` (`src/farmbench/engine/coop-system.ts:106-121`); `capitalCallCents` (`coop.ts:115`) rejects non-finite/negative. |
| Integer cents | Pass | `Math.round(equityCents * callPct)` (`coop.ts:124`); persisted amount is `item.amountCents`. |
| Unique id | Pass (with caveat) | `COOPCALL-ENGINE-<yearIndex>` (`coop-system.ts:141`); the engine does not append a second item while one with that id is scheduled. Reissue after an early payment is finding COOP-04. |
| Caller cannot set the amount | Pass | `coop_capital_call` ignores `callPct`/`call` (`finance.ts:2365-2373`); `schedule_coop_capital_call` derives `callCents` from terms (`finance.ts:2546-2549`). |
| Effective on settlement | Pass | The scheduled `amountCents` is the only amount used by `settleDueCoopCapitalCalls` (`coop-system.ts:548-556`) and `applyCoopCallDefault` (`coop-system.ts:222-223`). |

## End-to-end trace

| Field | Detail |
|---|---|
| Public tool | `schedule_coop_capital_call` (`finance.ts:2518`) or no tool for engine issue |
| Handler | `coopCapitalCallTerms` → `capitalCallCents` (`coop.ts:115`) invoked inside `scheduleEngineCoopCapitalCall` (`coop-system.ts:133`) and `schedule_coop_capital_call` (`finance.ts:2545`) |
| Mutation | `amountCents: terms.amountCents` on the scheduled item; `COOP_CAPITAL_CALL_PCT` is a module constant, never an argument |
| Night caller | `settlementSweepsNight` → `scheduleEngineCoopCapitalCall` (`lending-night.ts:162`) |
| Observation | Call amount is disclosed on the payable wall via `get_upcoming_obligations` (`finance.ts:1192` → `obligations-night.ts:143-153`) |
| Ledger effect | None on issue; the amount is posted to the ledger only when paid or defaulted |
| Exact source symbols | `COOP_CAPITAL_CALL_PCT` (`coop.ts:28`), `capitalCallCents` (`coop.ts:115`), `coopCapitalCallTerms` (`coop-system.ts:102`) |
| Evidence class | `source-verified` |

## Arithmetic check (source-derived)

- Member with equity `E` cents: call = `round(E × 0.1)`.
- Worked example: one `join_coop` share costs 100,000 cents (`COOP_MEMBERSHIP_SHARE_CENTS`, `coop.ts:16`) → equity 100,000 → call 10,000 cents ($100). A 100-share membership costs 10,000,000 cents → equity 10,000,000 → call 1,000,000 cents ($10,000).
- The 14-day notice (`COOP_CAPITAL_CALL_NOTICE_DAYS`, `coop.ts:34`) is applied in `coopCapitalCallTerms` as `clock.day + 14`, rolling into `yearIndex + 1` past day 365 (`coop-system.ts:109-117`).

## Caveat

- `schedule_coop_capital_call` invoked on day 1 creates `COOPCALL-ENGINE-0` due day 15; if the member pays it before day 30, the scheduled item is removed and the day-30 engine producer recreates the same id. That is a repeatability/id-uniqueness break recorded as COOP-04; this stage was not runtime-probed.

