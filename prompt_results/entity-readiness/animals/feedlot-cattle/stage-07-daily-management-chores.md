# Stage 7 — Daily management chores (best and worst)

**Stage verdict: Partially functional.** Feed/water/bedding/clean/inspect/vet chores are real, paid, inventory-backed state mutations with care-ledger observability, but livestock chores bypass work-order capacity and have no same-tick dedupe (water reserve is free to refill repeatedly).

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `CARE_TASK_SPECS` includes feed/water/bedding/clean/inspect/vet | source-verified | `src/farmbench/engine/care.ts:48-100` | — |
| `ROUTINE_PROCEDURES` includes feedlot procedures | source-verified | `engine/routine-husbandry.ts:26-70` (dehorn/castrate/tag_id/hoof_trim allow `feedlot`) | — |
| Chores mutate reserves + care ledger | source-verified | `care.ts:292-345` (`recordCareTask`), `:379-457` (`creditCareReserves`); `tools/registry/animal-care.ts:267-289` | — |
| Night tick consumes care status | source-verified | `careStatus` `care.ts:232-280`; `finalizeHerdTick` `livestock-tick.ts:427-449`; notices `CARE_OVERDUE` | — |
| Scheduler/Night binds worker capacity | source-verified (absence) | `lat.md/scheduler.md:3,11` explicitly states feeding/watering/herd-work mutate directly without capacity; no work-order created by `husbandry_task` | FL-08 (capacity framing) |
| Chore cannot be claimed twice in a tick | source-verified (absence) | `recordCareTask` appends record unconditionally `care.ts:345`; `creditCareReserves` water branch adds reserve with no lot backing `care.ts:398-405`; no same-tick check | FL-08 |
| `predationRisk` wired | source-verified | `engine/predation.ts#predationRisk`; `predationIntroductionMultiplier` consumed in tick `livestock-tick.ts:761` (confinement multiplier) | — |

## Full trace

- **Public tool / exact schema.** `husbandry_task` (`tools/registry/animal-care.ts:219-226`, domain `livestock`, phases `M/A/E`, `available: livestock.length>0`), `manage_livestock action:feed/water` (`tools/livestock/livestock.ts:12,38`), `manage_herd_work`, `manage_predation`. Fallback keys `task`, `action`, `inventoryLotId`, `notes` admitted.
- **Registration / availability.** Single registration each; `TOOL_REGISTRY` uniqueness `tools/registry.ts:432-441`.
- **Dispatcher path.** Standard; cash check before mutation (`animal-care.ts:260-272`); non-destructive rejection `INSUFFICIENT_FUNDS`.
- **Handler.** `husbandry_task` pays `CARE_TASK_SPECS[task].costCents` through `payCost`, records care, credits reserves from catalog `daily_feed_kg_per_head`/`daily_water_l_per_head`, and applies vaccination/disposal paths (`animal-care.ts:227-450`).
- **Engine mutation.** `creditCareReserves` feed path debits a named kg lot and posts `feed`/`inventory` ledger (`:407-456`); water path grants `head × 40 L` with no lot (`:398-405`). `careStatus` staleness/neglect drives `healthPenaltyPerDay` at night (`care.ts:240-278`; `livestock-tick.ts:427-449`).
- **Scheduler / Night caller.** `createLivestockSystem` runs nightly (`systems.ts:184`); scheduler work orders are a separate field-focused path (`scheduler.md:3,11`). No work-order binding for feedlot chores.
- **Persisted state + invariants.** `herd.care.recentTasks` bounded by `MAX_CARE_TASK_RECORDS`, `lastFedDay`, `lastWaterCheckDay`, `lastBeddingDay`, `lastInspectionDay`, `feed/waterReserve`. Invariants cap record sizes and enforce finite reserves.
- **Observation / alert.** `get_herd_status` publishes care-due reasons/neglect (`foundation.ts:104`); `buildObservation` publishes readiness and `CARE_OVERDUE` notices; enabling tools named on rejection.
- **Ledger / NAV.** Care cost posted to `CARE_EXPENSE_ACCOUNT`; feed posting `feed`/`inventory`; NAV haircut on feed reserve value (`scoring.ts:457`).
- **Exact symbols.** `CARE_TASK_SPECS` `engine/care.ts:48`; `careStatus` `:232`; `recordCareTask` `:292`; `creditCareReserves` `:379`; `husbandry_task` `tools/registry/animal-care.ts:219`; `ROUTINE_PROCEDURES` `engine/routine-husbandry.ts:26`; `advanceHerdForTick` `engine/livestock-tick.ts:536`.
- **Evidence class:** source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All chores reachable via one care tool. |
| Reachable | Pass | Cash + inventory gates; enabling tools. |
| Executed | Pass | Mutations happen synchronously. |
| Effective | Partial | Care ledger and reserves change; no capacity binding and duplicate same-tick claims allowed (FL-08). |
| Observable & recoverable | Pass | Care-due alerts, neglect flags, specific rejection codes. |
| Settled & durable | Pass | Ledger and care ledger survive ticks. |
| Repeatable & economical | Partial | Repeatable across days; free repeated water credit distorts economy. |
