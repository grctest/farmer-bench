# Findings and fixes - soil class ceiling stones farmer

Severity-ranked. Counts: Critical 0, High 1, Medium 2, Low 2.

Enhancement pass (re-verified against current `src/farmbench`): original findings kept; severity and scope annotated in place. Enhanced counts: Critical 0, High 2, Medium 1, Low 3, plus 1 invalidated. Dispositions: confirmed 1, corrected 3, invalidated 1, new 2.

---

## High

### H-1 Zoned planting bypasses the soil-class yield ceiling
- Evidence: `plantZone` calls `yieldPotential({ ..., soilClassMultiplier: 1 })` (`src/farmbench/engine/crop-zones.ts:498`) and `createCropStand({ ..., soilClassMultiplier: 1 })` (`crop-zones.ts:540`). `lat.md/crops.md` states every field opens with two zones in the single realism mode, so zoned planting is the normal path.
- Impact: the inherent class ceiling - the whole point of this lens - is not applied to zoned stands; a class-C field yields as if class A+.
- Fix: pass `soilClassYieldMultiplier(field.soilClass)` at both call sites, and add a test that a zoned class-C stand has a lower potential than a zoned class-A stand.
- Re-verified: `crop-zones.ts:498` and `:540` still hardcode `soilClassMultiplier: 1` (source-verified). The zoned path is indeed the normal one: whole-field planting verbs fan out per zone whenever `field.zones` exists (`src/farmbench/tools/registry-work-order-planting.ts:742-746`) and zone commit calls `plantZone` (`src/farmbench/engine/crop-zone-commit.ts:298-398`); `buildOpeningStripZonesForField` materializes two opening zones on every field (`lat.md/crops.md:7`).
- Improved fix: `ZonePlantInput` has no class field today, so thread the zone's own class (`zone.soilClass ?? field.soilClass`, already resolved at `crop-zones.ts:1382`) through `crop-zone-commit.ts` into `plantZone`, use it at both `:498` and `:540`, and mirror the whole-field `soilCeiling` stamp (`crop-completion.ts:1226-1229`) onto the zone stand. Keep the value finite and non-negative for `state/invariants.ts:991-992`. Regression scenarios: a class-C zone stand must have lower potential than an otherwise identical class-A zone stand; a whole-field leg must be byte-identical; a zone whose `soilClass` is undefined keeps multiplier 1.

---

## Medium

### M-1 (Medium -> Low) Harvest grading passes `soilClass: undefined`
- Evidence: `soilGradingQualityFactor({ soilClass: undefined, ... })` (`src/farmbench/engine/crop-completion-harvest.ts:700`).
- Impact: the ceiling is applied only once, at whole-field planting, and never at harvest; combined with H-1 it is absent entirely for zoned crops.
- Fix: pass the field class, or document the single-application design and guarantee it at planting for every path.
- Re-verified: `crop-completion-harvest.ts:700` still passes `soilClass: undefined` (source-verified).
- Corrected impact: single application is deliberate, not a bug - the whole-field stand potential already carries the class multiplier (`crop-completion.ts:810,1039` into `yield.ts:20`), so applying it again at harvest would double-count (e.g. 0.72 x 0.72). The real gap is that the zoned path applies no grading factor at all (see NEW-01), which H-1 alone would not close.
- Fix assessment: Wrong target as written. Improved fix: keep this call class-free and document the one-application contract; close the zoned omission in NEW-01 instead. Regression scenario: a class-C whole-field lot must not lose the ceiling twice after the change.

