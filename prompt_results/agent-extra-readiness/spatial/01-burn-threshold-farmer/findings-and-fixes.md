# Findings and fixes — 01-burn-threshold-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Tool applications update zoneSoils, never the grid N/P/K rasters driving burn |
| F2 | High | qDayRollup averages unworked cells: [0.3,1] → 0.65, not worked-only 0.30 |
| F3 | Medium | Threshold table unwired; constants/burnFactorsForSoil are the real authority |
| F4 | Medium | qDay/burn fields absent from all tool reads |
| F5 | Medium | Realism-only caveat absent from standard-facing docs |
| F6 | Low | sprayDepositCell dead; grid physical quality hail-only |

---

## F1 — High: Work-order applications never reach the grid nutrient raster

**Source:** `applyFertilizerToZones`/`applyManureToZones` (`spatial-nutrients-spray-health.ts:523,1001`) mutate `ZonePlot.soil`; live callers `crop-zone-commit.ts:115,549` write them to `field.zoneSoils`. Grid burn reads `layers.nitrogenKgHa/phosphorusKgHa/potassiumKgHa` (`grid-tick.ts:601-603`), whose only writes are `layers.ts:109-111` (alloc fill) and `:150-152` (`seedSoils`). `applyCropNutrientUptakeToCell` (`:314`) has no external production caller.

**Live caller chain / probe:** Tool fertilize/spray → work order → `scheduler/index.ts#applyZoneDECommit` → `crop-zone-commit.ts:547-557` → `field.zoneSoils[zoneId]`; the grid tick reads a *different* raster with no writeback path (source-verified).

**Evidence:** source-verified

**Impact:** Per-cell burn is computed from seeded soil noise, not from what the agent applied; an over-rate half-field pass cannot change grid burn through the public tool surface.

**Fix:** On zone completion, map `zoneSoils` deltas to grid cells via `zoneStripsForField`, mark chunks dirty, and call the shared `burnFactorsForSoil`/`applyCropNutrientUptakeToCell` at Night close. Add a tool-driven integration test.

---

## F2 — High: qDayRollup mean-dilutes partial coverage within each zone

**Source:** `grid-tick.ts#closeNightChunks:779-788` feeds all strip cells (`:706-719`) into `qDayRollup`; `spatial-nutrients-spray-health.ts#qDayRollup:1198-1222` takes the arithmetic mean of every cell in a zone then weights zone means by acres. `coverage.ts#workedFraction:92-99` is measured but not passed into the rollup.

**Live caller chain / probe:** `closeNightChunks` ← `applyGridTickToState` ← agronomy tick tail (Night). Runtime probe imports current `qDayRollup` directly.

**Evidence:** runtime-probed, source-verified

**Impact:** A burned worked cell is diluted toward 1 by unworked cells in the same zone, so damage can be under-settled — exactly the legacy whole-field dilution the spec says must not happen.

**Fix:** Add `workedCellsByZone` to `qDayRollup`, pass the rasterized work-order mask through `applyGridTickToState`, and assert the `[0.3,1] @10ac → 0.30` case.

---

## F3 — Medium: Threshold table has no production caller

**Source:** `spatialNutrientSprayThresholdTable` (`:117-192`) has no caller outside its definition and tests (12 rows, runtime-probed). Authorities actually used are the constants plus `burnFactorsForSoil` (`crop-nutrients.ts:292`, `kernels.ts:155`) and `sprayDamageForDeposit` (`crop-operations.ts:816`).

**Live caller chain / probe:** No live caller chain; the table is a published description, not the enforced spec.

**Evidence:** runtime-probed, source-verified

**Impact:** The table can drift from the constants it claims to pin, and the agent cannot query it through a tool.

**Fix:** Derive both scalar and grid implementations from one exported spec object that the table renders; expose it via a `get_spatial_thresholds` tool.

---

## F4 — Medium: Per-cell quality is not exposed to the agent

**Source:** `tools/registry/grid.ts#liveGridSummary:39-75` returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; grep for `gridQuality|qDayByZone|nutrientQByZone` in `src/farmbench/tools/` finds no reader. `buildObservation` has no spatial-health field.

**Live caller chain / probe:** `get_grid_status` ← `liveGridSummary`; no tool exposes the `qDay` written by `grid-tick.ts:761,871-891`.

**Evidence:** source-verified

**Impact:** The agent cannot observe burn or quality damage to decide whether a partial pass worked.

**Fix:** Add `qDay`, `qDayByZone`, `nutrientQByZone`, `lodDegraded`, `lastNightClosed` to `liveGridSummary` and `buildObservation`, and register `get_spatial_health`.

---

## F5 — Medium: Realism-only limitation missing from standard-facing docs

**Source:** Gating is correct (`grid-tick.ts#gridTickEnabled:287-292`, `scenario.ts#attachRealismZonesToField`), but `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` and `README.md#Rulesets` do not state that per-cell burn requires `realism_v1` with a grid ref + zones.

**Live caller chain / probe:** No code finding; documentation gap verified by direct reads of the named docs.

**Evidence:** source-verified

**Impact:** A standard-mode agent may assume per-cell burn evidence exists when it cannot.

**Fix:** Add caveats and realism CLI flags to the standard-facing tool descriptions and README ruleset section.

---

## F6 — Low: sprayDepositCell is unwired

**Source:** `kernels.ts#sprayDepositCell:201` has no production caller; grid physical quality is debited only for hail (`grid-tick.ts:638`). `lat.md/spatial-internals.md#Cell kernels:13` now documents it as advisory-only.

**Live caller chain / probe:** No live caller; scalar spray damage is live at `crop-operations.ts:816`.

**Evidence:** source-verified

**Impact:** Per-cell spray deposit is a documented but inert kernel; the doc now says so, but the published helper still has no effect.

**Fix:** Call `sprayDepositCell` in `updateDirtyChunks` or delete it and keep the advisory-only documentation.

---

## Now-fixed / resolved since the previous audit

- **Prior "2.5×/10× local kernel constants" finding is stale** — Current `kernels.ts:155` imports and calls the shared `burnFactorsForSoil`; threshold parity with the scalar path holds (source-verified). Retain the regression test as the guard. Evidence: source-verified.
- **Mask-cap silent-null claim (prior audit) is stale** — `work-orders.ts:1036-1039` calls `noteMaskFallback`, routed to live effects at `scheduler/index.ts:959-965` (source-verified). Evidence: source-verified.

## Verified working (not findings)

- `burnFactorsForSoil` (`spatial-nutrients-spray-health.ts:254-301`) is the single burn arithmetic used by both scalar (`crop-nutrients.ts:292`) and grid (`kernels.ts:155`) paths; the old local 2.5×/10× constants are gone (source-verified).
- Threshold magnitudes (`N_BURN_FLOOR`, `PK_BURN_RATIO_TRIGGER`=25 with `PK_BURN_MIN_SOIL_KGHA`=1500, `SPRAY_OVER_RATE_TRIGGER`=1.5) are documented in `lat.md/spatial-internals.md#Cell nutrient and spray health:59-61` and implemented once (source-verified).
- Ruleset gating is correct: `gridTickEnabled` (`grid-tick.ts:287-292`) returns false for `standard` and requires grid ref + zones otherwise (source-verified).
- `qDayForCell` (`spatial-nutrients-spray-health.ts:1164`) throws unless sensitivities sum to 1 and uses a bounded geometric blend (source-verified).
- Damage reaches settlement through `gridQualityFactorFor` and `qDayRollup` → `qDayByZone`/field quality → scoring (source-verified).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
