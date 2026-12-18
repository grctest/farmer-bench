# Findings and fixes — wet-traffic compaction (re-run)

**Verdict: READY-WITH-GAPS.** The two suspected dead/advisory seams from the matching
audit are **resolved in current source**: `compactionUplift` is a live settlement helper and
harvest/infiltration both read the persisted `field.compaction` written by traffic. The
remaining findings are calibration, granularity, reachability and evidence gaps, not a
broken core loop.

Severity counts: **High 0 · Medium 5 · Low 2**. All findings are **source-verified** in this
checkout unless labelled doc-stated; no runtime/provider probe was re-executed.

---

## Resolved since prior audit

The prompt's post-remediation note says "the suspected dead compaction helper and divergent
yield-factor reader are resolved; persisted compaction is live." This re-run confirms it
against current source:

- **Dead helper resolved.** `compactionUplift`
  (`src/farmbench/engine/soil-grading.ts:97-123`) has live callers: `compactionAfterPass`
  (`crop-operations.ts:460`) and `soilGradingQualityFactor` (`soil-grading.ts:526-533`).
  Both the till writer (`crop-operations.ts:1837-1956`) and the plant writer
  (`crop-completion.ts:1202-1253`) call it, honour the stamped implement weight via
  `machinePhysicsForOrder` (`crop-operations.ts:384-440`), and persist the result to
  `field.compaction`. This closes prior F6's call-graph half.
- **Divergent reader resolved.** Harvest settlement (`crop-completion-harvest.ts:918-952`),
  the NAV bucket (`scoring.ts:609-620`), the observation explain (`observe-views.ts:3175-3213`)
  and the grid infiltration kernel (`grid-tick.ts:1023-1026` → `kernels.ts:54-62`) all read
  the same persisted `field.compaction`. There is no parallel compaction model.
- **Not resolved / still open from the prior audit:** prior F1 (no paired counterfactual),
  F2 (0.85 cliff), F3 (whole-field/at completion), F4 (no real freeze-thaw relief), F5
  (yield floor vs infiltration), and the *documentation* half of prior F6 (stale comment).
  These are restated below with current line numbers.

---

## Medium findings

### F2 [Medium] Wet response is a cliff, and it sits above the trafficability gate

- **Where:** `src/farmbench/engine/crop-operations.ts:448-466`
  (`compactionAfterPass`: `wfps > 0.85 ? compaction + 0.15 : compaction`) and
  `src/farmbench/engine/soil-grading.ts:108-117` (`wetness > 0.85`). Contrast
  `src/farmbench/engine/soil.ts:404-412,466-476` (trafficability closes at WFPS ≥ 0.75 or
  available-water ≥ 0.85).
- **Why:** identical soils just below/above 0.85 get very different compaction, and the
  band 0.75–0.85 is declared *untrafficable* yet priced as *dry* if forced. A marginal
  wet-window decision flips abruptly instead of scaling with how wet the soil is.
- **Fix:** replace both binary gates with one continuous wetness ramp (e.g. smoothstep
  0.70–0.90) feeding the flat wet base and the weight/pressure uplift; align the onset with
  `TRAFFICABILITY_MAX_WFPS` so a forced pass in the 0.75–0.85 band already accrues wet
  compaction. Reuse a single exported helper so the gate and the charge cannot drift.
- **Evidence:** source-verified.

### F3 [Medium] Compaction charged at completion, whole-field, ignoring zone scope

- **Where:** `src/farmbench/engine/crop-operations.ts:1833-1956` (till,
  `field.compaction ?? 0`, completion-day `field.soil`) and
  `src/farmbench/engine/crop-completion.ts:1184-1253` (plant). `zone-fanout.ts` has no
  compaction path.
- **Why:** a zone-scoped wet pass charges the whole field; a field that drains between
  booking and completion is priced on completion-day soil rather than the soil at the
  pass's own progress time. The charge is not proportional to acres actually worked wet,
  which undercuts the "traffic on wet soil" causality.
- **Fix:** accumulate compaction per zone/acres worked and price each pass using its
  progress-time WFPS; persist both field-mean and per-zone values and have the grid kernel
  mirror the per-cell value rather than one field scalar.
- **Evidence:** source-verified.

### F4 [Medium] Annual freeze-thaw relief is advisory-only, not a state mutation

- **Where:** `src/farmbench/engine/soil-grading.ts:143`
  (`DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9`) and `:150-207` (`deepCompactionCarryover`);
  its only caller `src/farmbench/engine/observe-alerts.ts:2790-2819`
  (`deepCompactionCarryoverAlerts`, including `settlementInput: true` at `:2818`).
- **Why:** the 0.9/year carry is computed and disclosed but never written to
  `field.deepCompaction` at the 365-day boundary — a repo-wide search shows the only writer
  of `deepCompaction` is the till completion handler. No winter soil temperature drives the
  relief. The "until relief is earned" leg is therefore a notice for the multi-year case,
  and the `settlementInput: true` label is misleading.
- **Fix:** apply `deepCompactionCarryover(...).carried` to `field.deepCompaction` in the
  year-rollover/clock-advance path; derive the persistence fraction from observed winter
  minimum soil temperature rather than a flat constant; set the alert's `settlementInput`
  flag only when a settlement reader consumes the carried value.
- **Evidence:** source-verified (call graph + absence of a rollover writer).

### F7 [Medium] Wet-window decision is likely unreachable under shipped seeds

