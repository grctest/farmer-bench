# Stage 1 - Feeder identity

`buyLivestock` stamps a valid feeder age and `FEEDLOT_PURCHASE_WEIGHT_KG` sets opening weight; no invalid birth year or invented heavy animal.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `buyLivestock` in `src/farmbench/tools/livestock/registry-livestock-sales.ts:1677`. |
| Reachable | pass | Species must exist in catalog, head must be a positive safe integer >= herd minimum, housing/cap checks (`registry-livestock-sales.ts:1687-1781`). |
| Executed | pass | Purchase weight and age are derived, not caller-supplied: `purchaseWeightKg = FEEDLOT_PURCHASE_WEIGHT_KG` for feedlot (`:1834-1835`) and `feedlotPurchaseAgeDays = max(WEAN_MIN_AGE_DAYS, ageFromWeightDays(380))` (`:1827-1833`). |
| Effective | pass | Caller age/bred/vet flags are explicitly ignored and reported (`ignoredPurchaseArgs`, `:1789-1800`); `bred=false`, `breedingDays=0` (`:1848-1849`). |
| Observable | pass | Ignored args returned in data; purchase contract fields persisted. |
| Settled | pass | Cash and inventory posted through the normal sale entry (below line 1856). |
| Repeatable | pass | Cap and housing checks are unconditional per species (`:1749-1762`). |

## Full trace

- Public tool / schema: `buyLivestock` args `speciesId`/`species`, `head`/`headCount`, `housing`, `housingId`, `daysBred`, etc.
- Registration / availability: livestock sales registry entry (caller of `buyLivestock`).
- Handler: `buyLivestock` (`registry-livestock-sales.ts:1677`).
- Engine mutation: herd creation with `avgWeightKg`/`daysSinceBirth` from the purchase contract.
- Scheduler / Night caller: growth then runs through `advanceHerdDetail` -> `advanceAnimalsGrowth` (`livestock-tick.ts:1870-1895`).
- Persisted state / invariants: herd `avgWeightKg`, `daysSinceBirth`, `weanedHead` (must stay 0 for feedlot), `valueCents`.
- Observation / alert: herd status tools.
- Ledger / NAV: purchase cash outflow; herd `valueCents` feeds NAV.
- Source symbol: `registry-livestock-sales.ts#buyLivestock`, `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG`.
- Evidence class: source-verified.

## Notes

- `FEEDLOT_PURCHASE_WEIGHT_KG = 380` (`livestock-growth.ts:45`) is shared with the live tick and the cohort readout; the doc comment ties it to `COHORT_START_WEIGHT_KG` in `livestock-health.ts:292`.
- A catalog `purchase_age_days` for feedlot would win over the derived feeder age when it is <= mature cattle age (`:1836-1847`). That is the documented purchase contract, not a caller lever.
