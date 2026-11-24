# Findings and fixes — bin-and-silo steward farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| BS-01 | High | FIXED | Prep multiplier applies on standard. |
| BS-02 | High | FIXED | Aerate + bin_entry now exist. |
| BS-08 | High | PARTIAL | 2/3 profitable; flags verified bidirectionally; seed 1 unprofitable, no storage band. |
| BS-03 | Medium | FIXED | Typed `StorageObservation` exposes prep/fill/holding in `get_observation`. |
| BS-04/05/06/07 | Medium | still-open | Mixing, grade aging, failed-bin, clocks. |
| BS-09 | Low | still-open (partial) | Actionable notices surfaced; no enabling-tool mapping. |
| F-01…F-06 | Info | FIXED | Prior mechanics intact. |

---

## BS-01 (High) — FIXED: prep/bait applies on the default run

`src/farmbench/engine/market-system.ts:281-283` now computes `prepMultiplier = binPrepSpoilageMultiplier(structure, clock) * (stored ? failedStorageSpoilageFactor(state) : 1)` with no `prepGated = rulesetId === 'realism_v1'` condition. The persona's conditioning edge now changes nightly shrink on standard seed 1. FIXED.

## BS-02 (High) — FIXED: aeration and bin entry exposed

`src/farmbench/tools/registry/storage.ts:628-633` handles `action === 'aerate'` via `aerateGrainLot`, and `:814` lists `aerate` in the allowed actions. A validated `bin_entry` tool exists at `src/farmbench/tools/registry/operations.ts:457-543` using `binEntryAllowed` (`src/farmbench/engine/drying.ts`), with a wet-warm-grain warning naming aeration. The v3 "no aerate tool / unwired EMC helpers" finding is resolved at the tool surface.

## BS-03 (Medium) — FIXED: storage observable

`StorageObservation` is typed at `src/farmbench/engine/observe.ts:285` and published at `:800`; `grainStorageView` (`src/farmbench/engine/observe-views.ts:255-294`) exposes per-structure capacity, used, free, condition and `binBaited`, plus per-lot moisture/grade and `enablingTool:'store_grain'`. Prep/fill/holding state is therefore readable through `get_observation`, closing the v3 "write-only prep fields" finding. No dedicated `get_storage_status` tool was found, but the observation view satisfies the orientation need; not re-probed.

## BS-08 (High) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json:14-44` records seed 1 −478,835¢ (`profitable:false`) and seeds 2–3 +945,707/+1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold and fails closed when a published flag disagrees with recomputed profit; `lat.md/validity-evidence.md` records the same split with bidirectional checks. **Caveat:** seed 1 remains unprofitable, no storage/persona band exists, and there is no conditioned-vs-neglected NAV regression; the historical seed-1 figure is not re-probed. **Fix:** add a seed-1 storage driver, an assertive NAV regression and (with external calibration) a storage band.

## BS-04 (Medium) — still-open: dead mixing helpers

`binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts`) and `binGradeAfterMixing` (`src/farmbench/engine/elevator.ts`) still have no live callers; live commingling is still a refusal gate plus settlement dockage. **Fix:** wire them into night shrink and settlement grade, or scope the `lat.md` claim to gate+dockage.

## BS-05 (Medium) — still-open: grain grade does not age

`src/farmbench/engine/crop-quality.ts:409-452` still regrades only root-weight lots; grain night shrink has no grade change. **Fix:** add a grain grade-aging ladder and reconcile the settlement ticket discount with cash.

## BS-06 (Medium) — still-open (partial): failed-bin path

`failedStorageSpoilageFactor` is now applied (`market-system.ts:283`), but the opening still seeds no bin/silo infrastructure and the per-failed-bin step remains immaterial at typical lot sizes. **Fix:** seed bin/silo infra in the opening, raise the step or apply it to wet-bin loss, and add `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset` guidance.

## BS-07 (Medium) — still-open: clocks start only at store_grain

`src/farmbench/tools/registry/storage.ts:1245-1275` still sets `wetHoldingLimitHours` only in `store_grain`; harvest lots lack the fields, and the starter bin remains smaller than a 40-acre lot. **Fix:** stamp holding fields at harvest and provide a bin-capacity path.

## BS-09 (Low) — still-open (partial): no enabling tool mapping

An actionable-notice slice now exists (`src/farmbench/engine/observe.ts:795-800`, `src/farmbench/engine/observe-views.ts:1855-1861`), so wet-limit/silo-heating notices are surfaced rather than dropped. Residual: `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1034-1048`) still has no mapping for `WET_HOLDING_LIMIT`/`SILO_HEATING`/`INFRASTRUCTURE_FAILED`, so they name no enabling tool. **Fix:** map them to `manage_storage` (`dry_batch`/`aerate`) and `repair_infrastructure_asset`; surface `mycotoxinRiskIndex` in `get_inventory`.

## F-01…F-06 (Info) — FIXED

Prep mutation (`storage.ts:241-382`), holding clocks + `WET_HOLDING_LIMIT`/`SILO_HEATING` notices (`market-system.ts:238,325`), night shrink ledger, capacity/mixing gates, grade/mycotoxin settlement and infrastructure tools remain verified by symbol presence; not re-probed.

## v3 findings closed by applied fixes

BS-01 (prep on standard), BS-02 (aerate/bin_entry), BS-03 (typed `StorageObservation` with prep/fill/holding, `src/farmbench/engine/observe-views.ts:255-294`), plus the already-FIXED F-01…F-06. Partial: BS-08 (published flags verified bidirectionally, not universal profitability), BS-09 (actionable-notice slice added). Retained still-open/PARTIAL: BS-04, BS-05, BS-06 (partial), BS-07, BS-08 (seed 1 unprofitable, no storage band), BS-09 (no enabling-tool mapping).