- **Where:** `lat.md/weather.md:80` (doc-stated: "in the shipped seed profiles
  non-trafficable days are freeze-driven because the wet threshold is rarely reached") and
  the higher compaction onset in `crop-operations.ts:459` / `soil-grading.ts:108`.
- **Why:** the trafficability wet gate (WFPS ≥ 0.75) is rarely hit on shipped seeds; the
  compaction wet branch (WFPS > 0.85) is strictly higher still. A fixed-seed agent (e.g.
  `--seed 1`) may never face a wet-vs-dry pass decision, so the lens cannot be exercised or
  learned in a normal season. This pass did **not** re-probe runtime (per operator
  constraint), so reachability is inferred from docs and constants, not measured.
- **Fix:** publish/select a wet-regime or saturated-opening scenario (or a seed known to
  flood in-crop-season) so WFPS > 0.85 is reachable, and surface a wet-window reachability
  readout on field status; alternatively lower the compaction onset into the attainable
  0.75–0.85 band as part of F2.
- **Evidence:** doc-stated + source-verified constants; not-runtime-probed.

### F1 [Medium] No paired wet-vs-dry traffic counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:22-28`
  (`ENVIRONMENTAL_LENSES`), `:80-87` (`compaction_stone`), `:775-782`
  (heavy-rain crusting uses "field.compaction + soil N"), `:1053-1059`
  (mud-trafficability-machine-wear pairs compaction + machine wear), `:1612-1624`
  (`COUNTERFACTUAL_LENSES`). No lens id keys on `wet-traffic-compaction-farmer` and there is
  no `traffic_dry_window`/`traffic_wet_window` pair.
- **Why:** existing lenses compare low vs high *static* compaction; none prices the
  incremental yield/cash cost of choosing a wet pass over a dry window. The benchmark has
  no committed evidence that this narrow decision has a measurable NAV consequence.
- **Fix:** add a declarative fixed-seed lens with `traffic_dry_window`/`traffic_wet_window`
  arms, a saturated opening transform, a multi-week horizon and a NAV metric; register it
  in `COUNTERFACTUAL_SPECS` and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + prompt note.

---

## Low findings

### F5 [Low] Yield floor saturates before the infiltration modifier

- **Where:** `src/farmbench/engine/soil-grading.ts:213-218` (`compactionYieldFactor` floor
  0.75 at compaction ≥ 0.417) vs `src/farmbench/engine/spatial/kernels.ts:54-62`
  (`infiltration *= 1 - 0.5 * compaction01`, reaches 0.5 only at compaction = 1).
- **Why:** one persisted value drives two different curves; the yield penalty stops
  growing well before the infiltration penalty, so the "degrades infiltration and yield"
  claim is only qualitative past ~0.42.
- **Fix:** align the curves (same slope/range) or publish both factors side by side in the
  field observation so the agent can see the split and plan relief accordingly.
- **Evidence:** source-verified.

### F6 [Low] Stale "advisory" comment and an enabling tool that does not disclose the value

- **Where:** `src/farmbench/engine/soil-grading.ts:127-129` still says "`compactionUplift`
  is advisory and not read by settlement," contradicted by the live call at `:528`; and
  `DEEP_COMPACTION_ENABLING_TOOL = 'get_soil_report'` (`:134`) / the carryover alert message
  (`observe-alerts.ts:2809`) point to `get_soil_report` (`observe.ts:905-1142`), which
  returns soil tests, class and texture prior but **not** `deepCompaction`/`rootingDepthCm`
  (those appear only in the field observation, `observe-views.ts:3417-3425`).
- **Why:** an agent following the enabling-tool hint cannot see the value it was told to
  review, and the commentundermines trust in which helper is live. `lat.md/environmental-systems.md:39`
  repeats the stale "projections advisory" framing without naming the live settlement caller.
- **Fix:** rewrite the comment and the doc line to name `soilGradingQualityFactor` as the
  live caller; either add `deepCompaction`/`rootingDepthCm` to `get_soil_report` output or
  change the alert's enabling tool to `get_field_status`/`get_observation`.
- **Evidence:** source-verified.

---

## Verified working (no finding)

- source-verified `compactionAfterPass` derives wet compaction from live dynamic WFPS,
  implement weight, tyre pressure and lane confinement, clamped to 0.25
  (`crop-operations.ts:448-466`, `soil-grading.ts:97-123`).
- source-verified the stamped implement weight wins at both writers
  (`machinePhysicsForOrder`, `crop-operations.ts:384-440`; `crop-completion.ts:1189-1201`).
- source-verified the value persists on `field.compaction` and reaches
  `compactionYieldFactor` through `soilGradingQualityFactor` at harvest and in observation
  (`crop-completion-harvest.ts:918-952`, `observe-views.ts:3175-3213`).
- source-verified the grid infiltration kernel reads the same persisted value
  (`grid-tick.ts:1023-1026`, `kernels.ts:54-62`).
- source-verified tillage retention, cover rooting and a bound `deep_till` order relieve
  compaction (`crop-operations.ts:1901-1956`, `1914-1950`; `registry-work-orders.ts:480-546`;
  `soil-grading.ts:538-546`).
- source-verified trafficability and work-window gates refuse/pause heavy work, and
  `trafficOverride` prices extra mud fuel/wear (`work-windows.ts:189-329`;
  `registry-work-order-planting.ts:886-896`; `scheduler/index.ts:1809-1845,2553-2569`).
- doc-stated / source-verified orientation: `get_field_status` publishes compaction, WFPS,
  soil water, trafficability and reason (`observability.ts:498,588-648`).

## Method notes

No tests, dispatcher probe, or live model/provider call were run; all conclusions are from
reading current `src/` and non-test `lat.md` docs. Constants were not changed. The target
folder's prior report was treated only as a historical lead and re-verified line by line.
