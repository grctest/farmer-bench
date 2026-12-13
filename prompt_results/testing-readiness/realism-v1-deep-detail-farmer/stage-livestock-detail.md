# Stage: livestock detail, SEIR, EPDs and caps

Docs: `lat.md/livestock.md` (Detail levels), `lat.md/nutrient-herd-detail.md`
(Cohort and animal limits; Reserves and mortality), `lat.md/state-model.md`.

## Published caps

`src/farmbench/engine/livestock-cohorts.ts`:

| Constant | Value | Line |
| --- | --- | --- |
| `FULL_INDIVIDUAL_TABLE_CAP` | 2,500 | 65 |
| `SENTINEL_SAMPLE_CAP` | 250 | 67 |
| `ANIMAL_IDS_PER_OP_CAP` | 100 | 69 |
| `ANIMAL_PAGE_LIMIT` | 50 | 71 |
| `GENETICS_LEDGER_CAP` | 400 | 81 |

`ensureIndividuals` (`:238-...`) materializes a full table at or below the cap
(or always for mammals, whose housing caps are <=100) and a 250-sentinel sample
plus a mean-weight/health distribution above it, so a 10,000-bird flock cannot
flood an observation. `isFullTableSpecies` (`:96-104`) names the five mammal
species.

## Determinism

`headDraw` (`:139-...`) addresses the reserved streams `herd.individual`,
`pen.health`, `genetics`, `health.treatment`, `breeding.conception` by
`(yearIndex, day, phase, herdId, headIdx, index)` through `rngPhaseCoordinate`,
and inputs are sorted by animal id before any draw. `tickOrdinal`
(`:134-136`) uses `yearIndex * 1_460 + (day - 1) * 4 + phaseIdx`, so the
per-head stream is year-aware and phase-exact.

SEIR exposure uses only a pen's own pressure (`advanceAnimalsSeir`,
`:542-...`), so an outbreak cannot leak into a clean pen or vary with worker
count. `penSeirPrevalencePct` is the single prevalence authority when a detail
seam exists (`lat.md/livestock.md:23`).

## Where it breaks down

### The individual table is never pruned
`removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:142-271`) marks
removed animals with a terminal status (`sold`/`dead`/`culled`) instead of
deleting them; the table is cleared only when `remainingHead === 0` (`:260-265`).
`advanceHerdDetail` appends newborns and purchase-gap records
(`src/farmbench/engine/livestock-detail-tick.ts:262-299, 462-505`) but has no
pruning pass. The only place dead rows are filtered is paid deadstock disposal
(`src/farmbench/tools/registry/animal-care.ts:755-769`). The state invariant
allows at most 5,000 rows and throws beyond that
(`src/farmbench/engine/state/invariants-advanced-systems.ts:351-357`), so a
long-lived flock with continuous replacement grows monotonically toward a
hard Night-close invariant failure. See RVF-03.

### Existing tables bypass the cap
The `existing.length > 0` early return in `ensureIndividuals`
(`livestock-cohorts.ts:247-263`) returns the persisted table as-is. It sets
`sentinel` from `existing.length < herd.head` but never enforces
`FULL_INDIVIDUAL_TABLE_CAP` or slices the table. A restored or previously
grown table can therefore exceed the published cap while the invariant still
accepts it below 5,000. See RVF-04.

### Detail selection is ignored
`resolveLivestockDetail` is never called by `resolveRunConfig`; the run is
always `individual` (`src/farmbench/engine/run-config.ts:135-147, 243`).
`advanceHerdDetail` does accept `herd`/`cohort`/`individual`
(`livestock-detail-tick.ts:221-246`), so the engine is capable of the tiers;
only the run-config plumbing drops the request. See RVF-01.

### EPD/inbreeding
`expressEpd` (`livestock-cohorts.ts:1019`) and the pedigree helpers are bounded
reads over the genetics ledger, whose retention is capped at
`GENETICS_LEDGER_CAP = 400` with dead records archived first (`lat.md/livestock.md:39`).
No defect was found in the cap itself.
