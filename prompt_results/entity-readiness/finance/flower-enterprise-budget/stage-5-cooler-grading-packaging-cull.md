# Stage 5 — Cooler, grading, packaging and cull costs (flower enterprise)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Cooler asset | `flower_cooler` is an infrastructure asset with capital basis (`FLOWER_COOLER_CAPITAL_CENTS`), capacity and service gates (`flowerCoolingGate`, `flowerCoolerCapacityGate`) | Pass |
| Cooler cost in budget | `flowerCoolerAllocation` allocates the pool of **all** cooler postings across crops by bunch activity | **Gap (FBE-C)** |
| Packaging | `packingBatches` from value-added batches with packaging cost; posting ids carried | Pass |
| Cull loss | `cullLossPostings` from `Flower disposal:` memos → `losses` debit | Pass |
| Cull not sold as grade a | Culled leftovers are stamped `cull`; florist settlement refuses cull lots (`QUALITY_REFUSED` with `sell_direct`) | Pass |
| Warm-held lot visibly decays | Night decay from temperature/RH, downgrades and culls |

Finding **FBE-C** (High): `coolerCostCents(state)` sums every cooler posting since day 1 (`Build flower cooler` plus operating memos) with no year filter, and each year's budget reallocates the whole pool. The capital build is also expensed in margin while the same cooler is counted as a NAV asset. Fix: year-scope operating postings and depreciate the capital basis instead of expensing it. Positive regression: year 2's cooler line excludes the year-1 build. Negative regression: the same posting cannot appear in two years' margins.
