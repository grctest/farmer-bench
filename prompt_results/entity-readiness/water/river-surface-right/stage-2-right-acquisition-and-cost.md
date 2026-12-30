# Stage 2 — Right acquisition and cost

## Result

**Partially functional.** Price is handler-derived and non-forgeable, but the expiry boundary gives
a one-year purchase two crop years of usable allocation (RS-04), and the purchase does not require
an irrigable parcel (RS-05).

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Right id | `engine/water-rights.ts#permitId` | pass | `WR-${fieldId}` (surface); `WELL-${fieldId}` (well) |
| Acquire | `engine/water-rights.ts#acquireWaterRight` | pass | writes `annualLimitMl = source.annualLimitMl`, `usedMl = min(prior, limit)`, `priorityYear = year`, `expiresYearIndex = yearIndex + max(1, years)`; rebuilds `WELL-<id>` with `capacityLpm = capacityLpm ?? source.maxFlowLpm`, `pumpEfficiency = 0.65`, `energyKwhPerMl = source.energyKwhPerMl` |
| Price | `tools/registry/water.ts#waterToolEntries` (`buy_water_right`) | pass | `round(annual_limit_ml×2500×years + max_flow_lpm×100×years + field.acres×1000)`; 80 ML / 420 LPM / 40 ac / 1 yr = **282,000 ¢** |
| Step-up guard | same | pass | `MAX_WATER_RIGHT_YEARS = 10`; non-safe-integer or `<= 0` cost refuses `VALIDATION_ERROR`; `INSUFFICIENT_FUNDS` names `borrow_operating_line` |
| Caller-forged limit | `acquireWaterRight` args | pass | `annualLimitMl` comes only from the catalog row; caller `acres` is echoed in `ignoredArgs` and never priced; `energyCostCentsPerKwh` is echoed |
| Caller-forged term | same | pass | `years` is clamped to `1..10`; the expiry is derived as `year + max(1, years)`; the price multiplies `years` so a longer term costs more |
| Cash / ledger | `engine/ledger.ts#postLedgerEntry` | pass | one balanced entry, `land` debit 282,000 / `cash` credit 282,000; `finance.cashCents` decremented by `costCents` once |
| Catalog tariff persistence | `buy_water_right` | pass | writes `energyCostCentsPerKwh: 11` onto the right after `acquireWaterRight`; settlement prefers that over the `surface → 11` fallback |
| Drought-unavailable purchase | `buy_water_right` | pass | `waterSourceDailyCapacityLpm <= 0` refuses `VALIDATION_ERROR` with `rejectionCode: SOURCE_UNAVAILABLE_DROUGHT` |
| Capacity regression | `parityWellCapacityLpm` | partial | regression only refuses when the caller passes `allowCapacityRegression === false` (see sibling DV-02) |
| Expiry boundary | `ensureFieldWater` (`expiresYearIndex < yearIndex`) | **fail** | a right bought in year 0 with `years: 1` gets `expiresYearIndex = 1` and stays usable through year 1 (RS-04) |
| Parcel gate on purchase | `parcelSupportsIrrigation` | **fail** | not consulted by `buy_water_right`; `hill_quarter_160` (`features: []`) can buy and irrigate a surface right at uniformity 100 % (RS-05) |

## End-to-end trace

```
buy_water_right(sourceId='river_surface_right', fieldId='F-...', years=1)
  → waterSourceById(catalog, sourceId)
  → costCents = 80*2500*1 + 420*100*1 + 40*1000 = 282000
  → waterSourceDroughtAvailability(source, severity) != 0
  → capacityLpm = round(waterSourceReliableFlowLpm(source, 0.75)) = 315
  → acquireWaterRight(state.water, field, sourceToEngine(source), year, 1, day, 315)
       → right { id: WR-F..., sourceType: 'surface', annualLimitMl: 80,
                 usedMl: min(prior, 80), priorityYear: year, expiresYearIndex: year+1 }
       → well  { id: WELL-F..., capacityLpm: 315, pumpEfficiency: 0.65,
                 energyKwhPerMl: 0.9, condition: 100 }
  → rightWithTariff.energyCostCentsPerKwh = 11
  → postLedgerEntry(land debit / cash credit 282000); finance.cashCents -= 282000
```

## Economics-derived note

- 1-year right (40 ac): 282,000 ¢; NAV residual `waterRightCapitalCents` = 40 ac × 1,000 ¢ =
  **40,000 ¢** → an immediate ~242,000 ¢ NAV write-down on purchase.
- Energy: `irrigationEnergyKwh` = ML × 0.9 / 0.65 = 1.3846 kWh/ML; at 11 ¢/kWh = 15.23 ¢/ML.
  A full 80 ML season ≈ 1,219 ¢ (vs. the catalog `waterSourceCostCents` ideal of 792 ¢).
- Winterisation: 6,000 ¢. Skipping it and meeting a freeze: 65,000 ¢ + 21 days out of service.
- Break-even at the 460 ¢/bu corn base price: ~282,000 / 460 ≈ **613 bu** over 40 ac, i.e. ~15.3 bu/ac.
  Source-derived arithmetic only. RS-04 halves this per-ML cost because the right survives a second year.

## Findings referenced

- RS-04 (High) — 1-year purchase yields two crop years.
- RS-05 (Medium) — purchase does not require an irrigable parcel.