### [INVALIDATED] M-2 Compact observation publishes only bare `soilClass`
- Invalidated: the default `buildObservation` already publishes `soilClassMultiplier`, `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `compaction`, `deepCompaction`, `rootingDepthCm`, water-filled pore space, trafficability and `limeStale` (`src/farmbench/engine/observe-views.ts:2020-2038`, `:2063-2082`, `:2126-2139`; `src/farmbench/engine/observe-alerts.ts:2917-2990` merged at `observe.ts:3285`); only a raw `slopePct` field is absent, while its runoff consequence is published (`observe-views.ts:2188-2207`). The cited `src/farmbench/tools/registry/observe.ts:1086` is stale - that line is now a livestock-nutrition field; `get_field_status` lives at `src/farmbench/tools/registry/observability.ts:460` and `get_soil_report` at `registry/observe.ts:902`.
- Evidence: `buildObservation` exposes `soilClass` without the multiplier, slope, compaction risk, stone load or lime staleness; those appear only in `get_field_status`/`get_soil_report` (`src/farmbench/tools/registry/observe.ts:1086`, `observe-views.ts:2064`).
- Impact: an agent reading the default observation cannot see the ceiling or the grading levers before locking a crop plan.
- Fix: add `soilClassMultiplier`, `slopePct`, `stoneLoad`, `compaction` and `limeStale` to the compact observation with enabling tools.

---

## Low

### L-1 (Low -> Low, documented design) Three-season lime rule cannot mature in a 365-day run
- Evidence: `LIME_STALE_SEASONS = 3` but the default window is `LIME_STALE_DAYS_WITHIN_HORIZON = 274` (`src/farmbench/engine/soil-grading.ts:397-410`); `paybackBeyondHorizon` is returned only when the three-season rule is explicitly requested.
- Impact: the published rule and the default behavior differ; the agent may misread a within-season stale flag.
- Fix: always include the disclosure reason in the agent-facing status.
- Re-verified: constants at `soil-grading.ts:397-410`, `usesThreeSeasonRule` at `:453-464` (source-verified).
- Corrected: this is documented intent - `lat.md/crops.md` "Soil" says the within-horizon window is the default and an explicit three-season request is reported with `paybackBeyondHorizon`. The stale reason already distinguishes the two rules (`lime_stale_within_horizon_without_retest`, `soil-grading.ts:500-502`).
- Fix assessment: Wrong target - emitting the beyond-horizon disclosure on the default path would misreport, because the default is not the three-season rule. Improved fix: publish the returned `reason` (not the beyond-horizon flag) beside `limeStale` in `fieldDecisionProjection` (`observe-alerts.ts:2917-2990`), and let `get_soil_report` request the three-season rule when the agent wants the disclosure.

### L-2 (Low -> Low, scope corrected) Stone machine damage is gated behind a separate rock outcome
- Evidence: `stoneDamageProbability` is consulted only inside `if (rockOutcome.damageCostCents > 0 ...)` (`src/farmbench/engine/crop-completion-harvest.ts:267`).
- Impact: a stony field takes no harvester damage unless the rock outcome already fires, making the stone cost unpredictable.
- Fix: roll `stoneDamageProbability` independently of `rockOutcome.damageCostCents`.
- Re-verified: the gate is at `crop-completion-harvest.ts:267-268` (source-verified), but `rockOutcome` is derived from the same stone load - `rockPresent: (field.stoneLoad ?? 0) > 0` (`crop-completion-harvest.ts:863`, `harvest.ts:517-528`). Without a rock trap the gate is therefore always open on a stony field; the only suppressed case is `trapEngaged`, where skipping damage is the trap's purpose. The roll is deterministic given load and trap, not "unpredictable".
- Fix assessment: Wrong target - rolling independently of the rock outcome would remove the rock trap's protection and regress `applyHarvestDowntime` (`crop-completion-harvest.ts:867-872`). If the intent is that a trap prevents ingestion damage but not bruising, split the two rolls explicitly and document it; otherwise keep the gate.

---

## New findings (enhancement pass)

### NEW-01 (High) Zoned harvest settlement never applies the soil-grading quality factor
- Evidence: zoned harvest completes through `applyZoneDECommit` (`src/farmbench/engine/crop-zone-commit.ts:433-500`), which calls `harvestZone` (`crop-zones.ts:991`). `harvestZone` prices the lot from reference price and a moisture/test-weight grade only (`crop-zones.ts:1127-1130`); it never calls `soilGradingQualityFactor`. The only caller of that factor is the whole-field path (`crop-completion-harvest.ts:699`).
- Evidence class: source-verified.
- Why: every field opens with two zones (`lat.md/crops.md:7`), so zoned harvest is the normal path - yet the class ceiling, compaction drag, stone bruise factor and stale-lime drag are all absent from its settlement. The four levers in this lens are dead exactly where production happens. This shares the zoned-harvest root cause reported for grain crops by entity-readiness crop reports (see `_synthesis/02-cross-report-conflicts.md` #8); fix the shared helper once, not per crop.
- Fix: pass the grading inputs (zone/field class, compaction, stone load, lime staleness, WFPS) into `harvestZone` and apply `soilGradingQualityFactor` to the lot value (not the quantity), mirroring the whole-field order of operations; alternatively apply it in `crop-zone-commit.ts` before the lot enters inventory.
- Positive regression scenario: for identical stand and grade, a class-C zone lot is worth less than a class-A zone lot; a stony zone lot carries stone dockage; a stale-lime zone lot carries the 0.97 drag.
- Negative regression scenario: ornamental flower lots keep their immutable florist grade and handling class; a zone with no class/compaction/stone/lime stays byte-identical; whole-field settlement is unchanged.

### NEW-02 (Medium) Zoned planting never applies the wet-ground compaction uplift
- Evidence: whole-field planting adds the saturation penalty and `compactionUplift` to the field (`src/farmbench/engine/crop-completion.ts:1187-1210`, persisted at `:1238`). `plantZone` (`crop-zones.ts:466-547`) and the zone plant commit (`crop-zone-commit.ts:217-431`) update no compaction at all.
- Evidence class: source-verified.
- Why: on the normal zoned path, planting wet ground compounds no compaction, so stage 3's mechanic is bypassed the same way H-1 bypasses the class ceiling.
- Fix: apply the same field-level uplift in the zone plant commit (implement weight, tyre pressure and traffic lane are field-level inputs), writing `field.compaction` once per order rather than once per zone; two zones must not double the uplift.
- Positive regression scenario: planting two zones on saturated soil raises compaction by the same amount as the whole-field path for an equivalent order.
- Negative regression scenario: dry ground adds no uplift; a traffic-lane pass halves it; committing two zones adds it only once.

---

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| H-1 | Confirmed | High | source-verified (`crop-zones.ts:498,540`) |
| M-1 | Corrected (Medium -> Low; fix wrong target) | Low | source-verified (`crop-completion-harvest.ts:700`) |
| M-2 | Invalidated (stale citation; values already published) | - | source-verified (`observe-views.ts:2063-2082`, `observe-alerts.ts:2917-2990`) |
| L-1 | Corrected (documented design; fix retargeted) | Low | source-verified (`soil-grading.ts:397-410,453-464`) |
| L-2 | Corrected (scope; fix would regress trap mitigation) | Low | source-verified (`crop-completion-harvest.ts:267,863`) |
| NEW-01 | New - zoned harvest skips the grading factor | High | source-verified (`crop-zone-commit.ts:433-500`, `crop-zones.ts:991-1130`) |
| NEW-02 | New - zoned planting skips compaction uplift | Medium | source-verified (`crop-zones.ts:466-547`, `crop-completion.ts:1187-1238`) |

Counts: confirmed 1, corrected 3, invalidated 1, new 2. Nothing needed runtime probing; no counterfactual profit run was performed (runtime not re-probed).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H-1 | High | OPEN | Still hardcoded: `plantZone` passes `soilClassMultiplier: 1` at `crop-zones.ts:501` and `:543`, and the zone plant commit (`crop-zone-commit.ts:645-860`) writes no class. No FIX-* in the register covers zoned planting. |
| M-1 | Low | BY-DESIGN | Single deliberate application: the class enters stand potential at `crop-completion.ts:810,1039` (via `yield.ts:20`), and harvest passes `soilClass: undefined` on purpose (`crop-completion-harvest.ts:699-700`) to avoid a second 0.72x. The zoned residual is NEW-01. |
| L-1 | Low | BY-DESIGN | Documented intent: the within-horizon window is the default (`lat.md/crops.md:19`); the three-season rule runs only on an explicit request (`soil-grading.ts:453-464`) and the reasons stay distinct (`:500-502`). |
| L-2 | Low | BY-DESIGN | The gate is the rock trap's purpose: `rockIngestionOutcome` returns zero damage when `trapEngaged` (`harvest.ts:517-528`) and `rockPresent` derives from stone load (`crop-completion-harvest.ts:863`); an independent roll would remove trap protection. |
| NEW-01 | High | OPEN | `settleZonedHarvest` (`crop-zone-commit.ts:294`) never applies `soilGradingQualityFactor`; its only caller is the whole-field path (`crop-completion-harvest.ts:699`). FIX-ZONED-SETTLE closed moisture/grade/combine/storage/straw/nutrients, not soil grading. |
| NEW-02 | Medium | OPEN | The zone plant commit (`crop-zone-commit.ts:645-860`) updates only zones; no wet-ground `compactionUplift` or +0.15 saturation base is written, unlike `crop-completion.ts:1187-1238`. No register fix. |

M-2 was invalidated in the enhancement pass (the observation fields are already published, `observe-views.ts:2063-2082`), so it carries no disposition.

Counts: 6 dispositioned - 0 fixed, 0 duplicate, 3 by-design, 0 deferred, 3 open, 0 needs-runtime.
<!-- closure-pass:end -->
