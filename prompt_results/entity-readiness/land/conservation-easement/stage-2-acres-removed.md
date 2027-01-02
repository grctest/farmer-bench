# Stage 2 — Acres removed from cropping

**Question:** does `croppingAcresForLandEnterprise` exclude enrolled acres from *every* planting and harvest path, not just from one report?

**Stage verdict: Partial.** Fully committed fields are genuinely taken out of cropping; partial enrollment is **not** enforced by the live planting or harvest order paths, and a standing crop can be harvested on an enrolled field.

## Complete trace

| Element | Current implementation | Evidence class |
|---|---|---|
| Acres authority | `croppingAcresForLandEnterprise(field) = max(0, field.acres - (field.enrolledAcres ?? 0))` | source-verified (`src/farmbench/engine/land-enterprises.ts:36-41`) |
| Zone authority | `croppingAcresZoneIds(zones, field)` keeps leading zones whose cumulative acres fit croppable acres | source-verified (`land-enterprises.ts:43-55`) |
| Enrollment mutation | `enrollLandEnterprise` writes `enrolledAcres = round(acres*100)/100`; sets `enterpriseUse: 'conservation_easement'` **only** when `croppingAcresForLandEnterprise(...) <= 0` | source-verified (`land-enterprises.ts:310-323`) |
| Agronomy skip (full) | `createAgronomySystem` skips crop development when `cropFullyCommittedForField(field)` (requires `enterpriseUse !== undefined && croppable <= 0`) | source-verified (`src/farmbench/engine/agronomy.ts:1271-1278`, `:1365-1372`, `:2126-2132`) |
| Agronomy zone filter (partial) | For zoned fields, `croppingAcresZoneIds(field.zones, field)` limits which zones are advanced | source-verified (`agronomy.ts:2139-2148`) |
| Per-field fraction (partial) | `croppingFractionForField` exists and returns croppable/acres, but has **zero production callers** | source-verified (`agronomy.ts:1259-1268`; grep over `src/`) |
| Planting gate (full) | `createPlantingWorkOrder` refuses `field.enterpriseUse !== undefined` with `PRECONDITION_FAILED` and `enablingTool: 'terminate_land_enterprise'` | source-verified (`src/farmbench/tools/registry-work-order-planting.ts:685-698`) |
| Planting gate (partial) | **Absent.** `planPlantFanout` is called at `registry-work-order-planting.ts:2007` without `croppingAcresField`; seed and booked acres use `field.acres` (`:895`, `:977-1005`, `:1143`, `:1179-1184`) | source-verified |
| Harvest gate (partial/full) | **Absent.** `createHarvestWorkOrder` calls `planHarvestFanout` at `registry-work-order-harvest.ts:585` without `croppingAcresField`; no `enterpriseUse` check anywhere in the harvest path | source-verified |
| Fan-out gate (unwired) | `rejectOversizedCroppingOrder`/`zonesWithinCroppingAcres` exist in `zone-fanout.ts:33-60` and work when passed `croppingAcresField`, but no live caller passes it | source-verified |
| Ledger effect | none (state only) | source-verified |

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Fully committed field removes acres | **Pass** | `enterpriseUse` set → planting refused → agronomy skips development → harvest has no crop to take. |
| Partially enrolled field removes acres | **Fail** | No planting/harvest gate receives `enrolledAcres`; per-field crop development is not scaled; only zone advancement is trimmed for zoned fields. A 10-acre easement on a 40-acre field still allows a 40-acre planting order. |
| Harvest respects enrollment | **Fail** | `createHarvestWorkOrder` has no `enterpriseUse`/`enrolledAcres` gate. If the field already had a standing crop (CE-04) it can be harvested after full enrollment. |

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `croppingAcresForLandEnterprise` exists and subtracts `enrolledAcres` | Present; pure function | source-verified |
| Live caller passes the croppable gate into plant fan-out | **No** — `planPlantFanout` receives no `croppingAcresField` | source-verified |
| Live caller passes the croppable gate into harvest fan-out | **No** — `planHarvestFanout` receives no `croppingAcresField` | source-verified |
| `croppingFractionForField` has a production caller | **No** — declaration only | source-verified |
| `cropFullyCommittedForField` is gated on full commitment | Present | source-verified |
| Committed test asserts partial enrollment does not scale per-field development | `tests/land-enterprise-gates.test.ts:74-99` expects `partialGdd === plainGdd` | committed-artifact |
| Committed test shows the fan-out gate works *when passed the field* | `tests/land-enterprise-gates.test.ts:112-126`, `:130-149` | committed-artifact |

## Findings raised

- **CE-06 (High)** — partial enrollment is not enforced in production planting/harvest paths.
- **CE-04 (High)** — enrollment does not refuse a field with a standing crop; harvest is not gated on enrollment.

**Post-implementation note (2027-01-01):** Stage verdict is now **Pass**. `planPlantFanout`/`planHarvestFanout` receive `croppingAcresField`, `createPlantingWorkOrder` books croppable acres, `createHarvestWorkOrder` refuses an `enterpriseUse` field, `croppingFractionForField` has production callers in `agronomy.ts`, and enrollment refuses a field with a standing crop or live crop work order (`FIELD_CROP_IN_PROGRESS`) (CE-04, CE-06 closed). Evidence: `tests/unit/engine/v6-conservation-lease-fixes.test.ts` (CF-01, CF-05), `tests/land-enterprise-gates.test.ts`, and the live probe (`plant_field`/`harvest_field` both `PRECONDITION_FAILED` with `enablingTool: terminate_land_enterprise`).
