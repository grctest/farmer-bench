# Mulcher (`mulcher`) — entity readiness audit

- **Entity:** `mulcher` ("Mulcher"), T1 tractor implement, 75 hp, 4.6 m, 8 ac/h, `mulch` + `terminate_cover`.
- **Prompt:** `prompts/plan-prompt/equipment-22-mulcher.md`
- **Evidence base:** current source at `/workspace/farmer-bench`, design docs under `lat.md/`. No `lat` CLI, no `bun test`, no provider, no dispatcher probe.
- **Recorded scenario:** seed `entity-audit-mulcher-01`, ruleset `standard`, opening "T1 farm: 75 hp tractor, 80 ac field with a cover stand, machine shed", horizon 365 days (year 2 for persistence). Runtime **not re-probed**.

## Overall verdict

**Original verdict -> enhanced verdict:** Partially functional (technical), economic viability not established -> **Partially functional** (technical; `terminate_cover` is refused for this implement by the crop-scope gate - NEW-01), **economic viability not established**.

The mulcher is a real catalog implement with two operations. Acquisition, work-order binding, capacity, fuel, wear, service, repair, lay-up and auction use the shared, live machinery loop. `terminate_cover` banks cover biomass N and residue and `mulch`-before-till earns an establishment bonus at sowing. Its calibration kind is registered but its consequence is unwired, and the `mulch` operation itself only scales residue/compaction.

**Enhancement pass:** 4 confirmed, 1 corrected (MULCHER-05 Medium -> Low), 0 invalidated, 2 new (NEW-01 High, NEW-02 Medium). The main new result is that the mulcher's empty catalog `crop_scope` makes `terminate_cover` fail `CROP_SCOPE_MISMATCH` on any field with a `cropStand`; see `findings-and-fixes.md`.

## Stage matrix

| # | Stage | Verdict |
|---|-------|---------|
| 1 | Identity, catalog and discovery | Pass |
| 2 | Acquisition: cash, lease and used condition | Pass |
| 3 | Work enabled and compatibility | Pass |
| 4 | Best and worst field conditions | Pass |
| 5 | Settings, calibration | Partial (MULCHER-M-01) |
| 6 | Operation, capacity, buffers and refuel | Pass |
| 7 | Wear, service and breakdown | Pass |
| 8 | Repair and parts | Pass (prompt drift) |
| 9 | Winter lay-up and cold start | Partial |
| 10 | Interaction with the crop and enterprise served | Pass |
| 11 | Resale, auction and NAV | Pass (MULCHER-05 corrected: sale is hours-aware; display field only) |
| 12 | Failure modes and recovery | Pass |
| 13 | Profit, invariants and repeatability | Not verifiable |

## Top findings

- **MULCHER-M-01 (Medium):** `mulcherCalibrationLossPct` has no production caller; no bad-setting disclosure for the mulcher.
- **MULCHER-02 (Low):** `calibrationKindsForMachine` gives the mulcher only `mulcher`, not the generic tyre interval the prompt describes.
- **MULCHER-03 (Low):** cold wear multiplier is 4, not the prompt's 2.
- **MULCHER-04 (Low):** operation tools come from `start_work_order`/`terminate_crop`, not `machineryToolEntries`.
- **MULCHER-05 (Medium -> Low):** `resaleValueAtCondition` ignores engine hours, but the private sale settles through the hours-aware `realisticResaleValueCents`; only display fields use the hours-blind helper.

See `findings-and-fixes.md` and `verification.md`.
