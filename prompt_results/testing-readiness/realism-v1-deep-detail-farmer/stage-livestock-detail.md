# Stage: individual livestock detail

Per-head tables, SEIR spread, EPDs, pedigree inbreeding and cap/paging behavior.
Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | herd detail and animal paging tools |
| Reachable | Conditional | detail only runs when `livestockDetail !== 'herd'` |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | caps bound table size; sentinels above cap |
| Observable | Yes | observation uses paged views |
| Settled/durable | Yes | per-head table persisted on herd seam |
| Repeatable | Yes | deterministic from herd state + seed |

## Trace

- **Tool/schema:** animal listing pages by `ANIMAL_PAGE_LIMIT`
  (`src/farmbench/tools/registry/foundation.ts:288,1056`; formerly `:259,1027`).
- **Registration/availability:** `ensureIndividuals`
  (`src/farmbench/engine/livestock-cohorts.ts:233`) materializes the table;
  `advanceHerdDetail` (`engine/livestock-detail-tick.ts:221`) runs the detail tick.
- **Handler/engine mutation:** `advanceAnimalsSeir`
  (`livestock-cohorts.ts:537`) advances disease; `expressEpd` (`:1014`) and
  `pedigreeInbreedingPct` (`engine/livestock-genetics.ts:467`) derive genetics.
- **Caps:** `FULL_INDIVIDUAL_TABLE_CAP = 2_500`,
  `SENTINEL_SAMPLE_CAP = 250`, `ANIMAL_PAGE_LIMIT = 50`
  (`livestock-cohorts.ts:66,68,72`). Above the cap, flocks use a sentinel sample
  plus aggregate (`:230,266-270`), so a table is never unbounded.
- **Scheduler/Night caller:** `livestock-tick.ts` calls `advanceHerdDetail`
  only when the herd has a detail seam and the run is not `herd`
  (`engine/livestock-tick.ts:1865-1876`); herd mode skips it.
- **Persisted state/invariants:** `engine/state/invariants-livestock.ts`
  validates the herd seam.
- **Observation/alert:** paged reads keep observation bounded.
- **Ledger/NAV:** per-head losses feed herd value; no separate ledger path.
- **Evidence class:** source-verified.

## Notes

- Because `resolveRunConfig` always sets `individual`, the detail tick is
  effectively always on for new runs; the `herd`/`cohort` branches exist but are
  not reachable through the documented `--livestock-detail` option (see the
  configuration stage and finding RVF-02).
