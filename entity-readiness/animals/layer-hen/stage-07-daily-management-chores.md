# Stage 7 — Daily management chores, best and worst

**Stage verdict: Partially functional.** Feed/water/collect and `husbandry_task` are reachable, mutate real herd/inventory state, and are observable. However, chores bypass work-order capacity accounting by design, there is no same-tick duplicate guard, the `husbandry_task feed` credit silently requires an inventory lot id, and the species-husbandry `collect_eggs` chore only writes a counter that no sale or scoring reads (LH-09, LH-10). Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `CARE_TASK_SPECS` include layer-relevant feed/water/bedding/clean/inspect/vet/dispose | source-verified | `care.ts:19-117` | pass |
| `ROUTINE_PROCEDURES` include layer-relevant procedures | source-verified | `routine-husbandry.ts:26-82`, dispatched at `registry-livestock-husbandry.ts:1371`, action table `:1506+` | pass |
| `SPECIES_CHORES` include brooder checks, litter, egg collection | source-verified | `species-husbandry.ts:93-107` | pass |
| Scheduler/Night caller runs chores through `advanceHerdDetail` | source-verified | `advanceSpeciesChoresNight` called at `labor-system.ts:605`; `advanceHerdDetail` called only when `livestock.detail !== 'herd'` at `livestock-tick.ts:516-553, 1221-1258` | **partial**: standard `herd` runs skip `advanceHerdDetail`; chores mutate state directly without work-order capacity |
| Skipped/blocked chore leaves a recoverable observable state | source-verified | `care.ts:232-281` (`due`, `neglected`); `observe-views.ts:1942-1982`; named rejections `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`, `PREREQUISITE` | pass |
| Care task cannot be claimed twice in a tick | source-verified | `animal-care.ts:227-289`, `care.ts:292-356` (no same-tick guard) | **fail (LH-11)** |
| `collect_eggs` chore creates saleable product | source-verified | `species-husbandry.ts:209-254` writes `eggsCollectedDozens`; only other references `herd-state.ts:80`, `invariants-extra.ts:441-442` | **fail (LH-09)** |

## Public tool / action and exact schema

- `husbandry_task` — domain `livestock`, phase M/A/E, `available: state.livestock.length > 0`, `task` (enum `feed|water|bedding|clean|vaccinate|deworm|foot_trim|shear|inspect|vet|dispose`), `herdId`, optional `inventoryLotId|lotId`, `pathogen`, `instructionText` (`tools/registry/animal-care.ts:215-226, 247-289`; keys at `input-schema-fallbacks.ts:252, 665`).
- `manage_livestock action:feed|water|collect` — `tools/livestock/livestock.ts:17-21`; `collect` requires `product: 'eggs'`, `unit` optional.
- `register_species_detail` / `perform_species_chore` — `tools/registry/species-husbandry.ts:20, 38`; `perform_species_chore` accepts `choreId` (`check_brooder`, `manage_litter`, `collect_eggs`).
- `manage_livestock_husbandry` routine procedures via `manage_livestock` action table (`registry-livestock.ts:1704-1725`, `registry-livestock-husbandry.ts:1371`).

## Registration / availability predicate

`husbandry_task` requires a herd; `manage_livestock` requires a herd; `perform_species_chore` requires `register_species_detail` first (`species-husbandry.ts#registerSpeciesDetail`, `speciesChoreDue` at `:44-60`). All are livestock-domain and phase M/A/E, hence reachable in morning/afternoon/evening with an existing layer herd. Dispatcher validation/normalisation at `runner/dispatcher.ts:1169, 1387`.

## Handler

`husbandry_task` checks cash against `spec.costCents`, pays it, calls `recordCareTask`, then `creditCareReserves` (`animal-care.ts:259-289`). `recordCareTask` appends a bounded `recentTasks` record and updates `lastFed*`/`lastWater*`/`lastBedding*` and `healthPct += spec.healthDelta` (`care.ts:292-356`). `manage_livestock action:feed` draws a real inventory kg lot and stamps ration change (`registry-livestock.ts:302-600`); `collect` mints an egg lot (`:665-1002`). `perform_species_chore collect_eggs` checks same-day stamp, withdrawal, and `layerProductionFactor`, then increments `eggsCollectedDozens` only (`species-husbandry.ts:209-254`).

