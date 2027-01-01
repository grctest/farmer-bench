# Stage 2 — Foreman setup

Scope: hire with `hire_worker role=foreman` or `promote_worker`, then `assign_report` to
build a bounded org tree. Trace employment, role, manager seams, span-of-control limits,
cycle rejection and enabling-tool hints; verify no ordinary hand can become a supervisor
through a caller label alone.

## Verdict for this stage (post-remediation)

**Implemented and verified.** LCF-08 is fixed: `set_autonomy_policy` is hidden until an
employed foreman exists. The `promote_worker` fallback-arg observation remains cosmetic
(`workerId` arrives through `COMMON_TOOL_ARG_KEYS`).

### Pre-remediation snapshot (2026-12-29)

**Functional at source level** except that the autonomy-policy tool is visible pre-hire
(LCF-08) and `promote_worker` lacks a dedicated fallback-arg entry (harmless: `workerId`
arrives through `COMMON_TOOL_ARG_KEYS`). Runtime not re-probed.

## Evidence matrix

| Step | Public tool / schema keys | Registration & availability | Handler → engine | Persisted state | Guard | Evidence |
|---|---|---|---|---|---|---|
| Hire a foreman | `hire_worker` — `role`, `skill`, `hourlyWageCents`, `index`/`candidateIndex`, `shiftHours` | `registry/labor.ts:335` (order 47), `available: externalLaborAllowed` | `hire_worker` handler; role check `validRoles = operator,field,livestock,logistics,foreman` | `state.labour.workers[]` (`role: 'foreman'`), `state.finance.cashCents`, ledger `wages`? no — hiring fee to expense | headcount cap `OWNER_SPAN_OF_CONTROL` (10); reserved id `W-owner` refused; `role` closed set; wage band; seeded market ceiling | source-verified |
| Promote a hand | `promote_worker` — `workerId`/`worker_id` | `registry/labor.ts:760` (order 47.1), no `available` predicate (handler refuses && role) | maps `role: 'foreman'` on an employed non-owner hand | `state.labour.workers[].role` | rejects unknown worker, non-employed, owner, already-foreman | source-verified |
| Build a report edge | `assign_report` — `workerId`, `managerId`/`manager_id` | `registry/delegation.ts:29` (order 112), `available: employed worker exists` | `assignReport` (`engine/delegation.ts:233`) | `state.workerSeams[].managerId` | `MANAGER_NOT_FOREMAN` when manager is `canSupervise === false`; `SPAN_EXCEEDED`; `HIERARCHY_INVALID` from `assertOrgHierarchy`; `UNKNOWN_WORKER`; `INVALID_REPORT` for owner | source-verified |
| Cycle guard | (engine) | — | `assertOrgHierarchy` (`delegation.ts:149`) walks `managerFor` chains with a `seen` set and throws `delegation hierarchy contains a cycle` | — | `assignReport` catches and returns `HIERARCHY_INVALID` | source-verified |
| Span limits | (engine) | — | `spanFor` (`delegation.ts`) → `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5` | — | checked in `assignReport` and re-checked in `assertOrgHierarchy` | source-verified |

## What "no caller label alone" means here

- `canSupervise` (`delegation.ts:61`) only returns true for `ORG_OWNER_ID` or a worker in
  `state.labour.workers` with `employed === true && role === 'foreman'`.
- No tool accepts a `role` argument on `assign_report`; the only writer of `role` is
  `hire_worker`/`promote_worker`.
- `assertOrgHierarchy` rejects a seam naming a non-employed non-supervisor as manager
  (it checks `canSupervise` before `managerFor` heals).

## Night/observer wiring

- `assertDelegationState` (`engine/state/invariants-extra.ts:732`) calls
  `assertOrgHierarchy`, and is registered in the invariant hub
  (`engine/state/invariants.ts:159`). Any tick that produces a cycle/over-span/self-manage
  fails fast.
- `get_org_chart` reads the same chart the guards validate.

## Gaps

- LCF-08 (Low): `set_autonomy_policy` visible pre-hire.
- `promote_worker` has no entry in `tools/input-schema-fallbacks.json`; its provider schema
  is `['action'] + COMMON_TOOL_ARG_KEYS`, which already contains `workerId`/`worker_id`, so
  the call is valid but the tool exposes the ugly generic key set. Cosmetic only.
- No symbol is missing; no duplicate registration exists.

## Runtime status

Not re-probed.

