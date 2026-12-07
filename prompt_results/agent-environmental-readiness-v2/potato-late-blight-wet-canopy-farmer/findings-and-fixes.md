# Findings and fixes — potato late-blight wet-canopy farmer

Ranked by severity. Counts: Critical 0, High 1, Medium 2, Low 2.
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

## FB-PLB-03 [Low] — No paired fixed-seed counterfactual for the profit claim

- **Evidence class:** source-verified (absence); economics not re-probed.
- **File/symbol:** repo-wide (no harness found); value path at
  `src/farmbench/engine/crop-quality.ts:23`.
- **Why:** The "protected field earns more" claim cannot be checked without
  running two seeded seasons, which was not authorized. Source arithmetic can
  prove a discount applies, not that protection is net-profitable.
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

## FB-PLB-05 [Low] — `potatoBlightPressure` accepts unclamped stage

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts:84-92`.
- **Why:** `canopy[input.stage]` is typed by `CropStage` but a persisted stand
  with an unexpected stage string yields `undefined`, making the result `NaN`
  before the final clamp (clamp of NaN stays NaN).
- **Exact fix:** `const canopyWeight = canopy[input.stage] ?? 0;` and use it.
- **Positive regression:** valid stage → unchanged output.
- **Negative regression:** persisted garbage stage → returns 0, no NaN.
