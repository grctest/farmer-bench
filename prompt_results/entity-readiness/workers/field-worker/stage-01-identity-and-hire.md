# Stage 01 — Identity, role string and how the agent hires it

## Scope

Verify the role string is exactly `field`, that `hireWorker`/`hireMarketCandidate` create a
`WorkerState` with the `field` wage band of 1500–2600c/hr, and that `workerAvailable` sees
the new worker. Check the `field` band is distinct from `machinery`, `livestock` and
`logistics` and that wage validation prevents a caller setting a rate outside the band.
Verify no hire path silently upgrades a field worker to `operator`.

## Evidence matrix

| Claim | Public tool/action | Registered | Source symbol | Result | Evidence |
|---|---|---|---|---|---|
| role vocabulary includes `field` | `hire_worker` | `tools/registry/labor.ts#laborToolEntries` order 47 | `validRoles` in handler; `WorkerRole` in `labour-management.ts` | pass | source-verified |
| role is stored verbatim, no upgrade | `hire_worker` | same | `worker: WorkerState = { ..., role, ... }` | pass | source-verified |
| field band 1500–2600 | catalog | `catalog/data/labour/labour.json` `wage_bands` | `bandKey = ROLE_WAGE_BAND['field'] = 'field'` | pass | source-verified |
| distinct from machinery/livestock/logistics | catalog | `labour.json` | machinery 1800–3200, livestock 1600–2800, logistics 1700–3000 | pass | source-verified |
| caller wage outside band rejected | `hire_worker` | same | `WAGE_OUT_OF_BAND` `{wage,min,max,role,band}` | pass | source-verified |
| new worker visible to `workerAvailable` | engine | — | `workerAvailable(worker, hours)` reads `employed`, `injury`, `illness`, `timeOffDays`, `fatigue<90`, `hours<=shift*1.5` | pass | source-verified |
| hire cost (surge/reliability) debited once | `hire_worker` | same | `hiringCostCents`, `postLedgerEntry` labor/cash | pass | source-verified |
| market candidate becomes the hired hand | `hire_worker` + `index` | same | `hireMarketCandidate`, `marketSkillCeiling`, `clampToBand` | pass | source-verified |

## Trace

- **Exposed:** `hire_worker` (order 47), `manage_workforce` (`hire`), `get_hire_market`
  (47.2) — one registry entry each; `invoke` live.
- **Reachable:** `available: externalLaborAllowed`; `wage` and `skill` bounded; cash checked
  (`INSUFFICIENT_FUNDS` → `borrow_operating_line`).
- **Executed:** handler → `hireWorker` (concat) → `upsertWorkerSeam` (reliability, noShow,
  comp) → `postLedgerEntry`.
- **Effective:** `WorkerState.role = 'field'`, `hourlyWageCents ∈ [1500, 2600]`,
  `hiredDay/hiredYearIndex` stamped, `morale: 75`.
- **Observable:** `buildObservation` readiness.crew publishes `role`, `hourlyWageCents`,
  `shiftHours`, `noShowProb`, `qualifiedOperations`.
- **Settled:** hire cost posted once; `HEADCOUNT_EXCEEDED` at `OWNER_SPAN_OF_CONTROL`.

## Findings

- **FW-05** (Medium): `get_hire_market` publishes `wageAskCents` above the field band in
  peak phases; an agent that supplies it back gets `WAGE_OUT_OF_BAND`.

## Verdict

**pass** (source-verified; FW-05 as a caveat).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
