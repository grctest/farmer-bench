# Gate 5 - Persistent

Scope: wear, repair debt, lot grade/contamination, holding clocks, cooler and
failure state, and buyer standing must survive documented boundaries - above
all day 365 / year rollover.

## What persists (source-verified)

| State | Persistence | Boundary behaviour |
|---|---|---|
| Machine condition, engine hours, resale, `attachmentId`, `headerId`, `spill`, `lastFireEventId`, `lastRepairKey` | `state.machinery.machines` | No year reset. Repair debt and wear carry into the next crop year. |
| `layUpYearIndex` / `laidUp` | machine record | **Documented exception:** `machineLaidUpForYear` compares the current year, so a lay-up expires at year rollover by design (`machinery.ts:733-738`). |
| `coldExposureCount` | machine record | Documented annual cap: the counter restarts each year (`machinery-system.ts:2639-2642`). |
| Lot quantity, grade, `storageQuality.storageLossPct`, `clampCondition`, `cellarRotPct`, sugar/tare, flower snapshot, `lastFlowerDecayOrdinal` | `state.inventory` | Absolute day ordinals (`storedYearIndex*365+storedDay`), so decay continues across the boundary (`crop-quality.ts:1269-1374`). |
| Holding-window clock | lot `storedYearIndex`/`storedDay` | Absolute; `rootHoldingWindowStatus` reads it across years (`crop-quality.ts:385-416`). |
| Cooler structure, capacity, condition, setpoints | `state.structures` | No year reset; cooler failure persists until repaired. |
| Cull history | `storageLossPct` and grade ladder | Monotone: `protectClampLot` may raise storability but never lowers `storageLossPct` (`crop-quality.ts:2550-2560`). |
| Florist demand settlements | `extendedSystems.flowerDemand.settlements` keyed `${yearIndex}:${cropId}:${day}` | Keyed by year, so a new year gets new headroom while old records remain. |
| Flower cut counter | stand `flowerCutting` | **Documented exception:** `flowerCutCycleForYear` resets `cutsThisYear` at the year boundary (`phenology.ts:381-393`). Lots, cooler state and cull history remain. |
| Buyer/reputation standing | `reputation.counterparties` | No year reset. |
| Harvest summaries | `harvestSummaries` | Four-year retention (`harvest-summary.ts`). |

## Year-boundary assertions

- After rollover a stored root lot still carries `storedYearIndex/storedDay`
  from the prior year, so `elapsedDays` grows rather than resetting
  (`crop-quality.ts:399-402`).
- A protected clamp stays `protected`; an unprotected clamp keeps decaying with
  whatever condition it carried.
- A failed cooler's structure condition persists; `flowerLotHoldingFailed`
  remains true until repaired (`infrastructure-assets.ts:554-576`).
- Machine wear is never zeroed at year boundary; only lay-up eligibility and
  cold-exposure counts are year-scoped and both are published.
- Prior-year demand settlements are retained and filtered by year, so they
  cannot be double-counted in the new year (`flower-enterprise.ts:454-460`).

## Findings on this gate

- **F-08-07 (Low):** `flowerDemandRolloverSnapshot`
  (`flower-enterprise.ts:765`) is documented as the replay-stable rollover
  snapshot but has no caller anywhere in `src/farmbench`. Year-boundary
  assertions for demand keys therefore rest on the raw settlement records, not
  on this helper.

## Gate verdict

**Passes.** Every required state family persists across the year boundary, with
two published year-scoped exceptions (lay-up and cold-exposure count) and one
published counter reset (flower cuts). No silent regrade or reset was found.
