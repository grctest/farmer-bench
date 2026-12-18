# Stage 1 — Identity and authority

**Gate verdict: Fully functional** (Exposed, Reachable, Executed, Effective, Repeatable pass; no ledger motion at issue time).
Persona: seed `1`, `realism_v1`/standard/baseline, standard opening + `join_coop` before day 30, 365-day horizon. All claims **source-verified**.

## Trace

| Field | Value |
|---|---|
| Public tool | no issuing tool — the world issues the call; agent-visible scheduling path `schedule_coop_capital_call` (`src/farmbench/tools/registry/finance.ts`, order 36.25); reads via `get_upcoming_obligations`, `get_coop_equity` |
| Handler / producer | `src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall` |
| Mutation | appends one `ScheduledItemState` with `kind: 'coop_capital_call'`, `id: COOPCALL-ENGINE-<year>`, `dueDay`, `dueYearIndex`, `amountCents`; stamps `coop_call_scheduled:<year>` into `programsState.applications` via `withApplications` |
| Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` (night-only) → `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` line 115 |
| Observation | `get_upcoming_obligations` lists the scheduled item; `get_coop_equity` reports persisted equity; `buildObservation` coop block reports equity/shares/standing |
| Ledger effect | none at issue; amount is a scheduled payable only |
| Exact source symbol | `coop-system.ts#scheduleEngineCoopCapitalCall`, `#COOP_CALL_SCHEDULED_PREFIX`, `#coopCapitalCallTerms`; `coop.ts#COOP_CAPITAL_CALL_ISSUE_DAY` |
| Evidence class | source-verified |

## Complete trace

1. `createFinanceSystem` returns immediately unless `clock.phase === 'night'` (finance-system.ts line 140), then calls `settlementSweepsNight` (line 183). The sweep calls `scheduleEngineCoopCapitalCall(next, clock)` first among the co-op steps (lending-night.ts line 115).
2. `scheduleEngineCoopCapitalCall` refuses when there is no `extendedSystems.coop`, when `coop.equityCents <= 0`, or when `clock.day !== 30` (`COOP_CAPITAL_CALL_ISSUE_DAY`). Thus the call is issued from persisted membership state, not from a caller label.
3. Guard `applications.includes('coop_call_scheduled:<yearIndex>')` makes repeated Night passes idempotent; a duplicate `state.scheduled` id is also checked, so the call is created once per crop year.
4. Identity is `COOPCALL-ENGINE-${clock.yearIndex}`; the agent path `schedule_coop_capital_call` uses `COOPCALL-ENGINE-${dueYearIndex}` and refuses `CALL_ALREADY_SCHEDULED` when a call already exists for that due year (registry/finance.ts lines 2441–2458). Both paths share one id/kind, so there is no shadow call.
5. Accessibility requires a co-op seam: in the standard opening there is none until `join_coop` buys a 100,000-cent share (`registry/finance.ts#join_coop`, lines 2174–2213), which posts `coop_equity` debit / `cash` credit and sets `equityCents`. The membership equity is persisted and invariant-checked (`state/invariants.ts` coop block: `coop_equity` ledger balance must equal `coop.equityCents`).
6. Repeatability: the year-keyed id and guard key prevent reuse across seasons; a deferred call that rolls into year 1 uses that year's distinct id.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Call issued only on day 30 from persisted co-op equity | source-verified | `coop-system.ts#scheduleEngineCoopCapitalCall` lines 123–130 |
| One call per year, unique id | source-verified | same, lines 127–144; `registry/finance.ts#schedule_coop_capital_call` lines 2460–2462 |
| Night-only execution in fixed order | source-verified | `finance-system.ts` lines 140, 183; `lending-night.ts` line 115 |
| No ledger posting at issue | source-verified | mutation in `scheduleEngineCoopCapitalCall` touches only `scheduled` + `applications` |
| Call reachable from a fresh co-op member | source-verified | `registry/finance.ts#join_coop`; `coop.ts#COOP_MEMBERSHIP_SHARE_CENTS` |

## Notes

The design doc `lat.md/community-welfare.md#Cooperatives` says settlement is "a Night lending-pass step, not an agent tool"; current source registers public `coop_capital_call`/`schedule_coop_capital_call` tools. This is a documentation drift (F-04, Low), not a source defect; no doc file was modified by this audit.
