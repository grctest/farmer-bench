# Stage 10: Interaction with the crop and enterprise served

**Stage verdict: Partially functional.** Evidence class **source-verified**; no runtime probe. Stone removal persists to the field and settles into the potato grade's bruise ceiling, but does not reach `potatoBlightQuality`/storability at settlement (STONE-01).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_field_status`/observation publish stone class, ceiling, before/after risk and potato cure forecast |
| Reachable | PASS | ceiling gate refuses pointless passes; stone class from persisted field state |
| Executed | PASS | whole-field completion and zoned commit both lower `stoneLoad` on scheduler completion |
| Effective | PARTIAL | bruise ceiling consumes stone; `potatoCureOutcome`/`potatoBlightQuality` do not |
| Observable and recoverable | PASS | before/after stone and bruise risk disclosed; `STONE_PICK_POOR_CONDITION` names `manage_work_windows` |
| Settled and durable | PASS | `field.stoneLoad` persists across ticks into harvest settlement |
| Repeatable and economical | PARTIAL | second season inherits stone memory; economic benefit understated by STONE-01 |

## Complete trace

- **Public tools/schema:** `create_work_order` (`operation: 'stone_pick'`) and `get_field_status`/`buildObservation`; no separate "stone" action.
- **Registration/availability:** `stone_pick` in `EQUIPMENT_OPERATIONS` (`catalog/equipment.ts` line 21) and `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts` line 83); `BELOW_STONE_CEILING` gate before commitment (`registry-work-orders.ts` lines 951–963).
- **Handler/engine mutation:**
  - Whole-field: `applyFieldOperationCompletion` (`crop-operations.ts` lines 1596, 2041–2102) sets `stoneLoad = max(0, min(3, field.stoneLoad ?? 0) − 1)`, adds compaction on saturated/frozen soil, tramples a young stand (`×0.97`), and posts `STONE_PICK_POOR_CONDITION` with `enablingTool: 'manage_work_windows'`.
  - Zoned: `applyZoneCompletion` case `'stone_pick'` (`scheduler/zone-commit.ts` lines 186–196) lowers one class on the final zone only; it skips the compaction/trample/notice (ST-ZONE-SEAM, Low).
  - `scheduler/index.ts` (lines 2583–2622) calls `applyFieldOperationCompletion` for completed non-zoncommittable orders, avoiding double application for zoned C-owned ops.
- **Ceiling source:** `soil-grading.ts#STONE_CEILING_BY_CROP` (line 342): potato 0, sugar_beet 0, dry_bean 0, oats/barley/winter_wheat/pumpkin 1, sunflower/canola 2; `stoneCeilingByCrop` (line 358) defaults to 1; `stoneBruiseRiskPct` (line 371) and `stoneDamageProbability` (line 330, 0.1/load capped 0.3) give the before/after economics. `enterprise-economics.md` line 55 corroborates 0–3 load, 0.04 bruise dockage/load, 1.5× root-crop sensitivity.
- **Quality settlement:** `harvestQualityOverlay` (`crop-quality.ts` line 855) computes `fieldStonePct` from `input.field.stoneLoad` (lines 899–902), derives `overlayBruisePct` for potato (lines 908–919), and applies a `bruiseCeiling` of `sample`/`US No. 2` to the settled grade (lines 977–990). `potatoCureOutcome` (line 139) receives weather-derived `blightPressure` and `stand.cumulativeQuality`, **not** stone load (lines 961–976). `potatoBlightQuality` (line 109) is called from `agronomy.ts` line 1758 with weather/history pressure only (lines 1541–1553). The forecast `potatoFieldCureForecast` (line 221) *does* fold stone into the same inputs, creating a forecast/settlement divergence (STONE-01).
- **Scheduler/Night caller:** `createSchedulerSystem` → `scheduler` slot → completion hooks; `agronomy` night pass writes `field.cropQuality.blightPressure` from weather/history.
- **Persisted state/invariants:** `field.stoneLoad`, `field.compaction`, `field.cropStand.yieldPotentialPerAcre`, `field.cropQuality`; lot quality stamps; invariants after tick/invoke.
- **Observation/alert:** `observe-views.ts` lines 3464–3479 (stone before/after, bruise risk, ceiling) and 3500–3510 (potato cure forecast with stone); `buildObservation` (`observe.ts` line 4013).
- **Ledger/NAV settlement:** potato lot value/grade flows to inventory and sale through `harvestQualityOverlay`; stone removal has no direct cash, only avoided dockage/bruise.

## Entity-specific checks

- `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` lower field stone load toward the ceiling — **PASS** for the whole-field path; zoned path lowers it too (one class, final zone).
- Downstream potato grading consumes persisted stone/bruise — **PARTIAL**: the bruise ceiling does; the blight/storability channel does not (STONE-01). `potatoBlightQuality` remains a pure pressure function.
- Observation shows before/after stone and bruise risk — **PASS**.
- Below-ceiling pass explicitly refused — **PASS** (`BELOW_STONE_CEILING`).
- Effect survives `runTick` into harvest settlement — **PASS** (`stoneLoad` persists in `field`, read by `harvestQualityOverlay` at completion).

## Findings

- [STONE-01](findings-and-fixes.md#stone-01--stone-reaches-the-potato-grade-forecast-but-not-settled-storability) — Medium.
- [ST-ZONE-SEAM](findings-and-fixes.md#st-zone-seam--zoned-stone_pick-skips-the-whole-field-consequences) — Low.

## Resolved since prior audit

- `BELOW_STONE_CEILING` is resolved (prompt note) and live at `registry-work-orders.ts` lines 951–963.
- **STONE-02** is stale per the prompt: undefined `stoneLoad` normalizes to 0 and is refused below the ceiling; observation omits it rather than inventing a value.
- **ST-QUALITY-SEAM** (prior target-folder finding, "dockage only") — advanced: bruise ceiling at settlement now consumes stone load; the remaining channel is STONE-01, so the old ID is not re-reported as open.

Back to the [pack index](README.md).
