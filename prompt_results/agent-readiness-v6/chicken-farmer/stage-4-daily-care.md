# Stage 4 - Daily care

Goal: feed/water/collect, species chores, husbandry tasks and predation control all work, charge once, and expose recovery.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_livestock` (24 advertised actions, layered dispatch), `perform_species_chore`, `husbandry_task`, `manage_predation` are each single registrations (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `species-husbandry.ts#speciesHusbandryToolEntries`, `predation.ts#predationToolEntries`) | source-verified (registry symbols) |
| Reachable | pass | care actions need a live herd; `collect_eggs` needs a registered laying batch; species chores need `register_species_detail`; predation needs a registered predator profile | source-verified (`species-husbandry.ts:358-380`) |
| Executed | pass | direct-charge chores bypass scheduler capacity but record `choreCount`/`choreCapacityBound` against `APIARY_CHORE_PHASE_CAP` for bees; care tasks record to the care ledger | committed-artifact |
| Effective | pass | feed/water sufficiency scale production once by the lower value; litter, brooder and egg units change persisted herd state | committed-artifact (lat.md livestock-systems) |
| Observable / recoverable | pass | `get_herd_status` publishes care ages and neglect; chore rejections carry codes (`PRECONDITION_FAILED`, `WITHDRAWAL_BLOCKED`) | source-verified (partial) |
| Settled / durable | pass | `CARE_TASK_SPECS` publishes hours/cash/health per task; `careTaskClaimedThisTick` prevents a duplicate same-phase claim | committed-artifact |

## Trace

- Public tools: `manage_livestock action=feed|water|collect`, `perform_species_chore`, `husbandry_task`, `manage_predation`.
- Handlers: `manageLivestock`, `performSpeciesChore`, `managePredation`.
- Engine mutation: herd feed/water reserve, productUnits, health, care ledger, species-detail stamps, predation controls.
- Night caller: `litter` decay and brooder expiry in `advanceSpeciesChoresNight`; care status penalties read nightly.
- Invariants: `assertLivestock`, `assertPredationState` (`invariants-livestock.ts:211`).
- Observation/alert: species chore alerts, care-due reasons, predation alerts.
- Ledger/NAV: care costs post through `wages`/`cash`; controls debit cash.

## Findings

None confirmed in source. `collect_eggs` deliberately never mints units (it books the nightly accrual), which is correct and documented.
