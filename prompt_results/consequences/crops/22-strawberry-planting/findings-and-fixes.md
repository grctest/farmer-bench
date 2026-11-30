# Findings and fixes (strawberry)

## Open findings

### S-ST-01 — Medium: winter-injury exposure has no reachable writer

Finding: `strawberry` owns a hardiness entry (-1 C, provisional), the block owns a
persisted `frostInjuryPct` stamp consumed by the factor with a paid prune recovery
and a frost alert, but no public tool or Night/scheduler caller writes the stamp,
and `frostHarvestGateForField` reads only annual `cropStand`, so a pure block field
is always ungated. A freeze over a strawberry block changes no persisted state.

Exact file/symbol: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`
(strawberry entry present); `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury`
(no caller outside its module); `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`
(`cropStand`-only read); `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`
frost-drag term and `#pruneBlock` recovery patch (implemented but untriggered).

Caller chain: none — searched tools, scheduler, and Night paths contain no writer.
Persisted before/after: no change on exposure. Ledger/NAV effect: none.

Fix: add a block-level frost gate caller that reads `FROST_CROP_HARDINESS_C` for the
block crop id and writes `recordBlockWinterInjury` from weather/Night, or document
deliberate immunity with a caller that reads the table. Keep the prune recovery.

Positive regression: expose a block below -1 C after the fix; verify injury stamp,
factor drag, frost alert naming `prune_perennial_block`, and single prune recovery
posting clearing the stamp.

Negative regression: keep a block above hardiness; verify no stamp, no alert, no
ledger movement, factor unchanged.

### S-ST-02 — Medium: no block disease or stand-loss state; only the successor map entry exists

Finding: strawberry maps to the `orchard_replant` host group, so successor annual
crops price replant pressure, but `perennial-blocks.ts` carries no disease or
stand-decline field and no block-to-block, decline, or block-to-factor coupling
exists. Moving disease between blocks or losing a stand changes nothing.

Exact file/symbol: `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`
(strawberry entry present); `src/farmbench/engine/perennial-blocks.ts` (absent
disease/stand seam); `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`
(no block caller).

Fix: add a persisted block health/stand field consumed by `perennialBlockFactor`
with an alert and a priced removal/replant exit, or document deliberate exclusion.

Positive regression: carry disease into a successor after the fix; verify pressure,
factor effect, and an enabling-tool alert.

Negative regression: clean succession today; verify host-group pressure prices only
the annual successor and block factors stay unchanged.

### S-ST-03 — Low: no cold-chain or holding-time seam for harvested fruit

Finding: provisional lots carry quantity, grade, value, and haircut tags but no
cooler or time fields; `sellPerennialFruitLot` settles at haircut book value
regardless of holding delay. Held fruit never loses value. The engine comment
documents instant sale as the design.

Exact file/symbol: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`
(book-value settlement, no cooler read); `InventoryLotState` provisional extension
(no time/temperature fields).

Fix: add a persisted holding-time/cooler seam consumed at sale (downgrade or
spoilage write-down with an enabling alert), or keep instant sale as the documented
and disclosed design.

Positive regression: hold a lot warm past the threshold after the fix; verify
downgrade posts once with an alert beforehand.

Negative regression: prompt cooled sale today; verify full haircut value with one
posting.

## Resolved since prior audit

Prior F-C1 (no frost/winter injury state): substantially resolved. The strawberry
hardiness entry, provisional disclosure, `frostInjuryPct` stamp, factor drag, frost
alert, and prune recovery now exist. Residual reachability gap remains as new
S-ST-01 above.

Prior F-C2 (no disease or stand-decline state): narrowed. The `orchard_replant`
host-group entry now exists. Residual block-state gap remains as new S-ST-02 above.

Prior F-C3 (no cold-chain seam): still open as S-ST-03 above; instant sale is the
documented design. Severity Low.

Prior F-C4 (no buyer refusal or disposal path): resolved by
`src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`,
`#FRUIT_QUALITY_REFUSAL_CODE`, `#disposePerennialFruitLot`, and
`#FRUIT_DISPOSAL_COST_CENTS` alongside lien, invalid-sale, and flower bunch-only
guards.

Prior F-C5 (skipped harvest carries no marker): resolved by
`src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` with harvest-time
backfill, biennial exclusion, and the `perennial:harvest:<fieldId>` alert.

Prior F-C6 (`blockStructureId` private): resolved. The helper is now exported
from `src/farmbench/engine/perennial-blocks.ts#blockStructureId`.

## Verified as current (not findings)

One-year bearing gate: `src/farmbench/engine/perennial-blocks.ts#harvestBlock`
rejects juveniles with `NOT_BEARING` and permits age-1 strawberry harvest; bearing
ages are per-profile so strawberry accelerates no other profile. Penalties: x0.85
unpruned, overload `1-min(0.25,(load-75)x0.005)`, biennial 0.05 on last-above-mean
over non-advisory non-skipped history with n at least 2, clamp 0.6-1.2.
Advisory `recordBlockYield` entries never consume the real harvest slot or pollute
the biennial mean. Provisional haircut from `SOURCE_REGISTER` tolerance via
`findSource` (fallback 50) with tags carried harvest-to-sale and unhaircut value
disclosed but never payable: `FAST_BEARING_PERENNIAL_PROVISIONAL`,
`fastBearingProvisionalHaircutPct`, `src/farmbench/catalog/source-register.ts#findSource`.
Identity: `isPerennialCropId`, absent from `CROP_IDS`; `plant_crop` with
strawberry has no path. Second harvest, lot relabel, caller-price, and sale-past-lien
attempts all reject without minting. Removal salvages worn structure resale only
(`salvageBasis: structure-resale`). Owner-hour cap 4/2/2/3/2 with
`OWNER_HOURS_EXCEEDED` and `end_day` recovery. Duplicate care/harvest/sale/removal
and replay post exactly once.
