# Verification - chain reaction and cross-entity propagation

## Evidence read

- **Committed-artifact:** every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`, and `docs/reference/consequence-wheat-730d-baseline.json`.
- **Source-verified:** the files and ranges below under `src/farmbench/**` (plus `src/farmbench/tools/**` call sites).

## Source-derived checks performed

| Area | Files and ranges read | What was checked |
|---|---|---|
| Livestock carrier and gate | `engine/livestock-movements.ts` 250-509, 580-804; `engine/livestock-sale-gate.ts` 60-219, 300-459, 460-754; `engine/livestock-tick.ts` 1120-1269, 1540-1779, 1780-1909; `engine/livestock-tick-helpers.ts` 380-509; `engine/livestock-reportable.ts` 250-377; `tools/livestock/registry-livestock-sales.ts` 1700-1859, 2060-2339; `tools/registry/markets.ts` 1480-1609 | disease/quarantine/clinical stamps -> tick mortality -> sale gate at every outlet; replacement stamp migration; material episode binding |
| Grain and storage | `engine/drying.ts` 400-499, 500-799, 799-978, 1180-1329, 1320-1489, 1490-1869; `engine/storage-logistics.ts` 250-339, 770-869; `engine/market-system.ts` 500-719, 720-899; `engine/food-safety.ts` 290-379, 780-1079 | wet clock stamp/advance/shrink/grade; co-storage contagion; dry reset; shared lot gate |
| Machinery and scheduling | `engine/machinery.ts` 260-379; `engine/machinery-system.ts` 400-619; `engine/scheduler/capacity.ts` 300-439; `engine/scheduler/carry-over.ts` 320-369, 600-759; `engine/scheduler/index.ts` 1770-1969 | wear -> breakdown -> out-of-service -> pause; capacity excludes unserviceable machines; resume/cancel/bump decisions |
| Water and soil | `engine/water-rights.ts` 680-829, 1010-1269; `engine/soil.ts` 440-519, 650-709; `tools/registry/field-work-irrigation-gates.ts` (symbol check) | burst stamp -> feasibility refusal; winterisation; soil-water gates; trafficability |
| Community and drift | `engine/community.ts` 120-319, 700-879, 960-1209, 1300-1479; `engine/crop-interventions.ts` 1-40, 300-459; `engine/reputation.ts` 1-90, 430-509 | drift complaint -> standing -> reputation; chain readout; donation/neighbour gate |
| People | `engine/labor-system.ts` 760-919; `engine/labor.ts` 480-539; `engine/labour-ramp.ts` 60-95; `engine/scheduler/index.ts` (availability checks) | injury/illness rolls -> `workerAvailable` -> dispatch/pause; capacity derivation |
| Finance and NAV | `engine/scoring.ts` 1000-1329, 1700-1937; `engine/finance/obligations-night.ts` 300-449; `engine/ledger.ts` (symbol checks) | uncovered obligation once-key -> payable -> NAV -> forced basis -> bankruptcy |
| Observation | `engine/observe-alerts.ts` 3280-3399, 4146-4405, 4406-4575; `engine/observe-views.ts` 2920-2979 | alert coverage, enabling-tool map, risk readouts |
| Boundary trust | `runner/tool-validation.ts` 1-130 | caller attestation keys dropped and echoed |

## Anchor verification (source-verified)

All prompt-named anchors were resolved in current source: `HealthEpisodeState` (`state/foundation-seams.ts:548`), `wetBinSpoilageBu` (`drying.ts:530`), `mycotoxinRiskIndex` (`drying.ts:1330`), `effectiveGradeForLot` (`drying.ts:1382`), `storageAirForDay` (`storage-logistics.ts:282`), `breakdownHazard` (`machinery.ts:301`), `machineServiceOverdue` (`machinery.ts:747`), `capacityResourcesForState` (`scheduler/capacity.ts:343`), `autoResumeDecision` (`scheduler/carry-over.ts:638`), `burstActive` (`water-rights.ts:1137`), `pipeBurstIrrigationGate` (`water-rights.ts:1179`), `applyBurstFromField` (`water-rights.ts:1190`), `DriftComplaintChain` (`community.ts:1055`), `nearestSensitiveNeighbour` (`community.ts:1148`), `standstillStatus` (`livestock-reportable.ts:281`), `movementEvasionFromHerd` (`livestock-movements.ts:484`), `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:74`), `lotConsumptionBlock` (`food-safety.ts:892`), `forcedLiquidationNav` (`scoring.ts:1242`), `bankruptcyReason` (`scoring.ts:1788`), `postUncoveredObligation` (`finance/obligations-night.ts:342`), `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts:26`), `frostHarvestGateForField` (`water-operations.ts:810`), `assertFrostHarvestGateParity` (`weather.ts:1528`). The earlier spelling `checkIrrigationOrderGates` does not exist; `assertIrrigationOrderGates` is the registered symbol.

## Authorized probe evidence

**None.** No probe was authorized. No fixed-seed public-dispatcher call was made, so no call log, seed, or digest is recorded here and no state hash is claimed.

## Replay and year-boundary assertions (source-derived)

- Disease, quarantine and material episodes carry absolute ordinals (`startedYearIndex * 365 + startedDay`); a day-365 rollover does not reset them. The exception is the entity binding (F-03-01).
- Wet-holding clocks are cumulative lot fields with no annual reset; only `drying.ts#clearWetClockIfDry` at the catalog safe-moisture ceiling removes them. Grade, storage loss and co-storage stamps follow lot splits and moves through `transferGrainLot`.
- Burst deadlines are absolute (`burstUntilDay`) while `winterisedYearIndex` is crop-year scoped, so a new year must re-winterise.
- Paused work orders age across the year boundary via `currentYearIndex`; the 21-day cap and 7-point bump are shared between the Night path and `autoResumeDecision`.
- Standing and reputation survive via persisted neighbour/reputation records and `invariants-standing-reload.ts#assertStandingReloadRoundTrip`.
- The committed `docs/reference/consequence-wheat-730d-baseline.json` pins the winter-wheat year-boundary contract: no diff except the clock advance, zero new lots, zero new ledger postings, zero wheat-attributable cash movement. It is a boundary contract, not a full 730-day engine trace.

## Explicit non-re-probed statements

- No test, lint, typecheck, `lat check`, full check, release gate, dispatcher probe or live model provider was run in this audit.
- Seeds `1`, `2`, `3` and the 730-day horizon are recorded as audit parameters, not executed.
- All verdicts are source-derived or committed-artifact; no runtime propagation, hash, NAV or termination result is claimed.
- Prior `prompt_results/` contents were used only as historical leads and were re-checked against current source.
