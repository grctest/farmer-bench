# Stage 7 - Daily chores: best and worst

**Verdict: Partially functional.**

**Evidence basis:** source-verified. Runtime not re-probed (operator constraint).

**Persona record:** seed `farmbench-swine-audit-01`; ruleset `realism_v1`;
detail `individual`; opening `standard`; horizon 365 days.

## What the design intends

`CARE_TASK_SPECS` should expose feeding, watering, cleaning, ventilation checks,
health observation and herd movement as real bound chores. Best practice fills
the ration, keeps water fresh, cleans pens, checks ventilation and observes sows
and piglets daily. Worst practice skips chores and lets welfare drift. Each chore
must bind qualified worker capacity, mutate persisted herd or housing state,
charge wages once, stay recoverable when blocked, and never mint feed or animals.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `husbandry_task` (90): `herdId`, `task` (16 accepted), `operatorId`, optional `inventoryLotId`, `instructionText`, `animalIds` | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` | care handler | care ledger, health delta, reserve credit | Night care read | `CareTaskRecord` capped 20/ herd | task result | cost + wages | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | source-verified |
| Exposed | `manage_livestock action=feed/water/clean/pen_cleaning/vaccinate/deworm/inspect/vet/dispose/...` | `registry-livestock.ts` action table | `LIVESTOCK_ACTION_HANDLERS` | feed reserve, care stamps, health | Night | care ledger | notices | feed/vet costs | same | source-verified |
| Exposed | `manage_livestock action=microclimate` for ventilation (not a care task) | `microclimateLivestock` | same | `ventilationAirflowHours` | Night heat | herd field | echo | 4,000 cents | same | source-verified |
| Exposed | `move_herd` / `rotate_pasture` for herd movement (not a care task) | `housing.ts#housingToolEntries` | `invokeMoveHerd` | `housingId`, `paddockId`, shelter seams | none | housing invariants | capacity/fence codes | none | same | source-verified |
| Reachable | a care task needs a live herd, a known task, an available qualified operator (owner path allowed), and remaining phase crew hours | `animal-care.ts` lines 443-525 | care handler | none on rejection | none | none | `PRECONDITION_FAILED` with enabling tool | none | same | source-verified |
| Reachable | water chore requires a working `water_system`; stock-water outage blocks | `stockWaterOutage`, `waterSystemStatus` | care handler | none | none | persisted structure | `WATER_EMPTY`/`PREREQUISITE` | none | `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage` | source-verified |
| Executed | one claim per task per phase tick; same-day repeats stamp but grant no extra health | `care.ts#careTaskClaimedThisTick`, `careTaskClaimedThisDay` | `recordCareTask` | health delta once | Night | recent task records | n/a | cost posted once | same | source-verified |
| Executed | feed chore is inventory-backed: no kg ration lot -> `PREREQUISITE`, no mint | `creditCareReserves` | care handler | reserve and inventory | Night | inventory value moves | reason | feed/inventory | `src/farmbench/engine/care.ts#creditCareReserves` | source-verified |
| Executed | wage binding for `milking`, `tank_check`, `breeding` only (`wageAccount`); other chores charge `costCents` (usually 0) and consume phase hours | `bindChoreCrew`, `CARE_EXPENSE_ACCOUNTS` | care handler | chore count, overtime | none | `HERD_CHORE_PHASE_CAP` | `choreCapacityBound` | wages + overtime | `src/farmbench/engine/herd-work.ts#recordDirectHerdChore` | source-verified |
| Effective | cleaning/bedding stamps update `lastBedding*`, which cold-wet and litter welfare read | `recordCareTask` | care handler | care stamps | Night | herd care | cold-wet notice | repairs | same | source-verified |
| Effective | swine is not bedding-sensitive and has no litter bedding score; cleaning has no swine welfare effect beyond care score | `WELFARE_SPECIES_BANDS.swine`, `herdWelfare` | reads | none | none | none | none | none | `src/farmbench/engine/livestock-husbandry.ts#WELFARE_SPECIES_BANDS` | source-verified |
| Effective | ventilation check is a paid microclimate write, not `CARE_TASK_SPECS`; it changes heat intake but not welfare | `microclimateLivestock`, `herdWelfare` | handler | airflow hours | Night | herd field | none | 4,000 cents | same | source-verified |
| Observable | `get_herd_status` publishes care ages, neglect flag and reasons from the ledger | `src/farmbench/engine/care.ts#careStatus` | read path | none | none | ledger-derived | care overdue | none | same | source-verified |
| Recoverable | blocked chores reject before any charge or state change; retry after enabling is clean | care handler order (checks then pay) | handler | none | none | none | enabling tool on every refusal | none | same | source-verified |
| Settled | care records bounded at 20 per herd; overtime posted once per phase | `MAX_CARE_TASK_RECORDS`, `herdChoreOvertimeCostCents` | handler | bounded array | none | invariants accept | n/a | idempotent ledger key | same | source-verified |

## Trace

1. Agent calls `husbandry_task {herdId, task:'clean'}`.
2. The handler resolves the herd, validates the task against `CARE_TASKS`,
   resolves the operator (owner allowed), checks phase crew hours from
   persisted livestock care records, and rejects with an enabling tool when the
   operator or hours are short.
3. It pays `CARE_TASK_SPECS.clean.costCents` (0) and, for wage tasks, binds a
   crew and pays wages plus overtime once.
4. `recordCareTask` appends a bounded record, updates care stamps and applies
   one health delta per day, skipping a same-tick duplicate.
5. Night readers use the stamps: cold-wet newborn risk, bedding staleness,
   welfare care score, `get_herd_status` neglect.
6. Ventilation is not a care task: `manage_livestock action=microclimate`
   writes `ventilationAirflowHours` for a 4,000-cent fee; the Night heat
   calculation consumes it.

## Findings

- **SW-10** (Medium): ventilation has no welfare term, and swine has no heat
  alert; a "ventilation check" chore does not exist.
- **SW-02** (Medium): no swine-specific chore set; sow/piglet observation is the
  generic `inspect` on one aggregated herd.

## Stage verdict rationale

Chores bind capacity, mutate persisted care state, charge once, reject
recoverably and never mint feed or animals. But the advertised swine chore set
(ventilation checks, sow/piglet observation, herd movement as a chore) is only
partly present, and cleaning has no swine welfare consequence. Partial.
