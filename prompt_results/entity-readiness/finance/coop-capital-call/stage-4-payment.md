# Stage 4 — Payment

**Stage verdict: partially functional.**

Paying a call posts one cash expense and closes that call once; a duplicate payment finds no call and posts nothing. But the tool can settle any outstanding call regardless of due day, and settling two calls on the same day loses one equity increment in persisted state.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `coop_capital_call` (`finance.ts:1938`). |
| Reachable | Membership + an outstanding call + enough cash (`finance.ts:1952-1984`). |
| Executed | Member payment `finance.ts:1985-2027`; Night payment `coop-system.ts:341-462`. |
| Effective | Ledger debit `coop_equity` / credit `cash` (`finance.ts:1985-1997`, `coop-system.ts:413-429`); equity increased (`finance.ts:2009-2016`, `coop-system.ts:440-447`); item removed (`finance.ts:2006-2008`, `coop-system.ts:437-439`). |
| Observable | Returns `callId`, `callCents`, due fields, `capitalCallCents`, `ignoredArgs` (`finance.ts:2018-2026`); `COOP_CAPITAL_CALL` notice (`coop-system.ts:448-458`). |
| Settled | One balanced posting per call. |
| Repeatable | Second call finds no item → `NO_OUTSTANDING_CALL` (`finance.ts:1967-1976`). |

## Trace

- Member handler finds the first call with `dueYearIndex <= current year` (`finance.ts:1960-1966`) — due day is not checked, so it can pay immediately after scheduling.
- Night handler captures `const coop = state.extendedSystems?.coop` before the loop (`coop-system.ts:353`), then inside the loop writes `coop: { ...coop, equityCents: coop.equityCents + callCents }` (`:440-447`). With two due calls, the second write starts from the original equity, discarding the first increment, while the ledger has both debits.
- Invariant: the hub requires ledger `coop_equity` to match persisted equity exactly (`lat.md/community-welfare.md:37`; `state/invariants.ts`).

## Assessment

Single-call payment is correct and idempotent. Multi-call settlement is a state-corruption bug (COOP-02, High), reachable via COOP-01. Early payment from a caller-scheduled call is COOP-05 (Medium).
