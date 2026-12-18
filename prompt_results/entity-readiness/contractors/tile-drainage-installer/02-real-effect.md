# Stage 2 — What the hire actually does versus what it only records

**Question:** does a `tiling` hire change persisted drainage/trafficability state through a real field operation, rather than charging for a booking with a claimed benefit?

**Verdict: Pass on substance (the drainage effect is real and persisted); the recorded operation and the effect mechanism diverge (Low, TDI-L8).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Immediate hire installs tile | `hire-contractor.ts` `service === 'tiling'` branch calls `src/farmbench/engine/coop-system.ts#contractorTileInstallEffect` → `src/farmbench/engine/tile-drainage.ts#installTile` | source-verified | Pass |
| Booked hire installs tile at settlement | `coop-system.ts#contractorBookingFieldEffect` (`service === 'tiling'` → `contractorTileInstallEffect(...)?.state`) called by `#settleDueContractorBookings` | source-verified | Pass |
| The effect is persisted, not a label | `installTile` returns `{ ...field, tileInstalled: true, tile: { ...system } }` written to `state.fields`; no caller label is read | source-verified | Pass |
| Drainage changes soil water | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` → `tileDrainageForSoilWater` → `src/farmbench/engine/soil.ts#updateSoilWithFlux` (tile floor at `wilting + 0.6·(FC − WP)`) | source-verified | Pass |
| Drainage changes yield conditions | `src/farmbench/engine/agronomy.ts` line 1823 `drainedWaterloggingFactor(wfps, field.drainage, ...)` into `physicalQuality` | source-verified | Pass |
| Drainage reopens trafficability | `agronomy.ts` line 1461 `tileReopensField(...)`; `tile-drainage.ts#drainageTrafficabilityGain` | source-verified | Pass |
| The booked `till` operation settles through `applyFieldOperationCompletion` | `hire-contractor.ts` line 1208 calls it only in the `operation === 'till'` branch; the `service === 'tiling'` branch (line 1170) returns before it. `coop-system.ts#contractorBookingFieldEffect` tiling branch calls `contractorTileInstallEffect` only | source-verified | **Fail (mechanism drift) — TDI-L8** |
| Booked tiling records a work order | none: `settleDueContractorBookings` removes the scheduled item and posts a notice; it does not append a `WorkOrderState` | source-verified | **Fail (record drift) — TDI-L8** |
| Charging a tiling hire with no soil-water change is impossible | `contractorTileInstallEffect` returns `null` for an already-tiled or frozen field, and both callers fall through to the charge (`?.state ?? state`, `installed` false → `contractor_expense`) | source-verified | **Fail — TDI-H1** |

## Full trace

**Immediate path (`hire_contractor`, no `startDay`/`bookOnly`).**
1. `hire-contractor.ts#invoke` resolves service/field, refuses unknown service (`UNKNOWN_SERVICE`), unknown field (`UNKNOWN_FIELD`), energy-site field, tiling already-installed (`VALIDATION_ERROR`, "field is already tiled"), frozen ground (`VALIDATION_ERROR`, "frozen ground cannot be trenched"), non-integer/oversize acres.
2. `bookContractor(...)` checks the seeded pool with `crewDays = max(1, ceil(acres/10))`.
3. `tilingRatePerAcre` prices the pass from `contractorWeekQuote` + `contractorAdjustedRemainingPct` + `contractorRate`.
4. `contractorTileInstallEffect(next, field.id, acres)` writes `installTile(...)`; the returned `costCents` (catalog 95,000¢/acre) is discarded and the returned `relief` is echoed in the result.
5. `postLedgerEntry` debits `structures` (because `tileInstalled`) and credits `cash` for `ratePerAcre × field.acres`; a completed `till` work order with `machineId: null`, `operatorId: null` is appended; `adjustReputation(+2)` is applied.
6. No machine wear, fuel or operator hours are consumed (verified: the result reports `fuelCents: 0`, `wearHours: 0`, `machineId: null`, and the labour hour map explicitly skips `operatorId === 'CONTRACTOR'` in `src/farmbench/engine/labor-system.ts`).

**Booked path (`startDay`/`bookOnly`).**
1. The booking persists as a `contractor_booking` scheduled item with `contractorSpec {service, fieldId, weekIndex, crewDays, acres, startDay, endDay, ratePerAcreCents}`, `amountCents` = locked cost, `quantity` = crew days, `effectKind: 'field_effect'`.
2. Scoring treats the locked cost as an obligation from booking time (`src/farmbench/engine/scoring.ts#outstandingObligationsCents`).
3. On the due Night, `settleDueContractorBookings` (called from `src/farmbench/engine/labor-system.ts#runNightDomainPasses`) removes the item, installs tile if possible, posts the ledger entry and applies standing.

**Where the recorded `till` order goes.** `applyFieldOperationCompletion` handles residue, compaction, weed seedbank, failed-stand clearing, lime incorporation and plough flags for a real tillage pass. Tiling never reaches it, so none of those tillage effects are applied by a tiling hire (arguably correct), but the order that *is* recorded carries `operation: 'till'` with no `effectData`, and the booked path records no order at all. The only downstream reader that acts on the `till` label is `src/farmbench/engine/community.ts#causalComplaintSignals` (see TDI-L7).

## Stage findings

- **TDI-H1** (settlement can charge with no effect) and **TDI-L8** (no `applyFieldOperationCompletion`, no booked work order) are detailed in `findings-and-fixes.md`.
- The drainage effect itself is real: `tileDrainageForSoilWater` is the sole writer of tile drainage into soil water, and it is consumed every agronomy tick, not just displayed.
