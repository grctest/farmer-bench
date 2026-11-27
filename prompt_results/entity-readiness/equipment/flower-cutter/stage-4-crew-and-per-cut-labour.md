# Stage 4 — Crew operability, qualification and per-cut labour (`flower_cutter`)

**Stage verdict: Partially functional (source-verified; FC-03).**

## Full trace

| Gate | Evidence |
|---|---|
| Tools | `start_work_order`/`harvest_field` and `manage_harvest` (`book_crew`) from `registry/harvest-logistics.ts`. |
| Schema | `start_work_order` admits `fieldId`, `cropId`, `acres`, `machineId`; crew booking uses `manage_harvest` with crop/crew/day arguments. |
| Availability | `harvest` order creation calls `handHarvestLabourRequirementForCrop` (`registry-work-order-harvest.ts:485-488`). |
| Handler | If no crew window covers the day with enough pickers, order returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED`, `crewEnablingTool: manage_harvest`, `enablingTool: activate_work_order` (`:489-510`). `handHarvestCrewCovers` checks booked crews by `cropId`, `crewSize` and date (`:48-61`). |
| Engine | `HAND_HARVEST_LABOUR` publishes `cut_flowers`: 4 crew / 12 h/ac / 48,000¢/ac and `sunflower_flowers`: 3 / 8 / 32,000 (`scheduler/capacity.ts:87-115`); `bookCustomCrew` prices and books the window (`harvest-logistics.ts`). |
| Scheduler/Night | Crew requirement is a capacity gate at order creation; no per-worker `fatigueGainForHours`/`workerSkillFactor` path for flower cutting was found. |
| State/invariants | Crew records persisted on the logistics seam; no wage bill posting in the flower-crew path found. |
| Observation/alert | `QUEUED` response names both `activate_work_order` and `manage_harvest`. |
| Ledger/NAV | Crew cost is charged by `bookCustomCrew` (`contractor_expense`/`cash`); no separate `settleWorkerPay` for these cuts. |
| Symbols | `scheduler/capacity.ts#HAND_HARVEST_LABOUR`, `#handHarvestLabourRequirementForCrop`; `registry-work-order-harvest.ts#handHarvestCrewCovers`; `harvest-logistics.ts#bookCustomCrew`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Crew binding enforced, zero-labour cut refused | source-verified | `QUEUED` gate above. |
| Per-cut hours derived from stem rate | **source-verified absence** | No `stemCutRate` symbol in `src/`; hours come from the provisional per-acre `HAND_HARVEST_LABOUR` table. FC-03. |
| `operatorQualifiedForOperation`/`workerSkillFactor`/`fatigueGainForHours`/`settleWorkerPay` wage bill | source-verified absence in flower path | These helpers exist for other operations, but flower cutting binds a booked custom crew, not a qualified worker; no per-cut wage posting found. FC-03. |

**Findings:** FC-03 (Medium). Fix: either wire per-cut worker hours into `updateWorkerDay`/`settleWorkerPay` for flower harvest, or document the booked-crew capacity path as the authoritative crew authority and update the prompt. **Regressions:** positive — a booked 4-picker window activates a cut and posts the published cost; negative — no crew → `QUEUED` with no state mutation and no grade change.
