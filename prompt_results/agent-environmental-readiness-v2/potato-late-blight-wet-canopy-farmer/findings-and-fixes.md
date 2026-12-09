# Findings and fixes — potato late-blight wet-canopy farmer

Ranked by severity. Counts: Critical 0, High 1, Medium 3, Low 3 (after the
enhancement pass; original counts were Critical 0, High 1, Medium 2, Low 2).
No finding is invented; each cites current source. Evidence class in brackets.

## FB-PLB-01 [High] — Spray/variety does not change persisted blight pressure

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/agronomy.ts:1511-1514`
  (`fieldCropQuality` is the only writer); `src/farmbench/engine/crop-quality.ts:1996`
  (`potatoBlightTimingAdjustment`).
- **Why:** The field readout shows `field.cropQuality.blightPressure`, but a
  completed fungicide only changes the harvest timing multiplier. An agent that
  sprays and re-reads pressure sees no feedback, and there is no resistant
  variety input in the traced path. The lens's "intervention changes pressure"
  stage is therefore only half implemented.
- **Exact fix:** After a completed `spray_field` for a potato stand, reduce
  `field.cropQuality.blightPressure` by a bounded protectant share (e.g.
  `Math.max(0, pressure * (1 - efficacy))`) in `crop-operations.ts` spray
  completion, or explicitly document that pressure is weather-only and rename
  the readout to `weatherBlightPressure` so the semantics are not misleading.
  Add a variety resistance field to `varieties.ts` and fold it into
  `potatoBlightPressure` or the quality multiplier.
- **Positive regression:** potato field, pressure 0.6, spray fungicide in window
  → persisted pressure drops or readout is renamed; harvest grade improves.
- **Negative regression:** non-potato spray, or spray outside window → pressure
  unchanged; dry-season field with no spray → unchanged.
- **Re-verified:** `agronomy.ts:1485-1497` (pressure input) and `:1511-1514`
  (the only pressure write via `fieldCropQuality`, `crop-quality.ts:1131-1135`);
  `potatoBlightTimingAdjustment` at `crop-quality.ts:1996-2030`. No
  `blight`/`cropQuality` write exists in `crop-operations.ts`, so the spray
  completion still cannot change persisted pressure (source-verified).
- **Improved fix:** do not add a new variety field - disease resistance already
  exists. `catalog/varieties.ts:182` maps `disease_resistance_pct` into
  `diseaseResistance`, and `crop-completion.ts:1063` already consumes it as
  `pestWeight` for the stand quality product. Thread the same
  `resolveVarietyTraits(...).diseaseResistance` (`crop-completion.ts:415`) into
  the `potatoBlightPressure` call at `agronomy.ts:1487` as a bounded multiplier
  on the weather term, and have a completed in-window fungicide reduce the
  persisted pressure at the next Night write (or explicitly rename the readout
  to `weatherBlightPressure`). Regression scenarios to add: (a) same seed,
  resistant vs susceptible variety → persisted pressure strictly lower for the
  resistant one; (b) in-window spray → next-Night pressure lower, harvest
  `diseaseFactor` no worse; (c) non-potato stand → no pressure write; (d)
  invariant at `invariants-sensing-marketing-water.ts:152-153` still holds for
  both 0 and 1.

## FB-PLB-02 [Medium] — Pressure is instantaneous, not accumulated wet-canopy days

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts:63-102`,
  `src/farmbench/engine/agronomy.ts:1511-1514`.
- **Why:** Each Night overwrites `cropQuality`, so one mild wet night can spike
  pressure and a following dry night erases it. The lens describes "mild wet
  canopy days" (a history), and orientation exposes no wet-day counter.
- **Exact fix:** Persist an exponentially-weighted accumulation, e.g.
  `next = clamp(0.9 * prior + 0.1 * dailyPressure, 0, 1)`, in `agronomy.ts`
  instead of overwriting; expose `wetCanopyDays` and `priorPotatoSeasons` on the
  field view.
- **Positive regression:** three consecutive wet mild nights → pressure rises
  monotonically and stays elevated after one dry night.
- **Negative regression:** single wet night then long dry spell → pressure
  decays toward zero.
- **Re-verified:** `agronomy.ts:1511-1514` overwrites `cropQuality` every Night
  with the instantaneous `potatoBlightPressure` value; `crop-quality.ts:63-102`
  has no history input beyond `priorPotatoSeasons` (source-verified).

