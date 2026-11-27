# Stage 8 — Interaction with fields, herds, machines and staff

**Stage verdict: Partially functional** — procedures reach real herd state and routine work checks worker skill, but the vet loop has no machine/work-order binding and `COUNTERPARTY.vet` standing does not govern the relationship (finding `VET-01`).

## Public tool / action and exact schema

`manage_consultation` (advice), `manage_livestock` (`call_vet`, `pregnancy_check`, `assist_birth`, `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`, `treat`), `euthanize_livestock`, plus `husbandry_task vet`, `schedule_health_programme`, `run_herd_diagnostic`, `schedule_sync_protocol`, `transfer_embryo`.

## Registration / availability predicate

- Livestock actions require the `livestock` domain and a herd (`registry-livestock.ts:208` delegates to `manageLivestockHusbandry`).
- Preventive/reproductive tools are in `LIVESTOCK_ONLY_TOOLS` (`tools/registry.ts:485-495`) and require `hasDomain(state,'livestock')` in `availableToolsForState` (`:498-517`).
- Crop-field work is a separate domain (`field_work`) and cannot target a herd; the vet path never touches `state.fields`.

## Handler / engine mutation

- `callVetLivestock` mutates `herd.healthPct` and clears `herd.disease` (`registry-livestock-husbandry.ts:869-873`), so sale/quarantine gates (`engine/livestock-sale-gate.ts`) read the new truth.
- `assistBirthLivestock` mutates `head`, `healthPct`, `newbornHead`, `breeding` and appends a birth/death movement (`registry-livestock-husbandry.ts:772-808`).
- Routine procedures `applyRoutineProcedure` gate on `minSkill` and cash, roll a complication on `husbandry.routine`, and append a bounded herd record (`engine/routine-husbandry.ts:195-292`); skill comes from the assigned worker via `routineOperatorSkill(state, operatorId)` (`registry-livestock-husbandry.ts:718-722`).
- `euthanize_livestock` removes head, records a `death` movement and a `dispose` care task (`animal-care.ts:1017-1030`).
- `COUNTERPARTY.vet` is not read by any of these handlers (stage 5/10).

## Scheduler / Night caller

Routine/vet procedures are synchronous and do **not** create work orders, so no machine or staff-capacity slot is consumed; the scheduler (`engine/scheduler/index.ts`) never sees them. Preventive/reproductive Night resolutions (`advanceReproductionNight`, `advanceConsultationNight`) run through their own Night passes. This is consistent with `lat.md/scheduler.md`'s documented caveat that many livestock chores bypass capacity accounting, but it means the prompt's "bound to qualified staff and tools" is only partly true (skill gate yes, machine binding no).

## Persisted state and invariants

Herd changes are checked by `assertLivestock`; care/treatment movement records are bounded; `assertConsultationState` validates consultation records. All live in canonical `FarmState`, so they survive ticks.

## Observation / alert

`get_herd_status` exposes health, disease/quarantine, care-due and withdrawal (`lat.md/livestock.md:11`); `get_reputation` exposes vet standing. No single view correlates routine and vet procedures (historical `agent-readiness-v6/routine-procedures-farmer/stage-5-vet-interplay.md` recorded RP-01/RP-03 — historical only).

## Ledger / NAV settlement

All procedure fees debit `veterinary` and credit `cash`; cash-derived NAV absorbs them once. No crop-field ledger entry is created by a vet action.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `manageLivestockHusbandry` delegation | `src/farmbench/tools/livestock/registry-livestock.ts:208` |
| `callVetLivestock` herd mutation | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:869-873` |
| `assistBirthLivestock` herd/movement mutation | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:772-808` |
| `applyRoutineProcedure` | `src/farmbench/engine/routine-husbandry.ts:195-292` |
| `routineOperatorSkill` caller-skill ignore | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:718-722`, `827` |
| `availableToolsForState` livestock gate | `src/farmbench/tools/registry.ts:485-517` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Reachable | Herd/domain prerequisites | Pass | source-verified |
| Executed | Real herd mutation from procedures | Pass | source-verified |
| Executed | Staff skill gate; machine binding absent | Partial | source-verified |
| Effective | Crop-field work distinct from herd work | Pass | source-verified |
| Effective | `COUNTERPARTY.vet` governs relationship | **Fail** | source-verified |
| Settled | Fees post once through veterinary/cash | Pass | source-verified |

## Regression scenarios

- **Positive:** A quarantined herd → `call_vet` → quarantine/withdrawal sale gate opens; a `dehorn` with a qualified worker posts the published fee and appends a bounded herd record.
- **Negative:** A `dehorn` with no qualified worker is rejected; a `call_vet` on a herd with no livestock domain is not exposed by `availableToolsForState`.

Runtime: **not re-probed**. See `VET-01` in `findings-and-fixes.md`.