## Engine mutation

Care ledger stamps, herd reserves (`feedReserveKg`, `waterReserveL`), `healthPct`, `feedLot`, `poultryCycle` litter/brooder detail, and egg product-unit draw. `advanceSpeciesChoresNight` decays litter, expires brooder checks and posts missed-chore notices (`species-husbandry.ts:435-509`). `advanceHerdDetail` (cohort/individual detail only) updates per-animal state (`livestock-detail-tick.ts:107`).

## Scheduler / Night caller

`runNightDomainPasses` calls `advanceSpeciesChoresNight` (`labor-system.ts:605`) and `advanceHerdWorkNight` (`:604`) on both crewed and owner-only farms. Work orders do **not** bind livestock chores: `lat.md/scheduler.md:11` and the absence of work-order creation in the feed/water handlers confirm direct mutation. Night care penalties are applied in the livestock tick (`livestock-tick.ts:427-445`) using `careStatus`.

## Persisted state + invariants

`herd.care` (bounded to 20 records, `care.ts:120`), `herd.speciesDetail`, `herd.productUnits`, inventory lots. `invariants-extra.ts:441-442` checks `eggsCollectedDozens` is a safe integer; `invariants.ts:116-118` validates the herd/care seams. No invariant enforces "one care task per tick" or a per-day water cap.

## Observation / alert

`herdCare.due` and `neglected` from `careStatus` (`observe-views.ts:1942-1982`); `speciesChoreAlerts` and `herdHealthAlerts` in `buildObservation` (`:2137-2155`); `CARE_OVERDUE` notice (`livestock-tick.ts:335-350`); `PRECONDITION_FAILED`, `WITHDRAWAL_BLOCKED`, `INSUFFICIENT_PRODUCTION` rejection codes from the egg chore (`species-husbandry.ts:214, 236, 248`).

## Ledger / NAV settlement

Each care task posts its published cost to its `CARE_EXPENSE_ACCOUNTS` account (`animal-care.ts:267-272`, `care.ts:128-140`); feed transfers inventory value into `feedReserveValueCents` with a balanced ledger (`care.ts:438-444`). Egg product units become saleable lots only through `manage_livestock action:collect` (stage 8), so the species chore's dozen counter has no cash/NAV path (LH-09).

## Exact source symbols

`care.ts#CARE_TASK_SPECS:48`, `#careStatus:232`, `#recordCareTask:292`, `#creditCareReserves:379`; `routine-husbandry.ts#ROUTINE_PROCEDURES:26`; `species-husbandry.ts#SPECIES_CHORES:93`, `#performSpeciesChore:169`, `#advanceSpeciesChoresNight:435`; `animal-care.ts#husbandry_task:219`, `#process_livestock:775`; `labor-system.ts#runNightDomainPasses:583`; `livestock-tick.ts#applyDetail:1221`.

## Gaps

- **LH-09 (Medium)** — `eggsCollectedDozens` is written (`species-husbandry.ts:252`) and validated (`invariants-extra.ts:441-442`) but never read by `sellLivestockProduct`, `scoreFarmRun` or any observation. Two parallel egg-collection mechanics exist; only `manage_livestock action:collect` produces a sellable lot.
- **LH-10/11 (Medium)** — no same-tick dedupe; `husbandry_task water` credits `head × 0.25 L` per call with no source or cap (`care.ts:398-405`), and `husbandry_task feed` credits nothing without an explicit `inventoryLotId` (`care.ts:417-420`) despite the tool description saying it credits reserves.
- Standard `standard` ruleset uses `livestock.detail='herd'`, so `advanceHerdDetail` is never called in the persona run; layer daily chores are direct mutations without capacity binding.