## FB-PLB-03 [Low] (scope corrected) — No paired fixed-seed counterfactual for the profit claim

- **Evidence class:** source-verified (absence); economics not re-probed.
- **File/symbol:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1611`
  (`COUNTERFACTUAL_LENSES` - the generic fixed-seed lens harness exists, but it
  registers no potato-blight lens); value path at
  `src/farmbench/engine/crop-quality.ts:23`.
- **Why:** The "protected field earns more" claim cannot be checked without
  running two seeded seasons, which was not authorized. Source arithmetic can
  prove a discount applies, not that protection is net-profitable.
- **Correction (enhancement pass):** the original "repo-wide (no harness
  found)" scope is stale. A priced fixed-seed counterfactual harness now exists
  (`COUNTERFACTUAL_LENSES`, 120 lenses, e.g. `rainfall-regime-farmer` at
  `lifecycle-drivers-environmental.ts:783`), but a search of that file for
  `potato|blight` returns nothing, so the blight spray-vs-no-spray pair is still
  absent. The finding's substance stands; only its scope was wrong
  (source-verified).
- **Exact fix:** Add a scripted scenario pair (same seed, one sprayed in window,
  one not) that reports lot value, spray cost and NAV delta.
- **Positive regression:** protected run NAV > unprotected run NAV on a wet
  seed.
- **Negative regression:** dry seed → identical results (spray never pays).

## FB-PLB-04 [Medium] — Rotation memory is season-count only, not interval-aware

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts:93-96`.
- **Why:** `priorPotatoSeasons` counts potato records but ignores *how recent*
  they were. Three potato seasons ten years ago weigh the same as last year,
  so rotation memory does not reflect pathogen decline with interval.
- **Exact fix:** Weight each prior potato season by recency, e.g.
  `sum(0.9 ** yearsAgo)`, and pass the weighted value from `agronomy.ts`.
- **Positive regression:** potato last year → higher pressure than potato five
  years ago at identical weather.
- **Negative regression:** no potato history → rotation term exactly 0.
- **Re-verified:** `crop-quality.ts:93-96` - `priorPotatoSeasons * 0.08` capped
  at 0.25, with no recency weight and no per-season de-duplication (two records
  in one year count twice; four or more seasons saturate). The general rotation
  path does price interval (`ROTATION_INTERVAL_YEARS`, 3 years for potato, in
  `refinedRotationQualityFactor`), but that factor feeds stand quality, not
  blight pressure (source-verified).

## FB-PLB-05 [Low] — `potatoBlightPressure` accepts unclamped stage

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts:84-92`.
- **Why:** `canopy[input.stage]` is typed by `CropStage` but a persisted stand
  with an unexpected stage string yields `undefined`, making the result `NaN`
  before the final clamp (clamp of NaN stays NaN).
- **Exact fix:** `const canopyWeight = canopy[input.stage] ?? 0;` and use it.
- **Positive regression:** valid stage → unchanged output.
- **Negative regression:** persisted garbage stage → returns 0, no NaN.
- **Re-verified:** `crop-quality.ts:84-92` declares the canopy table and `:98`
  indexes it unguarded (`canopy[input.stage]`); `CropStage` is a closed union
  (`phenology.ts:98-105`), so only persisted/deserialized state can violate it
  (source-verified). The same `?? 0` guard is cheap insurance for replay of old
  archives.

## New findings (enhancement pass)

### NEW-01 [Medium] — Blight pressure outlives the potato stand and is shown for other crops

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-completion-harvest.ts:222` and
  `:387` (harvest removes only `cropStand`); `src/farmbench/engine/agronomy.ts:1511-1514`
  (only pressure writer, potato-only); `src/farmbench/tools/registry/observability.ts:1074`
  (`blightPressure` published unconditionally from `field.cropQuality`).
- **Why:** Harvest clears the stand but keeps `field.cropQuality`, and nothing
  ever clears `cropQuality` (a search for `cropQuality[:=]` finds only the
  observability read, the Night pressure write and the pest-profile stamp).
  `get_field_status` therefore keeps reporting last season's potato blight
  pressure on a field now growing corn or fallow, and the scout read
  (`field-work.ts:874-883`) keeps sampling it. An agent can be induced to spray
  a non-potato field for a stale number. The cure forecast is correctly gated on
  `cropStand.cropId === 'potato'` (`observe-views.ts:2083`); the status read is
  not.
