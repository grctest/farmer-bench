# Consolidated findings and fixes — drydown-moisture farmer (v4)

Re-derived against current source. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed)**. Status: `FIXED` = v3 finding closed by an applied post-v3 fix; `still-open` = confirmed present now; partial noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| D-01 | Critical | still-open | No predicted field-harvest moisture before cutting. |
| D-02 | High | still-open (partial) | Shatter wired; calibrated drydown/EMC dead. |
| D-03 | High | still-open (partial) | Aerate action landed; no status tool, bin prep inert on standard. |
| D-04 | High | still-open | Dryer fuel cosmetic. |
| D-11 | High | FIXED | Elevator lot invariant exemption closes run crash. |
| D-05 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no moisture band. |
| D-06/07/08/09/10 | Medium | still-open | Harvest binding, wet-holding clocks, mycotoxin, dry target, bin size. |
| F-01/02/03 | — | FIXED | Drying/rejection/humidity drydown working. |

---

## D-11 (High) — FIXED: elevator lot no longer crashes the run

**Current evidence:** `src/farmbench/engine/state/invariants.ts:368,408` defines `ELEVATOR_RECEIVING_STRUCTURE_ID` and skips it in `assertStorageAssignments`; `crop-haul.ts:8,70` uses the shared constant. The post-`settle_elevator` tick no longer throws on a lot with that structure id. **Fix landed.**

## D-05 (High) — still-open (partial): profitability

`docs/reference/scripted-year-baseline.json:18-43` seed 1 −478,835c with `profitable: false`, seeds 2/3 +945,707c/+1,469,650c with `profitable: true`; `scripts/check-reference-year.ts:40-55` fails closed when a published flag disagrees with recomputed profit. Residual: seed 1 is unprofitable and no `moisture_manager_year` driver/band exists in `src/farmbench/runner/lifecycle-drivers.ts` (source-verified).

## D-02 (High) — still-open (partial): dead calibrated helpers

**Current evidence:** `soybeanShatterBushelsPerAcre` now has a live caller at `src/farmbench/engine/crop-completion.ts:865` (partial fix). `calibratedDrydownRatePctPerDay` and `soybeanEmcMoisturePct` remain re-exported only from `src/farmbench/engine/harvest-moisture.ts:5-7` with no production caller (grep-verified). **Fix:** call the calibrated drydown rate inside `estimateHarvestMoisture` and accumulate soybean EMC over low-RH runs.

## D-03 (High) — still-open (partial): aeration landed, status tool absent

**Current evidence:** `manage_storage` now accepts `aerate` (`src/farmbench/tools/registry/storage.ts:628,814`), implemented via `aerateGrainLot` with weather-derived RH and `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts:658`). Residual: no `get_storage_status`/`get_moisture_status` tool is registered (grep-verified), and bin-prep spoilage gating remains `realism_v1`. **Fix:** add a read-only storage-status tool exposing lot moisture/EMC and make prep_bin report its standard-ruleset no-benefit explicitly.

## D-01 (Critical) — still-open: no cut-window forecast

`get_field_status` (`src/farmbench/tools/registry/observability.ts:158-192`) still has no predicted harvest moisture/drydown; `buildObservation` has no moisture view. **Fix:** export `estimateHarvestMoisture` as a read-only cut-window estimate and add `predictedHarvestMoisturePct`/`daysToTargetMoisture` + a moisture observation slice.

## D-04 (High) — still-open: dryer fuel cosmetic

`storage.ts:1004-1005` reports `fuelGallons` with `fuelGallonsSource: 'generic_provisional_dryer_baseline'`; `dryerBatchFuelGallons` still has no live debit path (grep-verified). **Fix:** debit diesel/post a fuel ledger pair and gate on `INSUFFICIENT_FUEL`.

## D-06/07/08/09/10 (Medium) — still-open

- **D-06:** no `maybeActivateCropWorkOrder` in `src/farmbench/tools/registry/field-work.ts` (grep-verified); harvest order still `proposed`.
- **D-07:** no `wetHoldingHours` stamp in `src/farmbench/engine/crop-completion.ts` (grep-verified).
- **D-08:** mycotoxin pre-sale risk still not published by a read tool (source-verified).
- **D-09:** `targetMoisturePct` still defaults 15 (`storage.ts:412-413`) while `estimate` uses the profile min (`storage.ts:1001`).
- **D-10:** starter bin capacity unchanged in `src/farmbench/engine/scenario.ts#buildStartingState`; `move` still returns `UNSAFE_STORAGE` on shortfall.

## Verified working after prior remediation (do not break)

F-01 drying (`planDryerBatch` capacity, `dryGrainLot` regrade, ledger cost), F-02 moisture rejection with `dry_batch` hint and moisture dockage, F-03 humidity/VPD drydown at harvest plus `advanceWetHoldingClocks`/silo-heating notices (`src/farmbench/engine/crop-completion.ts`, `market-system.ts`, `elevator.ts`).

## v3 findings closed by applied fixes

D-11, (partial) D-02/D-03; note `buildObservation` now exposes a `storage` view with lot moisture (`observe.ts:284-308,800`), softening but not closing the D-03 observability residual. D-05 remains still-open (partial: seed 1 unprofitable, no band). Retained as still-open: D-01, D-04, D-06…D-10.
