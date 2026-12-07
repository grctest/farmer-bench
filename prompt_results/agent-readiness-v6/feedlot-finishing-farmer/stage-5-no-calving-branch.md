# Stage 5 - No calving branch

`breedable` must not create a calving path for feedlot stock; a second batch holds invariants and NAV.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `breedable` (`src/farmbench/engine/advanced-reproduction.ts:128`), `breedingSpeciesForHerd` (`registry-livestock-sales.ts:1527`). |
| Reachable | pass | Feedlot cannot enter any breeding path: `breedable('feedlot')` returns `null` (only `dairy_cow`, `beef_cow_calf` -> cow; `sheep` -> ewe). |
| Executed | pass | Guards return `FEEDLOT_NOT_BREEDABLE`: `advanced-reproduction.ts:172,384`; `registry-livestock-husbandry.ts:235`. |
| Effective | pass | `breedingSpeciesForHerd('feedlot')` returns `null` (default branch, `:1538-1540`), so no gestation/calving branch is selected. |
| Observable | pass | Guard code names the reason. |
| Settled | pass | Weaning is explicitly refused for feedlot: `WEAN_NOT_READY` with "feedlot finishing stock is not a calf cohort" (`registry-livestock-followups.ts:1427-1438`). |
| Repeatable | pass | A second purchase batch goes through the same guards. |

## Full trace

- Public tool / action: breeding, synchronization, weaning.
- Handler: `breedable`, `breedingSpeciesForHerd`, husbandry breeding actions.
- Engine mutation: none for feedlot (guard returns before mutation).
- Scheduler / Night caller: gestation advance keyed by `breedingSpeciesForHerd`.
- Persisted state / invariants: `bred=false` at purchase (`registry-livestock-sales.ts:1848`); `weanedHead` cannot be set for feedlot.
- Observation / alert: `FEEDLOT_NOT_BREEDABLE`.
- Ledger / NAV: no calving revenue; NAV uses herd value only.
- Source symbol: `advanced-reproduction.ts#breedable`, `registry-livestock-sales.ts#breedingSpeciesForHerd`, `livestock-breeding.ts#FEEDLOT_NOT_BREEDABLE`.
- Evidence class: source-verified.

## F103-01 status (re-audited, not re-reported as open)

The prior High claim was `breedable('feedlot')==='cow'` and `breedingSpeciesForHerd('feedlot')==='cow'` with no guard. Current source:

- `breedable` returns `null` for feedlot (`advanced-reproduction.ts:128-134`).
- `breedingSpeciesForHerd` returns `null` for feedlot (`registry-livestock-sales.ts:1527-1541`).
- `FEEDLOT_NOT_BREEDABLE` guards exist at three call sites (`advanced-reproduction.ts:172,384`; `registry-livestock-husbandry.ts:235`).
- Weaning is refused for feedlot (`registry-livestock-followups.ts:1427-1438`).

Not reproducible.
