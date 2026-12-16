# weed seedbank - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and state
All gates pass. Seedbank is a persisted 0..1 field scalar validated by
`src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` and exposed
through `get_field_status`.

## Stage 2 - Dynamics and live callers
All gates pass. `src/farmbench/engine/soil.ts#advanceWeedSeedbank` has a Night
caller in `src/farmbench/engine/agronomy.ts` and mutates persisted soil state.

## Stage 3 - Advisory separation
All gates pass. `#projectWeedSeedbank` is consumed only by status/advisory readers
(`src/farmbench/engine/observe-alerts.ts`, `src/farmbench/tools/registry/observability.ts`);
it writes no seedbank and posts no settlement. Finding WS-01 (by design): report
the boundary, do not credit it as settlement.

## Stage 4 - Control decision and economics
All gates pass. `weedToolDecision` selects a legal tool from stage/row-crop state;
`weedPassChargeCents` charges the published cost through a real work order and
`weedChargeOrderTag` dedupes.

## Stage 5 - Cross-season persistence
All gates pass. The seedbank survives tick, phase and year boundaries; resistance
and carryover persist beside it.

## Stage 6 - Observation and alerts
All gates pass. `weedStageFromSeedbank`, `weedManagementAlerts` and the scouting
ladder disclose state, thresholds and the next enabling tool.

## Stage 7 - Failure modes and recovery
All gates pass. Out-of-stage tool, over-large weed, non-row-crop hoe, insufficient
cash, blocked label and duplicate application each refuse specifically.

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed weed year executed; the
multi-season projection is advisory only.
