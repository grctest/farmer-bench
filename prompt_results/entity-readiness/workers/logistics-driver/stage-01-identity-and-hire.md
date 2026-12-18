# Stage 1 — Identity, role string and how the agent hires it

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration. The role string must be exactly `logistics`, `hireWorker`/`hireMarketCandidate` must create a `WorkerState` at 1700–3000¢/hr, `workerAvailable` must see the driver, the band must be distinct from other roles, wage validation must block an out-of-band rate, and the driver must be a worker, not a CONTRACTOR booking.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `logistics` is an accepted hire role | `validRoles` in `src/farmbench/tools/registry/labor.ts:342-355` includes `logistics`; `WorkerRole` union in `src/farmbench/engine/labour-management.ts:123-128` | source-verified |
| 1700–3000¢/hr, distinct from other bands | `catalog/data/labour/labour.json:3-24` — logistics `1700/3000`; machinery `1800/3200`, field `1500/2600`, livestock `1600/2800` | source-verified |
| Role→band mapping | `ROLE_WAGE_BAND` in `src/farmbench/engine/labour-management.ts:133-139` maps `logistics:'logistics'` | source-verified |
| Out-of-band wage refused | `labor.ts:480-486` `WAGE_OUT_OF_BAND` when `wage < min || wage > max` | source-verified |
| New driver is a `WorkerState` | `labor.ts:622-645` builds `WorkerState` then `hireWorker(existing, worker)` into `labour.workers` | source-verified |
| `workerAvailable` sees the new hand | `src/farmbench/engine/labor.ts:499-510` reads `employed`, injury, illness, time-off, fatigue < 90, hours ≤ 1.5×shift | source-verified |
| Hired worker is not a contractor booking | contractor haul is `effectKind:'recorded_only'` (`src/farmbench/engine/workforce.ts:1319-1342`, `coop-system.ts:977-996`); it settles cost/standing only and never moves grain | source-verified |
| One registration, provider-visible | `hire_worker` at `labor.ts:314`; `TOOL_BY_NAME` uniqueness asserted at construction (`tools/registry.ts:907-915`); no `placeholder` on the labor entries | source-verified |
| Schema admits role/wage/skill aliases | `hire_worker` arg table includes `role`, `hourlyWageCents`/`hourly_wage_cents`, `skill`, `shiftHours`/`shift_hours`, `certifications`/`certs` (`tools/input-schema-fallbacks.json`) | source-verified |
| CDL cannot be declared at hire | `labor.ts:499-515` rejects non-empty `certifications`/`certs` at hire, enabling tool `manage_workforce` | source-verified |
| Wage band enforced after hire | only `hire_worker` validates; `raise_pay` (`labor.ts:1961-2037`) applies `raisePct` up to 100% with no re-check → LOG-09 | source-verified |

## Complete trace

- **Public tool/action + schema:** `hire_worker` (domain `labor`, phase default), also reachable as `manage_workforce` action `hire` (`tools/registry/workforce.ts:53-91` reuses the priced handler). Accepted args include `role`, `skill`, `hourlyWageCents`, `shiftHours`, `index`/`candidateIndex`, `noShowProb`, `workersComp`.
- **Registration/availability:** `laborToolEntries` → `TOOL_REGISTRY`; no `available` predicate blocks it; `providerVisibleTools` includes it.
- **Handler:** `labor.ts:321-...` — role validation, seeded `hireMarketCandidate`, band lookup, `WAGE_OUT_OF_BAND` guard, `WorkerState` construction, ledger hire cost, seam upsert.
- **Engine mutation:** `state.labour.workers` gains one `WorkerState`; `state.workerSeams` gains reliability/no-show/comp stamps; `state.ledger` + `finance.cashCents` debited for the hire.
- **Scheduler/Night caller:** `capacityResourcesForState` (`scheduler/capacity.ts:343-407`) counts employed hands; `createLaborSystem` (`labor-system.ts:568`) runs the daily/Night pass.
- **Persisted state & invariants:** `WorkerState` is part of `FarmState.labour`; `invariants.ts` checks worker seam bounds (`invariants-foundation.ts:470-489`).
- **Observation/alert:** `buildObservation` publishes crew readiness (`observe.ts:4625-4638`) and `get_hire_market` exposes the candidate pool.
- **Ledger/NAV settlement:** hire fee posts `labor`/`cash`; wages accrue in `updateWorkerDay` and settle via `pay_payroll`/Night.
- **Exact symbols:** `WorkerState`, `hireWorker`, `hireMarketCandidate`, `ROLE_WAGE_BAND`, `workerAvailable`, `laborToolEntries`, `workforceToolEntries`.
- **Evidence class:** source-verified.

## Assessment

**Pass** for identity, band, creation and contractor separation. One Low finding: **LOG-09** — the band is enforced only at hire and can be bypassed later by `raise_pay` (up to +100%).
