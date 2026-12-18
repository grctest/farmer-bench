# Honey-humidity-storage farmer - environmental readiness audit

Lens: warm humid storage downgrades honey and cool storage crystallizes it,
while residue holds force processing. Fixed seed, 365 days, public tools.

Re-audited after remediation against current `src/` (static audit only).

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No runtime probe, test run, check chain or
365-day season simulation was executed for this re-audit.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-harvest-capacity.md](02-harvest-capacity.md) |
| 3 | [03-storage-conditions.md](03-storage-conditions.md) |
| 4 | [04-weather-linkage.md](04-weather-linkage.md) |
| 5 | [05-residue-holds.md](05-residue-holds.md) |
| 6 | [06-sale-grade.md](06-sale-grade.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Storage quality is live: the Night pass feeds real weather humidity and
temperature into a per-colony store, grades it, and the grade reaches the
harvest lot and the sale price. The previous High trust hole (caller climate
regrading/revaluing every lot) and the phantom apiary residue field are
**resolved**: `manageBeesStorage` now ignores caller climate, writes no apiary
state and returns `revaluedLots: 0`, and `apiarySaleBlocked` reads the per-entry
withdrawal clock and persisted residue flag. One previous Medium (storage
climate readout) is **partially resolved**; two previous Lows (crystallization
step, no storage structure) are **still present**.

The remaining picture is not readiness, though. 24 new findings, including
**2 Critical**: on an apiary-only farm `sell_product` is hidden
(`availableToolsForState` is livestock-only), and even when exposed it refuses a
harvested honey lot as untraceable (`harvestApiaryHoney` stamps no origin). Two
new **High** findings distort the storage grade itself: `storageDays` is a
calendar counter never reset at harvest, and the first Night's moisture/purity
defaults are frozen for the season. Storage economics are also not
settlement-backed: the carryover charge repeats per call with no once key, and
the oversupply discount is never persisted on a lot.

Counts: 3 resolved, 1 partially resolved, 2 still present, 24 new
(2 Critical, 2 High, 11 Medium, 9 Low).

Note: the prompt's "Remaining high-priority caveat" (storage tool regrades from
caller climate and broadcasts one climate; food-safety holds read a nonexistent
field) does **not** reproduce on current source - see the prompt-note
verification in [findings-and-fixes.md](findings-and-fixes.md).

## Key sources

`src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#dryStorageSuitability`,
`#apiaryStorageQuality`, `#advanceHoneyStorage`, `#harvestCapacity`,
`#HONEY_EXTRACTION_KG_PER_WORKER_DAY`;
`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`;
`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`;
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
`src/farmbench/engine/weather.ts#relativeHumidityForDay`;
`src/farmbench/engine/food-safety.ts#apiarySaleBlocked`,
`#traceabilityComplete`;
`src/farmbench/tools/registry.ts#availableToolsForState`;
`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`;
`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`;
`lat.md/livestock.md#Apiary`.
