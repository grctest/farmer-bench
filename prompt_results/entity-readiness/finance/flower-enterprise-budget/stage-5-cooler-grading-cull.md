# Stage 5 - Cooler, grading, packaging and cull costs

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Cooler

- `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` and
  `infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS` price the basis; the cooler is a
  registered infrastructure asset counted once in NAV (`computeNav`; FBE-05 resolved).
- `flowerCoolerCapacityGate` limits holding beyond capacity; it is surfaced by
  `observe-alerts.ts` and the infrastructure tools.
- Operating cost posts through `FLOWER_COOLER_OPERATING_MEMO_PREFIX`.
- The budget's cooler line allocates the whole cooler posting pool (capital + operating)
  across crops by activity weight (`flowerCoolerAllocation`). It is not year-scoped, so a
  prior year's build cost is charged again in every later year's margin (FBE-11).

## Grading / packing

- Value-added packing posts a packaging cost per batch (`packagingState.costCents`); the
  budget counts batches whose source is the flower crop and whose production year matches,
  and maps their ledger posting ids (`packingPostings`).
- Grading itself happens through the lot quality path; the budget does not add a separate
  grading-line cost, only the packing batch cost.

## Cull

- `disposeFlowerLot` destroys refused bunches at `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH = 25`
  (debit `losses`, credit `cash`) and is shared by donation, processing and forced-sale
  callers. The budget counts those `losses` postings as `cullLoss`.
- `settleFloristDemand` marks leftovers of partially taken lots as `cull` with **no** ledger
  write-down and no disposal posting, so the lost value is invisible to the budget
  (FBE-10). Cull bunches are never booked as grade-a revenue.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Cooler is a NAV asset once | `computeNav`; `FLOWER_COOLER_CAPITAL_CENTS` | source-verified |
| Cooler cost is not year-scoped | `flower-enterprise.ts#coolerPostings`, `#flowerCoolerAllocation` | source-verified |
| Packing cost has provenance | `#packingPostings` | source-verified |
| Settlement cull is unposted | `#settleFloristDemand` inventory map | source-verified |

## Verdict

Partially functional: cooler/packing/cull authorities exist, but the budget's year scoping and cull accounting are incomplete.
