# Stage 2 — Amount

**Stage verdict: fully functional.**

`COOP_CAPITAL_CALL_PCT` sizes the call from persisted equity in integer cents, and each call carries an id.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `coop_capital_call` (`finance.ts:1938`), `schedule_coop_capital_call` (`:2034`), engine producer. |
| Reachable | Membership required. |
| Executed | `coopCapitalCallTerms` (`coop-system.ts:91-106`); `capitalCallCents` (`engine/coop.ts`); manual schedule `finance.ts:2080-2088`. |
| Effective | `amountCents = capitalCallCents(max(0, round(equityCents)), COOP_CAPITAL_CALL_PCT)` with `COOP_CAPITAL_CALL_PCT = 0.1` (`coop.ts:32`, `coop-system.ts:95-102`). Caller `callPct`/`call`/dates are ignored (`finance.ts:1946-1951`, `2042-2047`). |
| Observable | Schedule response returns `callCents`, `callPct`, `dueDay`, `dueYearIndex`, `ignoredArgs` (`finance.ts:2122-2131`). |
| Settled | No posting at schedule time. |
| Repeatable | Same equity → same amount; ids are year-derived. |

## Trace

- Authority: `coopCapitalCallTerms` (`coop-system.ts:91-106`).
- Manual handler: validates caller date shape but ignores it (`finance.ts:2048-2071`), sizes from state (`:2080-2088`).
- Persisted state: `scheduled` item `{id, kind, dueDay, dueYearIndex, amountCents}` (`finance.ts:2111-2119`).
- Ledger/NAV: none until settlement.

## Assessment

No caller-controlled amount reaches the call. No defect found at this stage.
