# Stage 2 — Care ledgers

Goal: recorded feed, water, bedding, cleaning, vaccination, deworming, foot
trim, shearing, inspection, vet and disposal duties change welfare rather than
only reading back a completed label; standing care (`manage_workforce`) is
live.

Seed / ruleset / opening / horizon as in the README (seed 1 intended,
`realism_v1`, layer herd `H-001` 60 head, 365 days). No runtime probe.

## Evidence matrix

| # | Claim | Evidence | Class |
|---|---|---|---|
| 2.1 | `CARE_TASK_SPECS` publishes 16 tasks (feed, water, bedding, clean, pen_cleaning, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose, milking, tank_check, breeding, pond) | `src/farmbench/engine/care.ts:18-33`, `:54-160` | source-verified |
| 2.2 | `daysSinceFed`/`careStatus` compute staleness from the persisted ledger only; no ledger is not retroactively punished | `care.ts:315`, `:399-451` | source-verified |
| 2.3 | Health penalty: feed gap ≤2/day, water ≤3/day, bedding 0.25/day past 7 days, vet 0.5/day past 7 when health <70 | `care.ts:404-441` | source-verified |
| 2.4 | `herdIsNeglected` = `careStatus(...).neglected` = `healthPenaltyPerDay > 0` | `care.ts:453-455` | source-verified |
| 2.5 | `careDutyCoverage` maps lifecycle duties to the tasks that satisfy them | `care.ts:760-778` | source-verified |
| 2.6 | One claim per task per phase tick and one paid age-stamp per task per day (second same-day repeat stamps but grants no further recovery) | `care.ts:478-513`, `:515-596` | source-verified |
| 2.7 | Feed credit is inventory-backed: needs a real kg ration lot, debits `feed`, credits `inventory`, posts one balanced entry | `care.ts:615-700`; handler `animal-care.ts:565-590` | source-verified |
| 2.8 | `husbandry_task` (order 90, `M/A/E`, `available: livestock.length > 0`) requires qualified crew hours in the phase and one claim per tick | `animal-care.ts:368-380`, `:457-525` | source-verified |
| 2.9 | Vaccination cold-chain: `vaccineEfficacy` = max(0, 1 − excursions·0.1); an ineffective dose is not recorded as coverage | `src/farmbench/engine/vaccine-efficacy.ts`, `animal-care.ts:600-625`, `livestock-disease.ts#vaccinationCoverageFor` | source-verified |
| 2.10 | `manage_workforce` (order 98.1, domain `labor`, `M/A/E`) roster/run_round/gaps are live; a duty round records the care task (and feed/water credit reserves) | `src/farmbench/tools/registry/workforce.ts:34-292`; `engine/workforce.ts:600-712` | source-verified |
| 2.11 | Night attendance materialises due duties; uncovered duties never stamp the ledger | `workforce.ts:820-910` (`advanceStandingDuties`) | source-verified |
| 2.12 | `husbandry_task task=shear` calls `applyWoolClip`; the annual `woolLastShearYearIndex` gate blocks a second clip, but the handler ignores the `ALREADY_SHEARED` code | `animal-care.ts:620-632`; `livestock-husbandry.ts:2069-2135` | source-verified |
| 2.13 | `recordCareTask` applies `healthDelta` once per day; the same-day repeat still writes a record | `care.ts:533-596` | source-verified |
| 2.14 | Invariant: care ledger bounded at 20 records, valid tasks/timestamps only | `src/farmbench/engine/state/invariants-community.ts:235-280`; registered in `state/invariants.ts:216` | source-verified |

## End-to-end trace

1. **Exposed** — `husbandry_task` order 90, domain `livestock`, phase `M/A/E`,
   `available: state.livestock.length > 0`, prerequisite `livestock`
   (`animal-care.ts:368-380`). Generated schema keys include `task`, `type`,
   `method`, `inventoryLotId`, `instructionText`, `operatorId`/`operator_id`,
   `pathogen`, `herdId`, `herd_id`, `animalIds`.
   `manage_workforce` order 98.1, domain `labor`, phase `M/A/E`
   (`workforce.ts:34-42`).
2. **Reachable** — both read only persisted farm state. Feed requires an actual
   ration lot in `state.inventory` (`animal-care.ts:565-580`); water requires a
   working `water_system` and no `stockWaterOutage` (`:410-450`).
3. **Executed** — `invoke` → `payCost` → `recordCareTask` →
   `creditCareReserves` → optional `vaccinateHerd` → optional `applyWoolClip`
   → optional disposal clock → instruction audit → operator hours.
4. **Effective** — `recordCareTask` writes `care.lastFedDay` /
   `lastWaterCheckDay` / `lastBeddingDay` / `lastVetDay` / `lastInspectionDay`
   / `lastShearDay` and adds `healthPct` (once per day);
   `creditCareReserves` converts a ration lot into `feedReserveKg` and
   `feedReserveValueCents` with a balanced ledger entry.
5. **Observable** — `careStatus` (returned on the task response and by
   `get_herd_status`/observation) publishes `last*Days`, `neglected`,
   `healthPenaltyPerDay`, `reasons`; `careDutyCoverage` in
   `get_welfare_report`; `standingDutyAlerts` for overdue rosters.
6. **Settled/durable** — ledger posting via `postLedgerEntry` (balanced, cash
   recomputed from the journal); `finance.cashCents` derived from
   `accountBalanceCents(ledger,'cash')`. State survives the next tick; the
   care invariant validates the bounded arrays.
7. **Repeatable** — the per-tick/per-day guards make a retry idempotent; the
   Night `advanceStandingDuties` pass runs each night.

## Notes / defects

- **WP-09 (Low)** — `husbandry_task task=shear` returns `OK` with `woolLb: 0`
  on a second same-year shear because the handler drops `applyWoolClip`'s
  `ALREADY_SHEARED` code; `lastShearDay` is still re-stamped, which refreshes
  `shearReliefActive` (120-day window) at no clip cost. See findings.
- The doc sentence "all 15 tasks in CARE_TASKS" is off by one (`CARE_TASKS` has
  16). Doc drift only, no code change needed.
