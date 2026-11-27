# Stage 7 — Daily chores, best and worst

**Stage verdict: Partially functional.** `CARE_TASK_SPECS` publishes feed/water/bedding/clean/inspect/vet/dispose hours, wages and health deltas, `careStatus` publishes due work, and the chores mutate persisted herd/housing state with a cash posting. But livestock chores charge cash directly and do not bind qualified worker capacity, and some water/treatment costs are caller-controlled. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `CARE_TASK_SPECS` exposes feeding, watering, cleaning, inspection, vet, disposal | source-verified | `engine/care.ts:48-115` | pass |
| Each chore binds qualified worker capacity and charges wages once | source-verified | `tools/registry/animal-care.ts:259-273` uses `spec.costCents` and `payCost`, no worker/capacity check; `lat.md/scheduler.md:3,11` notes chores bypass capacity accounting | **fail (SW-11)** |
| Chore mutates persisted herd/housing state | source-verified | `care.ts#recordCareTask:292`, `#creditCareReserves:379`; `animal-care.ts:273-289` | pass |
| Skipped/blocked chore remains recoverable, not paid and forgotten | source-verified | `careStatus:232`, `herdIsNeglected:284`, `careDutyCoverage:514`; care ledger stamps due work; no auto-charge | pass |
| No chore mints feed or animals | source-verified | `creditCareReserves` requires a real kg inventory lot (`care.ts:379-444`); `recordCareTask` writes stamps only | pass |
| Caller-controlled economics in water treat / thaw | source-verified | `registry-livestock.ts:1114` (`costCents` default 1200), `:1149-1150` (`hours`, 1800¢/h) | **fail (SW-10)** |
| Health/welfare drift when chores skipped | source-verified | `care.ts:284`; `livestock-tick.ts:299-319` care penalty; `observe-alerts.ts` care notices | pass |

## Public tool / action and exact schema

- `husbandry_task` — `herdId`, `task|action|type`, `inventoryLotId|lotId`, `pathogen`, `disposalMethod` (`tools/registry/animal-care.ts:247-289`; `isCareTask` at `care.ts:123`).
- `manage_livestock action:feed|water|inspect|minerals|colostrum` (`livestock.ts:17`).
- `manage_water` (`livestock.ts:36-54`): `action`, `herdId|herd_id`, `mode`; `action:treat` admits `costCents`, `action:thaw` admits `hours`.
- `assign_task` for lifecycle chores (`tools/registry/labor.ts`; `task-assignments.ts`) is a separate path with worker binding, but it does not drive the husbandry_task care ledger.

## Registration / availability predicate

`husbandry_task` gated on herd existence (`animal-care.ts:223-224`); `manage_livestock`/`manage_water` gated on `state.livestock.length > 0` (`livestock.ts:18,45`); all M/A/E.

## Handler

`animal-care.ts` resolves herd + animal scope, reads `CARE_TASK_SPECS[task]`, checks cash, `payCost` posts one ledger entry, `recordCareTask` appends a bounded dated record, `creditCareReserves` consumes a real inventory lot, optional vaccinate/deworm/health-programme branches.

## Engine mutation

`herd.care` ledger (lastFed/lastWater/lastBedding/lastVet/lastInspection), `herd.feedReserveKg`/`feedReserveValueCents`/`waterReserveL`, `herd.healthPct`, `state.ledger`, `finance.cashCents`, `herd.disposal` markers.

## Scheduler / Night caller

`runTick:80` → `createLivestockSystem:332`; `careStatus` read at Night for care penalty (`livestock-tick.ts:299-319`); `runNightDomainPasses` (`labor-system.ts`) advances species chores, herd work and disposal clocks. Scheduler capacity is consumed only by work orders, not by these chores (`scheduler.md:11`).

## Persisted state + invariants

`invariants-livestock.ts:24-110, 262-279` bounds care/husbandry seams; `invariants-extra.ts#assertOperationsLogState` records logbook entries; `invariants.ts:854+` sweeps non-negative cash/reserves.

## Observation / alert

`careStatus` / `herdIsNeglected` feed `get_herd_status` and `buildObservation` readiness/pending care reasons (`observe.ts:1669`, `observe-views.ts:1942-1982`); `crewHint` names `hire_worker` on a fresh farm (`machinery-labor.md:23`).

## Ledger / NAV settlement

`payCost` posts the spec wage (`animal-care.ts:267-272`); feed value transfers from inventory into `feedReserveValueCents` (`care.ts:438-444`); `scoring.ts:458` counts reserves. No worker-hours debit to capacity.

## Exact source symbols

`care.ts#CARE_TASK_SPECS:48`, `#careStatus:232`, `#recordCareTask:292`, `#creditCareReserves:379`, `#careDutyCoverage:514`; `tools/registry/animal-care.ts:247-289`; `tools/livestock/registry-livestock.ts:1114,1149`; `scheduler.md#Work orders` (`lat.md/scheduler.md:3,11`); `observe.ts#buildObservation:1669`.

## Gaps

- **SW-11 (Medium)** — no qualified-worker binding or capacity charge on husbandry chores; an owner-only farm performs unlimited chores at flat cash wages.
- **SW-10 (Medium)** — `manage_water action:treat` cost and `thaw` hours are caller-controlled economics.
