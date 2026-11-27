# Livestock detail

Scope: detail selection, per-head materialization, cohort/individual SEIR, EPDs/inbreeding, caps and observation paging.

## Reachable

- Detail is selected from `state.runConfig?.livestock?.detail ?? 'herd'` (`livestock.ts:415-416`) and threaded into `advanceHerdForTick`. `advanceHerdDetail` (`livestock-detail-tick.ts:107`) returns the herd untouched for `detail:'herd'` (`:115`), ensures cohorts for `cohort`, and materializes individuals for `individual` (`:172-180` via `ensureIndividuals`).
- Caps are present and enforced at observation boundaries: `FULL_INDIVIDUAL_TABLE_CAP=2500`, `SENTINEL_SAMPLE_CAP=250`, `ANIMAL_IDS_PER_OP_CAP=100`, `ANIMAL_PAGE_LIMIT=50`, `MOVEMENT_RECORD_CAP=256`, `PEDIGREE_DEPTH_CAP=4`, `GENETICS_LEDGER_CAP=400` (`livestock-cohorts.ts:63-75`). Probe: a 5,000-head layer herd materialized 250 sentinel animals with a distribution summary; `paginate(...,0,50)` returned 50 rows, total 250, nextCursor 50. No unbounded table was observed.
- `ensureIndividuals` (`:231`) returns existing table sorted by code units or materializes up to the cap with a seeded `herd.individual` stream; `advanceAnimalsSeir` (`:525`) is pen-isolated by `penPressure[cohortId]` and sorted by id; `pedigreeInbreedingPct` (`:881`) and `expressEpd` (`:895`) exist at the cited lines and use bounded pedigree (`PEDIGREE_DEPTH_CAP`) / genetics stream draws.
- `get_herd_status({detail:'individual'})` is a **read** and does not crash: probe4 returned `OK` with the herd view; it does not dump the full individual table.

## Not reachable / broken

- **Critical:** `advanceAnimalsGrowth` (`livestock-cohorts.ts:601`) advances `ageDays` by 0.25 per tick and stores `Math.round(ageDays*100)/100` (`:609,617`). The realism invariant `assertRealismContracts` requires `isBoundedInteger(animal.ageDays, 0, 20_000)` (`invariants-advanced-systems.ts:366`). On the first growth tick, an animal's `ageDays` becomes `0.25` and the next `assertStateInvariants` throws `herd H-001 animal H-001-A0001 is invalid`.
  - Probe matrix: `realism_v1/cellM1/individual` and `realism_v1/cellM10/individual` both throw after 1 `endPhase`; `standard/individual override` throws identically; `realism_v1/cohort`, `realism_v1/herd`, and `standard/default` all complete 8 ticks. The prompt's exact `--livestock-detail individual` configuration is therefore **unreachable past day 1**.
  - The invariant cap is 5,000 individuals (`invariants-advanced-systems.ts:354-357`), while `ensureIndividuals`/`advanceHerdDetail` use `Math.max(FULL_INDIVIDUAL_TABLE_CAP, herd.head)` for full-table species (`:263-265`, `livestock-detail-tick.ts:126-128`); a head count above 5,000 would allocate a table the invariant rejects. **Needs runtime confirmation** of reachability under housing caps.
- `assertLivestock` in `invariants-livestock.ts:261` validates reserves/health/husbandry depth but contains no cohort/individual checks; those live in `invariants-advanced-systems.ts:331-376` and `assertGenetics` at `:854`.

## Classification

**Unguarded / broken** for `individual` detail. **Guarded** for `cohort`/`herd` and for observation caps/paging.

## Sources

- Design: `lat.md/livestock#Detail levels`, `lat.md/livestock-systems#Disease and health`, `lat.md/livestock-systems#Nutrition and growth`, `lat.md/nutrient-herd-detail#Cohort and animal limits`, `lat.md/nutrient-herd-detail#Body condition and hazards`, `lat.md/invariants#Livestock and community`.
- Code: `src/farmbench/engine/livestock-cohorts.ts#ensureIndividuals`, `#advanceAnimalsSeir`, `#advanceAnimalsGrowth`, `#pedigreeInbreedingPct`, `#expressEpd`, `#FULL_INDIVIDUAL_TABLE_CAP`, `#SENTINEL_SAMPLE_CAP`, `#ANIMAL_PAGE_LIMIT`, `#paginate`; `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`; `src/farmbench/engine/livestock-tick.ts:1010-1015`; `src/farmbench/engine/state/invariants-advanced-systems.ts:331-376,854`.

## Probe evidence

`probe-crash-isolation.ts` (six-way matrix and offending animal), `probe3` caps/paging, `probe4` `get_herd_status detail=individual`.
