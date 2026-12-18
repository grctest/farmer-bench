# Gate 9 - Settled and durable

**Verdict: PARTIAL.**

Evidence class: **source-verified**.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `repair_tile`, `repair_burst_pipe`, `respond_to_incident`, `harvest_field`, `sell_spot`, `enroll_insurance`, `report_crop_loss` | registry entries in Gates 1/7/8 |
| Registration/availability predicate | `availableToolsForState` | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | settlement handlers, never their own arithmetic | `src/farmbench/tools/registry/*` |
| Engine mutation | ledger entries, lot state, field state, policy state | **source-verified** |
| Scheduler/Night caller | Night agronomy charge settlement, incident losses, insurance settlement | `agronomy-charges.ts#settleAgronomyCharges` (26); `emergency-response.ts#advanceIncidentsNight` (622); `finance/insurance-night.ts` |
| Persisted state | `ledger.postings[].onceKey`, `finance.cashCents`, field stamps, policies | `src/farmbench/engine/state/types.ts` |
| Observation/alert | settlement results are returned in tool data and notices | registry handlers |
| Recovery action | Gate 7 |
| Buyer/disposal gate | Gate 8 |
| Ledger/NAV settlement | `postLedgerEntry` (150), `postOnceKeyedLedgerEntry` (283), `hasLedgerOnceKey` (270); `computeNav` (1032), `forcedLiquidationNav` (1242) | **source-verified** |
| Exact source symbol and evidence class | `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`; `scoring.ts#environmentalQualityBreakdown` (569) - **source-verified** | this session |

## Once-only settlement ledger

| Hook | Once authority | Evidence |
|---|---|---|
| Burst irrigation repair | `settlement:burst-irrigation-repair:<fieldId>:<yearIndex>` | `agronomy-charges.ts#burstIrrigationRepairOnceKey` (13) |
| Incident unmitigated loss | `settlement:incident-loss:<incidentId>:<deadlineKey>`, max 4 | `emergency-response.ts#incidentLossOnceKey` (611) |
| Incident response action | `settlement:incident-response:<incidentId>:<action>` | `emergency-response.ts#incidentResponseOnceKey` (432) |
| Fire cash loss | `fire-loss:<eventId>` | `events.ts` 933-957 |
| Machine fire cleanup | `machine-fire-cleanup:<fireEventId>` | `emergency-response.ts#machineFireCleanupOnceKey` (579) |
| Prevented planting | `preventedPlantingClaimKey` / `preventedPlantingPaidKey` | `insurance-engine.ts` 574-614 |
| Event identity | `EV-<year>-<day>-<phase>-<eventId>`; campaign adds campaign/step/startDay | `events.ts` 834, 883 |
| Tile repair | one pending repair work order; direct tool zeroes the order's cost | `agronomy-field-weather.ts` 166-173; `infrastructure.ts` 1090-1114 |

## Durability

- Snapshot write/parse persists standing keys and the round-trip is asserted
  (`persistence/snapshot-storage.ts#writeSnapshotImpl`;
  `state/invariants-standing-reload.ts#assertStandingReloadRoundTrip`)
  **[source-verified]**.
- `facade.ts#stateHash` hashes canonical state, so a replay of the same seed and
  calls reproduces identity **[source-verified]**.
- NAV prices persisted legacy: `environmentalQualityBreakdown` reads field soil
  N/P/K, `compaction`, `deepCompaction`, `stoneLoad`, structure condition, herd
  value and honey grade; `forcedLiquidationNav` is the terminal basis
  **[source-verified]**.
- Year rollover does not reset any of these (Gate 5).

## Open settlement gaps (why PARTIAL)

- **F-10-04**: `DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9) is applied only inside
  `deepCompactionCarryover`, whose only caller is the observation alert. The
  persisted `field.deepCompaction` never decays, so NAV prices the full value
  forever. The carry is disclosed but not settled. This remains open from the
  adjacent audits 01/06 noted historically.
- **F-10-05**: on grid-enabled runs, `gridQualityFactorFor` multiplies the season
  cumulative quality at harvest, so settlement double-applies weather stress.
- **F-10-06**: `replant_field` rewrites `cumulativeQuality` to 0.85 and clears
  history; the failed stand's settled damage is not durable across that action.
- **F-10-07**: live hazard bands remain opt-in, so an off-band event settles with
  catalog severity.
- No duplicate event, blowout, burst, replant or claim double-post was found in
  the inspected source - each hook has a persisted marker or ledger once key.
