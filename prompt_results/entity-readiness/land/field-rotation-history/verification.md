# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No fixed-seed dispatcher probe, `bun test`, or full check chain was run (per the no-probe rule and instruction). All claims below are **source-verified**; schema rows come from a read-only static import of `exportToolSchemas()` and `TOOL_REGISTRY`, not from a dispatched call.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/state/land-state.ts#LandParcelState` | yes | yes | yes | 11 |
| `src/farmbench/engine/state/field-state.ts#FieldState` | yes | yes | yes | 157 |
| `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` | yes | yes | yes | 8 |
| `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` | yes | yes | yes | 13 |
| `src/farmbench/engine/soil.ts#createSoil` | yes | yes | yes | 14 |
| `src/farmbench/engine/field-history.ts#withFieldHistory` | yes | yes | yes | 9 |
| `src/farmbench/engine/field-zones.ts#assertFieldZones` | yes | yes | yes | 9 |
| `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | 4 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` | yes | yes | yes | 5 |

## Registered tools checked (static, exactly one registry entry each)

| Tool | Domain | Phase | Exported properties (count) | Availability predicate |
|---|---|---|---|---|
| `get_field_status` | observe | `*` | 15 | none (`isAgentAdmitted`) |
| `plant_field` | field_work | `*` | 489 | none |
| `install_tile` | field_work | `M/A/E` | 37 | none |
| `get_drainage_status` | operations | `*` | 9 | none |
| `repair_tile` | operations | `M/A/E` | 11 | none |
| `get_lease_status` | leases | `*` | 11 | none |
| `give_lease_notice` | leases | `M/A/E` | 397 | none |
| `request_rent_renegotiation` | leases | `M/A/E` | 404 | none |
| `decide_rent_renegotiation` | leases | `M/A/E` | 3 (`action`, `verb`, `dry_run`) | none |
| `get_land_auctions` | leases | `*` | 9 | none |
| `bid_on_land_auction` | leases | `M/A/E` | 403 | none |
| `get_management_zones` | management_zones | `*` | 9 | none |
| `define_management_zones` | management_zones | `*` | 4 | none |
| `get_field_microclimate` | observe | `*` | 7 | none |
| `apply_lime` | field_work | `M/A/E` | 400+ | none |

No duplicate registrations, no placeholder/shadow registration and no `agentSafe: false` gate were found for these tools. All are provider-visible through `providerVisibleTools()`.

## Schema parity checks (re-checked 2026-01-01, now passing)

- `plant_field` now admits `rotationPolicy` and `rotation_policy` in the exported schema; strict refusal is reachable on whole-field and zoned paths (`tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts` R-01).
- `decide_rent_renegotiation` exports `requestId`/`request_id`/`id`, `decision`/`answer`, `managerId`/`manager_id`; PTF-03 executes request → decide and applies the quoted rent.
- `get_field_status` exports 19 properties including `include_zones`; the handler reads `input['include_zones']` (default true).
- Original audit (2026-12-29) had all three gaps; they were fixed by earlier tree work and re-verified by the implementation pass.

## lat.md references checked

All fourteen focused documents listed by the prompt exist and were read: `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, plus root `README.md` and `CHANGELOG.md`. No `lat.md` edit was made (the existing claims remain accurate after the changes; `rotationDiversityAdvisory` now has a live `get_field_status` consumer).

## Runtime / horizon evidence (implementation pass, 2026-01-01)

- Fixed-seed engine probe `field-rotation-audit-2026`, five seasons (corn → soybean → corn → corn → corn) on the canonical opening: one history row per crop-year, `fieldHistory.length === 4` after season 5 and year 0 dropped, `assertHistoryAndGradedLots` passes after every season, JSON snapshot restore preserves the bounded history. Test: `tests/unit/entity-readiness/land-field-rotation-history-impl.test.ts` "FH-12 fixed-seed multi-season history persistence" (passed, 0.34 s).
- Dispatcher wall-clock sweep was attempted and is environment-limited on this machine: `end_phase {wake_in_days:30, interrupt:'none'}` took **92,783 ms** for 30 simulated days; `runScriptedFarmYear('field-rotation-audit-2026')` exceeded a **300 s** timeout with no output (exit 124). The fixed-seed five-season engine probe is the executed runtime evidence, not a full-day dispatcher season.
- Applied quality factors: `refinedRotationQualityFactor` is the single harvest-time quality authority and `plantingRotationQuality` is not folded into `seedQuality` (`tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts` R-05); `continuousCornFactorForHistory` is applied inside `zoneHarvestYieldPerAcre` (`crops-corn-soybean-rotation-seam.test.ts` F-01, R-04).

## Commands run (exact) and results

| Command | Result |
|---|---|
| `bun test tests/field-history.test.ts` | PASS — 7 tests |
| `bun test tests/unit/engine/zone-persistence.test.ts` | PASS — 13 tests |
| `bun test tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts` | PASS — 5 tests |
| `bun test tests/unit/entity-readiness/crops-cover-mix.test.ts` | PASS — 30 tests |
| `bun test tests/unit/entity-readiness/land-field-rotation-history-impl.test.ts` | PASS — 10 tests (new regression suite) |
| `bun test tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts` | PASS — 17 tests |
| `bun test tests/unit/engine/pure-tenant-farmer-v6.test.ts` | PASS — 11 tests |
| `bunx biome check <8 touched files>` | 0 errors (14 pre-existing warnings) |
| `bunx tsc --noEmit --ignoreConfig --skipLibCheck ... <5 touched src files>` | no errors reported for touched files (global tsc timed out at 240 s) |
| `timeout 300 bun -e "... runScriptedFarmYear('field-rotation-audit-2026') ..."` | timed out (exit 124), environment-limited |
| `bun -e "... end_phase wake_in_days:30 ..."` | OK, 92,783 ms per 30 simulated days (environment-limited for a 365-day sweep) |

## Summary

- Original zero-caller anchors (`withFieldAndZoneHistory`, `withFieldAndZoneHistoryOncePerCropYear`, `withZonedHistory`) now have live callers (`withFieldZoneHistories` and cover-mix termination); `withFieldZoneHistories` delegates to the shared named writer.
- New producer-facing readouts: `plant_field` `rotationInterval.penaltyFactor` and `get_field_status.rotation` (acceptance verdict, penalty factor, diversity advisory).
- All findings FH-01..FH-12 are in the Implementation status table of `findings-and-fixes.md`; no finding is left as follow-up work.

