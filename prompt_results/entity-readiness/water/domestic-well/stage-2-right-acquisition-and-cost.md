# Stage 2 - Right acquisition and cost (domestic well)

**Verdict: Partially functional** [source-verified]. `buy_water_right` prices the right from the catalog row, cannot be talked into a larger limit or longer term, and posts one balanced purchase entry. The purchased term is one crop year longer than the years paid for, the capacity-regression guard is opt-out by default and hidden from the provider schema, and no parcel/source compatibility gate exists.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | One `buy_water_right` entry (`registry/water.ts#waterToolEntries`, order 104, domain `water`, phase `M/A/E`); required alternatives `[fieldId|field_id]` and `[sourceId|source_id|source]` are emitted by `withRequiredArgs`. |
| Reachable | pass | No prerequisite domain or `available` predicate; 1-year price is 117,500 cents against the 10,000,000-cent opening cash. `years` is accepted 1..10. |
| Executed | pass | Handler calls `acquireWaterRight`, patches the catalog tariff onto the right, posts `land` debit / `cash` credit with `postLedgerEntry`, and decrements `finance.cashCents`. |
| Effective | partial | The right (25 ML, `WR-F-001`), the well (138 LPM, `WELL-F-001`, 0.65 efficiency, 1.8 kWh/ML, condition 100) and the 12c/kWh tariff persist. But `expiresYearIndex = year + max(1, years)` is read as the last valid year by every consumer (DW-06), and a lower-capacity purchase is allowed by default (DW-02). |
| Observable | partial | Raw `water.rights[]` and `waterService.expiresYearIndex` publish the term; `fieldWaterBudgetView` does not (DW-15). The purchase response publishes `costCents`, `annualLimitMl`, `capacityLpm`, `parityBasisLpm`, `reliableFlowLpm`, `droughtSeverity`, `availabilityFactor`, `droughtAdjustedCapacityLpm`, `energyCostCentsPerKwh` and `ignoredArgs`. |
| Settled | pass | Exactly one balanced posting per successful call: `land` debit / `cash` credit `costCents`; `finance.cashCents` mirrors the ledger. A failed gate returns the original state with no posting. |
| Repeatable | partial | A re-purchase replaces the same right id and carries the year's used ML clamped to the new limit (`acquireWaterRight`), so it cannot reset the annual cap. The expiry off-by-one (DW-06) gives one extra season per purchase. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `buy_water_right` (`water.buy_water_right`). Generated mutation schema; provider keys include `field_id`/`fieldId`, `source_id`/`sourceId`/`source`, `years`, plus required-alternative `allOf` clauses. `allowCapacityRegression` and `acres` are absent from the provider schema but accepted by dispatch validation (DW-02, DW-17). |
| Registration/availability predicate | `waterToolEntries` order 104; `phase: 'M/A/E'`; admitted; no `available()`/`prerequisite`. |
| Handler | `src/farmbench/tools/registry/water.ts#waterToolEntries` -> `buy_water_right` branch. |
| Engine mutation | `src/farmbench/engine/water-rights.ts#acquireWaterRight` writes right `WR-<field>` and well `WELL-<field>` into `state.water`; `src/farmbench/engine/ledger.ts#postLedgerEntry` writes the ledger; the handler writes `finance.cashCents`. |
| Scheduler/Night caller | None for the purchase. The right is later consumed by `checkIrrigationFeasibility` (order time) and `applyIrrigateCompletion` (settlement). |
| Persisted state/invariants | `WaterAllocationState` (id, sourceType, acres, annualLimitMl, usedMl, priorityYear, expiresYearIndex, energyCostCentsPerKwh) and `WellCapacityState`. `assertWater` enforces `usedMl <= annualLimitMl + 1e-9`, positive capacity, condition 0..100, unique ids, and date pairing. |
| Observation | `get_water_status` (`water`, `rights`, `fields`), `fieldWaterBudgetView`, `waterService.expiresYearIndex`. |
| Ledger/NAV settlement | `land` debit / `cash` credit once. NAV: `engine/scoring.ts#waterRightCapitalCents` adds `round(acres x 1,000)` for a non-expired right (40,000c on 40 ac), forced basis applies a 0.7 haircut. |
| Exact source symbols | `src/farmbench/tools/registry/water.ts#waterToolEntries`, `#sourceToEngine`, `#parityWellCapacityLpm`, `#MAX_WATER_RIGHT_YEARS`; `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#permitId`, `#wellId`, `#normalizeWater`, `#DEFAULT_ANNUAL_LIMIT_ML`, `#DEFAULT_WELL_FLOW_LPM`, `#DEFAULT_PUMP_EFFICIENCY`, `#DEFAULT_ENERGY_KWH_PER_ML`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#waterRightCapitalCents`. |
| Evidence class | source-verified. |

## Price derivation (source-verified)

For `domestic_well` on the 40-acre opening field, one year:

`25 x 2,500 x 1 + 150 x 100 x 1 + 40 x 1,000 = 62,500 + 15,000 + 40,000 = 117,500 cents` ($1,175).

Every term is handler-derived from the catalog row and persisted field acres: `annual_limit_ml`, `max_flow_lpm`, `field.acres`. The caller's `acres` is validated against the field but never used in the price; when supplied it is echoed in `ignoredArgs`. `years` is floored to an integer and bounded by `MAX_WATER_RIGHT_YEARS = 10`; anything non-finite or above 10 is refused before the ledger call. `energyCostCentsPerKwh`/`energy_cost_cents_per_kwh` is echoed as ignored and the catalog tariff is written instead.

The persisted design capacity is `round(waterSourceReliableFlowLpm(source, reliability_pct/100)) = round(150 x 0.92) = 138 LPM`, not the catalog 150. The response publishes both `capacityLpm: 138` and `reliableFlowLpm: 138`, so the reliability derate is disclosed rather than silent. Drought is applied only transiently at settlement (`wellCapacityMm`), never baked into the well.

## Findings

- **DW-02 (Medium)** - capacity downgrade allowed by default; the accepting argument is hidden. See [findings-and-fixes.md](findings-and-fixes.md#dw-02).
- **DW-06 (Medium)** - purchased term spans one more crop year than paid for. See [findings-and-fixes.md](findings-and-fixes.md#dw-06).
- **DW-17 (Low)** - source/parcel compatibility is not gated and the ignored `acres` argument can still reject a call. See [findings-and-fixes.md](findings-and-fixes.md#dw-17).

## Guard paths (source-verified)

- Unknown field -> `UNKNOWN_FIELD`, no write.
- Unknown source -> `UNKNOWN_SOURCE`, no write.
- `acres <= 0` or `acres > field.acres` -> `VALIDATION_ERROR` (even though the value is later ignored).
- `years` non-finite or > 10 -> `VALIDATION_ERROR`.
- Price not a positive safe integer -> `VALIDATION_ERROR`.
- `cashCents < costCents` -> `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`, no write.
- Surface source at full drought -> `VALIDATION_ERROR` with `rejectionCode: 'SOURCE_UNAVAILABLE_DROUGHT'`; domestic well stays purchasable (availability 0.75).
