# Stage 3 — Readiness visibility

## Question

Do herd and crew readiness values reach the observation, or do they stay only in state — and do they carry an actionable reason and enabling tool?

## Intended contract (docs)

`lat.md/tools.md#Observations` promises "a compact `readiness` view reports each employed hand's role, skill, fatigue and certifications alongside per-herd care-due reasons, so delegation and daily chores do not need hidden-state lookups". `lat.md/livestock.md#Herds` says `get_herd_status` publishes ledger-derived care ages, neglect flag and reasons. `lat.md/machinery-labor.md#Labor` says a fresh farm gets a `crewHint` pointing at `hire_worker`.

## What works

- `buildObservation` builds `readiness.crew` from `state.labour.workers` with `role`, `skill`, `fatigue`, `certifications`, `managerId` (from `orgChart`), `morale`, `workerPerformanceReport`, `spendLimitCents` and `qualifiedOperations` (`src/farmbench/engine/observe.ts#buildObservation:783-812`). Probe2: after a seeded `hire_worker` call, `obsCrewLen=1` with all ten keys populated; `crewHint` names `hire_worker`, `get_org_chart` and `delegate_work_order`.
- `readiness.herdCare` is derived from `careStatus`, includes `withdrawalTicks` via `withdrawalTicksRemaining`, and adds `housingHeadroom` from live housing state (`src/farmbench/engine/observe.ts#buildObservation:813-857`). The slice is present on day 1 of seed 1 (`herdCareLen=1`).
- The inclusion filter does consider zero feed/water reserves, low health, disease and treatments (lines 814-822), so the herd is not silently omitted when it is in trouble.

## What is broken or missing for an AI agent

- **The care-due reason is silently dropped for the default opening.** `careStatus` only emits reasons such as `feed`, `water`, `feed_reserve_empty` and `water_reserve_empty` when `herd.care !== undefined` (`src/farmbench/engine/care.ts#careStatus:213-245`, lines 221-245). The seed-1 opening herd `H-001` has no care ledger, so `careStatus().reasons=[]` even with `feedReserveKg=0` and `waterReserveL=0`. `buildObservation` includes the herd for those zero reserves but maps only `status.reasons` into `due` (line 836), producing `herdCare:[{herdId:'H-001',due:[],neglected:false,withdrawalTicks:0,housingHeadroom:null}]` — an "actionable" slice with no action.
- **Real, observable harm is not represented in the slice.** Probe6 tracked `H-001` across early phases: head `60 → 56 → 52 → 39`, health `100 → 95.5 → 91 → 81.16`, while `due` stayed `[]`. Probe7 ran to the year boundary: `startHead=60`, `finalHead=0`, `finalHealthPct=0`, `firstDue=null`, `firstHerdAlertInObservation=null`, first head loss `0:1:afternoon`. The agent's dedicated readiness view never says "feed" or "water".
- **Neither readiness sub-slice names an enabling tool.** Probe2: `obsCrewEnablingToolField=false`, `obsHerdCareEnablingToolField=false`. The agent must infer `manage_livestock`, `manage_herd_work`, `perform_species_chore` or `hire_worker` from prose in other alerts, not from the readiness slice itself. A generic `herd:*attrition_risk` alert does appear once health drops below 40 (`src/farmbench/engine/observe.ts#enterpriseAlerts:2042-2052`), but that is downstream of the damage and lives outside `readiness`.

## Fix

1. In `src/farmbench/engine/observe.ts#buildObservation`, when a herd is admitted by the zero-reserve/low-health filter but `careStatus(herd,clock).reasons` is empty, synthesise explicit due strings from state truth: e.g. `feed_reserve_empty`, `water_reserve_empty`, `health_below_70`, each paired with an `enablingTool` (`manage_livestock` / `manage_water` / `manage_herd_work`).
2. Extend `HerdCareObservation` with `feedReserveKg`, `waterReserveL`, `healthPct` and `enablingTool` so the reason for inclusion is visible in the same record.
3. Add `enablingTool` per crew row (`hire_worker`, `delegate_work_order`, `get_org_chart`) and add a regression test at seed 1 that `readiness.herdCare[0].due` is non-empty while feed or water reserve is zero.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:783-857`, `#enterpriseAlerts:2042-2052`; `src/farmbench/engine/care.ts#careStatus:213-245`; seed-1 probe fields `obsCrewLen`, `obsCrewSample`, `obsHerdCareSample`, `firstDue`, `finalHead`, `firstHeadLoss`; probe6/probe7 full outputs; `lat.md/tools.md#Observations:21-25`.
