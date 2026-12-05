# Stage 5 — Repeat cuts

All claims **source-verified**; runtime not re-probed. GDD feasibility is source arithmetic only.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `harvest_field` repeated per cut; zoned variant | Same work-order path | `flowerStandHarvestReady` shared whole-field/zoned (`phenology.ts:332-347` → `flowerHarvestReady` `flower-contract.ts:130-142`) | `cutsThisYear/expectedCutsPerYear` published | Cut ledger invariant-bounded (`invariants.ts:1059-1078`) | source-verified | Pass |
| Executed | Per-cut labour | — | Whole-field: `postFlowerCutLabour` keyed `<crop>:<year>:<cut>` once (`labor.ts:205-240`), employed+PPE required for posting path; owner fallback cash per cut (stage 04) | — | Zoned commit: **no** `postFlowerCutLabour` call and **no cooler gate** in `crop-zone-commit.ts:343-488` excerpt read (parity gap) | source-verified | Partial (F92-04) |
| Effective (regrowth) | — | — | Source arithmetic: cut_flowers target 650 GDD/cut, flowering at 325 GDD (`catalog cut_flowers.json:window/gdd`; `phenology.ts:119` 0.5) ≈ 2–3 summer weeks; stage then **holds** at flowering (`575-589`) so a missed monthly window does not kill the cycle, only delays to next window | — | `cumulativeQuality` and history reset each cut (`crop-completion.ts:1531-1542`) — stress does not carry across cuts | source-verified | Pass (source) |
| Effective (counter) | — | — | Final cut clears stand + writes history once/crop-year with cumulative yield (`1514-1525`); zoned appends per-cut `-cutN` lots (`crop-zones.ts:1114`) | — | Unique lot ids per cut both paths | source-verified | Pass |
| Durable (year boundary) | — | — | `flowerCutCycleForYear` resets `cutsThisYear=0` when year advances (`phenology.ts:311-323`) — an uncut **annual** stand (catalog `stand_life_years:1`) can therefore cut again next year without replanting in source logic | — | No stand-life expiry read in traced chain | source-verified | Partial (F92-06) |
| Repeatable | Second planting-to-sale cycle: establishment path identical (stage 02) | — | — | — | — | source-verified | Partial |

## Trace

Cut 1 resets stand (not cleared) → GDD re-accumulates → stage returns to flowering at 0.5 fraction → next catalog window admits cut 2 … up to expected (4 cut_flowers / 3 sunflower_flowers) → final cut clears. Zoned lots are distinct (`L-<field>-<zone>-<crop>-cutN`) with per-cut history rows. The year-boundary counter reset is the one repeatability blemish: it converts an annual stand into a potentially multi-year one if cosmos/weather never terminate it (runtime termination paths not probed).

Findings: F92-04, F92-06.
