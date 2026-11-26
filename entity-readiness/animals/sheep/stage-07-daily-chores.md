# Stage 7 — Daily management chores

**Verdict:** Partially functional. Chores mutate real herd state, are observable, cannot be double-claimed in a tick, and skipped care leaves a recoverable penalty. However they bypass scheduler/contractor capacity and FAMACHA/scrapie are only proxied. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS` covers feed/water/deworm/foot_trim/shear/vet/dispose with costs/hours | `src/farmbench/engine/care.ts:48-117` | source-verified |
| `ROUTINE_PROCEDURES` includes sheep-eligible tag_id, hoof trim, dehorn | `src/farmbench/engine/routine-husbandry.ts:26-81` | source-verified |
| `husbandry_task` tool exposed with action table | `src/farmbench/tools/registry/animal-care.ts:219`, `:259`, `:323-350` | source-verified |
| Night penalty from neglected care ledger | `src/farmbench/engine/livestock-tick.ts:429` (`careStatus(...).healthPenaltyPerDay`) | source-verified |
| Direct herd mutation; no work order for feed/water/chores | `src/farmbench/engine/scheduler/work-orders.ts` + `lat.md/scheduler.md:3`, `:11` (documents the bypass) | source-verified + committed-artifact |
| Chore cannot be claimed twice in a tick (stamps + bounded records) | `src/farmbench/engine/care.ts:119-120` (`MAX_CARE_TASK_RECORDS`), `:298+`; `animal-care.ts:327-329` | source-verified |
| FEC/drench routine wired; fly control window wired | `src/farmbench/tools/livestock/registry-livestock-parasites.ts:35-160`; `src/farmbench/engine/livestock-husbandry.ts:635-685` | source-verified |

## Full trace

- **Public tool / exact schema.** `husbandry_task` (domain `animal_care`) with `task` ∈ CARE_TASKS, `herdId`, plus task-specific args; `manage_livestock` feed/water/minerals; `perform_species_chore` with `choreId` (`parasite_check`, `hoof_check`); `manage_herd_work` weigh/drench sessions (`registry/herd-work.ts:82`). Generated closed schemas; action keys merged by `fallbackArgKeysFor` (`input-schema-fallbacks.ts:574-590`).
- **Registration / availability.** `husbandry_task` in `animalCareToolEntries` (`animal-care.ts:1363`); `perform_species_chore` in `speciesHusbandryToolEntries` (`registry/species-husbandry.ts:38`); gated on herd/species-detail presence.
- **Handler.** `recordCareTask` writes dated stamped records (`care.ts:298+`); shear branch mints productUnits and stamps `woolLastShearYearIndex` (`animal-care.ts:323-350`); feed handler records care (`registry-livestock.ts:605`); parasite actions write `herd.parasiteProgramme` (`registry-livestock-parasites.ts:35-160`).
- **Engine mutation.** Care ledger ages via `careStatus` (`care.ts:232-286`); night tick applies `healthPenaltyPerDay` only when a care ledger exists (`livestock-tick.ts:429`), so an unmanaged herd is not retroactively punished but a managed-and-skipped chore is.
- **Scheduler/Night caller.** Chores are synchronous tool actions; **no** `createWorkOrder`/`activate_work_order`/capacity binding. `lat.md/scheduler.md:3`, `:11` explicitly documents that feeding, watering and herd-work tools mutate herd state directly without capacity accounting. This fails the stage-7 capacity gate. Nightly penalties run through the tick system `runTick` (`tick.ts:80`).
- **Persisted state + invariants.** `herd.care.recentTasks` bounded at 20 (`care.ts:119-120`), `herd.care.last*Day`, `herd.parasiteProgramme`, `herd.speciesDetail` chore stamps. Invariants validate care ledgers (`invariants-community.ts`, mapped in `lat.md/invariants.md:23`).
- **Observation / alert.** `get_herd_status` care reasons and `buildObservation` `readiness` view (per `lat.md/tools.md:23`); due-work alerts via `observe-alerts.ts` with enabling tools.
- **Ledger / NAV settlement.** Task costs post to `CARE_EXPENSE_ACCOUNTS` (`care.ts:128-140`); e.g. shear 2000¢ to `professional_fees`, deworm 1500¢ to `veterinary`. Health/product effects reach NAV via herd value.
- **Exact source symbols.** `CARE_TASK_SPECS` `care.ts:48`; `careStatus` `:232`; `careDutyCoverage` `:514`; `ROUTINE_PROCEDURES` `routine-husbandry.ts:26`; `animalCareToolEntries` `animal-care.ts:1363`; `handleParasiteActions` `registry-livestock-parasites.ts:26`; `runTick` `tick.ts:80`.
- **Evidence class.** source-verified; scheduler bypass also committed-artifact.

## §3 specific checks

- **Daily feed/water checks, FAMACHA/drench, paddock moves, health observation:** analogs exist (`feed`/`water` care tasks, FEC-targeted drench, grazing tools, `inspect`); literal FAMACHA not implemented (SH-12).
- **Annual shearing + scrapie tagging:** shearing live; `tag_id` routine procedure is species-eligible for sheep, but not scrapie-specific (SH-12).
- **Skipped/blocked chore leaves recoverable observable state:** care status exposes `reasons`/`neglected`; night penalty only with a ledger. Pass.
- **No double-claim in a tick:** annual shear gate `woolLastShearYearIndex !== clock.yearIndex` (`animal-care.ts:327-329`) plus the same gate in `shearWool` (`animal-enterprises.ts:207-209`); routine procedures stamp dates and reject within interval (`routine-husbandry.ts:90+`). Pass.
- **Capacity binding:** fails (SH-11, High).
