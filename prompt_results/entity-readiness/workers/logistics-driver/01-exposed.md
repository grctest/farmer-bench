# Gate 1 — Exposed (refreshed)

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `logistics` hire role | `labor.ts:342-355` `validRoles`; `labour-management.ts:123-128` `WorkerRole` | source-verified |
| Band 1700–3000, distinct | `catalog/data/labour/labour.json:19-23`; `ROLE_WAGE_BAND` maps logistics | source-verified |
| One `hire_worker` registration | `labor.ts:314`; `TOOL_REGISTRY` uniqueness at `tools/registry.ts:907-915` | source-verified |
| Workforce/performance/payroll tools registered once | `workforce.ts:33-37`, `labor-performance.ts:23/51/69/111`, `labor-payroll.ts:19`, `labor-training.ts:26` | source-verified |
| Schema aliases | `hire_worker` keys (`hourlyWageCents`/`hourly_wage_cents`, `shiftHours`/`shift_hours`, `certifications`/`certs`, `role`, `skill`) in `input-schema-fallbacks.json` | source-verified |
| Driver is a worker, not contractor | contractor haul `effectKind:'recorded_only'` (`workforce.ts:1319-1342`) | source-verified |
| Wage band after hire | `raise_pay` can exceed band (`labor.ts:1961-2037`) → LOG-09 | source-verified |

## Trace

- Tool: `hire_worker` / `manage_workforce action=hire`; Mutation: `labour.workers`; Night: `createLaborSystem`; Observation: `get_hire_market`; Ledger: hire fee + wages.
- Symbols: `WorkerState`, `hireWorker`, `ROLE_WAGE_BAND`, `laborToolEntries`, `workforceToolEntries`.
- Class: source-verified.

## Assessment

**Pass.** Wage band distinct, one provider-visible registration, no placeholder; contractor separation preserved. See [stage-01](stage-01-identity-and-hire.md) and LOG-09.
