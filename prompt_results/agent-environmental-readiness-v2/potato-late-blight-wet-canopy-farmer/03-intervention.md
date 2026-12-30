# 3. Intervention

## Scope

Does a timely spray or resistant variety change the persisted pressure rather than
only a notice?

## Design intent (source-verified)

- `src/farmbench/engine/crop-completion.ts#potatoBlightProtectantWindow` (line 1335)
  opens a protectant window of `floweringOrdinal - 10` .. `+ 14` when persisted
  `blightPressure >= 0.3`; a fungicide completed inside it sets `sprayedProtectant`.
- `src/farmbench/engine/crop-quality.ts#potatoBlightTimingAdjustment` (line 2222)
  returns `valueFactor` / `grade`: inside the window it holds `1 - 0.1 * pressure`
  (grade `US No. 2` above 0.6); outside the window it drops to 0.6 / `sample` above
  0.55.
- Whole-field settlement wires both at `crop-completion-harvest.ts:1234-1255`
  and folds `diseaseFactor` into `settledValueFactor` (line 1457).
- `fungicide-blight` exists in `catalog/data/products/crop_protection.json` (labelled
  for potato, 1.2 L/ac max, 7-day PHI). `pestControlRecently` reduces generic
  `infectionPressure` (`crop-zones.ts:2077-2095`).

## Runtime verification (seed 1)

`probes/probe-intervention.seed1.ts` / `.out`:

| Intervention | Persisted `blightPressure` | `infectionPressure` | Harvest timing adjustment |
|---|---|---|---|
| No spray (whole-field) | 0.8875 | 0.8667 | `valueFactor` 0.6 / grade `sample` |
| In-window fungicide (whole-field) | **0.8875 (unchanged)** | 0.26 (0.3× for 21 d) | `valueFactor` 0.92 / grade `US No. 2` |
| Late fungicide (whole-field) | **0.8875 (unchanged)** | 0.8667 | not protected (same as no spray) |
| In-window fungicide (zoned `settleZonedHarvest`) | n/a | n/a | **`sprayedProtectant: false`, `valueFactor` unchanged** |

`potatoBlightPressure` input keys are exactly
`['tMinC', 'tMaxC', 'precipMm', 'stage', 'priorPotatoSeasons']`; there is no spray
or variety parameter.

## What works

- A fungicide sprayed in the flowering −10 / +14 window does change the **settled
  value factor** on a whole-field stand (0.6 → 0.92 at pressure 0.8), which is a real
  state mutation into the lot value, not a notice.
- A late or missing spray settles at the untreated factor, so timing matters.
- `cropSprayWindowAlert` (`observe-alerts.ts:1707-1716`) raises a `spray_field`
  alert at action pressure.

## What is broken (for an AI agent)

1. **Spray never changes persisted `blightPressure`.** It reduces the generic
   `infectionPressure` (0.867 → 0.26) but the potato-blight channel is recomputed
   every Night from weather + rotation only. Because `potatoBlightQuality` is
   multiplied into daily quality unconditionally (`agronomy.ts:1793`,
   `agronomy.ts:2288`), a sprayed canopy keeps taking the full blight quality tax
   all season. The spray only pays at harvest through the timing factor.
2. **The zoned harvest path has no potato branch.** `settleZonedHarvest`
   (`crop-zone-commit.ts:395-700`) handles wheat/barley, dry bean/sunflower and
   corn/soybean disease, but never calls `potatoBlightProtectantWindow` /
   `potatoBlightTimingAdjustment`. On the default zoned field, `sprayedProtectant`
   is always `false` and `diseasePressure` is 0 — the probe shows the same
   `valueFactor` (0.7785972) with and without an in-window fungicide.
3. **No resistant variety is reachable.** `catalog/data/varieties/varieties.json`
   has only `potato_russet_standard` (`disease_resistance_pct: 50`).
   `resolveVarietyTraits` scales generic pest sensitivity at planting
   (`crop-completion.ts:1080`) but `potatoBlightPressure` takes no variety input, so
   no variety choice can reduce blight pressure.
4. **The spray-window alert reads the wrong pressure on zoned fields.**
   `observe-alerts.ts:1695-1715` uses `field.cropQuality?.blightPressure` then
   `stand.infectionPressure`; both are absent for zoned stands, so the alert never
   opens for the default potato field.

## Fix

- Feed a treated-suppression factor into `potatoBlightPressure` on the Night pass
  (e.g. multiply `(0.75 * temperature * moisture)` by `recentFungicide ? 0.3 : 1`,
  reusing `sprayControlRecently`), so a completed spray changes the persisted
  `field.cropQuality.blightPressure` and the `potatoBlightQuality` daily penalty.
- Add a potato branch to `settleZonedHarvest` mirroring
  `crop-completion-harvest.ts:1234-1255` using the zone stand's blight pressure.
- If a resistant variety is intended, add at least one potato variety row and thread
  its `diseaseResistance` into `potatoBlightPressure`; otherwise remove the
  implication from the lens.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **timing adjustment works on whole-field; spray has no persisted-pressure
  effect anywhere, and no effect at all on the default zoned harvest**
