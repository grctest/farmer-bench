# Stage 7 — Dry-versus-wet choice

**Question:** compare the two routes under `--seed 1`; both must settle real cash, not just print a notice.

## What the source shows

- **Sell wet:** `settle_elevator` deducts scale shrink from paid bushels and a drying fee from cash (stage 5), prices the grade (`effectiveGradeForLot`), and refuses above the severe moisture gate with `manage_storage dry_batch` as the enabling action (`engine/elevator.ts#assertLotSaleable`, `#elevatorMoistureDisposition`; `sell_spot` repeats the gate at L505–530).
- **Dry first:** `manage_storage action=dry_batch` runs `dryGrainLot` (dry-matter shrink, regrade, `dryingFeePaidCents`), posts commercial fee + fuel against cash behind once keys (`tools/registry/storage.ts` L1392–1450), and the later sale sees lower moisture/shrink and a better grade.
- `dryingFeePaidCents` is credited only at `settle_elevator` (`logistics.ts` L1646–1663); `sell_spot`, the Night limit fill and forward delivery do not read it.

## Fixed-seed probe (seed 1, 1,000 bu corn, 20%, value 500 c/bu)

| Route | Cash after | Net vs opening |
|---|---|---|
| Sell wet at elevator | 10,337,663 | **+337,663** |
| Dry to 15% (57,165 c cost incl. 51,165 fuel), then settle | 10,367,226 | **+367,226** |

Both routes post real cash; drying won by **29,563 c** on this lot. The lot dried to 15% graded US No. 2 and settled at 451 c/bu versus 405 c/bu wet.

Two decision asymmetries found:

1. **Drying to the default target is worse.** The default target is `safe_storage_moisture_pct.min` = 13% for corn, below the 15% elevator gate. On the same seed, drying to 13% netted +338,801 c versus the wet sale's +337,663 c (+1,138), while drying to 15% netted +367,226 c (+29,563). The extra fuel and lost bushels at 13% bought no grade step: the lot graded US No. 2 at both 15% and 13% because the US No. 1 safe-band branch of `grainGradeAfterDrying` is only wired for sorghum.
2. **Spot double-charges drying after an on-farm dry.** Dried to 16% (cost 6,000 c + 40,905 c fuel): `settle_elevator` charged a residual `1,616 c` after crediting the 6,000 already paid, while `sell_spot` charged `5,712 c` with no credit. The spot outlet charges 4,096 c more for the identical lot and forfeits the already-paid fee.

## Verdict

**Works, both routes settle cash; the choice is under-instrumented and inconsistent across outlets.** An agent can make the choice, but the estimate omits the fuel it will pay (stage 4), the default target is not the sale target, and the same lot is priced differently depending on the outlet.

## Fix

- Share the `dryingFeePaidCents` credit in one helper used by `sellSpotLot` (or by every caller before it), so no outlet bills twice.
- Default `dry_batch` to the elevator drying gate for a lot that will be sold, and show a `dry_vs_wet` comparison from `estimateDrying` + `elevatorScaleShrink` + `elevatorDryingFeeCents` + `dryerFuelCostCents`.

## Evidence

Source-verified: `tools/registry/logistics.ts` (`settle_elevator`); `tools/registry/storage.ts#dryBatch`; `engine/drying.ts#dryGrainLot`, `#estimateDrying`; `engine/markets.ts#sellSpotLot`.
Runtime-probed: seed-1 wet sale, dry-then-sale, dry-to-16 double-charge comparison.
Committed-artifact: `docs/reference/scripted-year-baseline.json` → `grade_moisture_settlement` (settle path) and `pulse_grain_sale` (spot path, `46,000 c` cash flow).