- **Fix:** on stand removal (harvest/failure/termination) drop `cropQuality`
  from the persisted field, or gate `blightPressure`/`cropQuality` in
  `observability.ts:1074-1076` on the current stand being potato. Do not touch
  the invariant - it already accepts an absent field.
- **Positive regression:** potato season with pressure 0.6 → harvest → plant
  corn → `get_field_status` shows `blightPressure: null`; a new potato season
  starts from the freshly computed value.
- **Negative regression:** mid-potato-season reads still show the live
  pressure; a field that never grew potato still shows `null`; archive replay
  of an old state remains valid.

### NEW-02 [Low] — Protectant branch can score below the unsprayed branch at low pressure

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts:2003-2029`
  (`potatoBlightTimingAdjustment`).
- **Why:** at pressure below 0.3 the unsprayed path returns
  `valueFactor: 1`, while the sprayed-in-window path returns
  `clamp(1 - pressure * 0.1, 0.9, 1)` - e.g. 0.98 at pressure 0.2. The agent pays
  for the fungicide and receives a slightly *worse* settlement factor. The
  crossover is only below the 0.3 action threshold, so the practical exposure is
  small, but the helper is monotone in the wrong direction there and the
  protectant branch should never be dominated by the no-spray branch.
- **Fix:** in the `inWindow` branch return
  `Math.max(1 - pressure * 0.1, pressure < 0.3 ? 1 : 0)` (or simply
  `pressure < 0.3 ? 1 : clamp(...)`), so protection is neutral when there is no
  pressure to protect against.
- **Positive regression:** pressure 0.2 sprayed in window → valueFactor 1,
  equal to unsprayed; pressure 0.5 sprayed → 0.95 > 0.85 unsprayed.
- **Negative regression:** pressure 0.6 unsprayed → still `sample`/0.6; sprayed
  in window → still 0.94/US No. 2; the harvest branch at
  `crop-completion-harvest.ts:993-1003` is unchanged otherwise.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| FB-PLB-01 | Confirmed | High kept; fix improved to reuse existing `diseaseResistance` |
| FB-PLB-02 | Confirmed | same source lines, still instantaneous overwrite |
| FB-PLB-03 | Corrected | "no harness" scope stale; no potato-blight lens in the existing harness |
| FB-PLB-04 | Confirmed | added saturation / duplicate-record precision |
| FB-PLB-05 | Confirmed | unguarded stage index still present |
| NEW-01 | New | stale `cropQuality` shown for non-potato stands (Medium) |
| NEW-02 | New | protectant value factor below unsprayed at pressure < 0.3 (Low) |

Totals: confirmed 4, corrected 1, invalidated 0, new 2. Runtime not re-probed
(seed 42, current ruleset, "standard diversified farm", 365 days); all
dispositions are source-verified.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB-PLB-01 | High | OPEN | `agronomy.ts:1500-1529` is still the only blight-pressure writer; `crop-operations.ts` spray completion writes no `cropQuality`; no register fix covers it. |
| FB-PLB-02 | Medium | OPEN | `agronomy.ts:1526-1529` still overwrites `cropQuality` each Night from the instantaneous value; `crop-quality.ts:63-102` has no accumulation input. |
| FB-PLB-03 | Low | OPEN | Harness exists (`lifecycle-drivers-environmental.ts:1611`) but no potato/blight lens is registered; add the sprayed-vs-unsprayed pair. |
| FB-PLB-04 | Medium | OPEN | `crop-quality.ts:93-96` still counts potato seasons with no recency weight or per-year de-duplication. |
| FB-PLB-05 | Low | OPEN | `crop-quality.ts:98` still indexes `canopy[input.stage]` unguarded. |
| NEW-01 | Medium | OPEN | `crop-completion-harvest.ts:222`, `:387` remove only `cropStand`; `observability.ts:1074-1076` publishes the stale `blightPressure` unconditionally. |
| NEW-02 | Low | OPEN | `crop-quality.ts:2017-2021` sprayed branch `clamp(1 - p*0.1, 0.9, 1)` is below the unsprayed `1` when `p < 0.3`. |
<!-- closure-pass:end -->
