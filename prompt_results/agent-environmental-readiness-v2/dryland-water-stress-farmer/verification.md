# Verification — dryland-water-stress farmer

## Method

Static audit of cited `lat.md` sections and source files (read + grep).
**No benchmark run was executed** in this environment; `/tmp/opencode/audit-brief.md`
was absent, so the prompt's §6 spec was the authority.

## Static checks performed

| Check | Result |
|---|---|
| `yield.ts#WATER_STRESS_KY` is stage-weighted and used | Yes — via `etDeficitYieldFactor` in `agronomy.ts#etWaterQualityFactor` |
| `yield.ts#etDeficitYieldFactor` reaches the agronomy tick | Yes — `agronomy.ts:1939-1947` |
| `yield.ts#waterStressFactor` has no production caller | Confirmed advisory — `authority-map.ts:140` |
| `soil.ts#waterStress` used as a live channel | Yes — `agronomy.ts:1942` (flat, stage-independent) |
| `soil.ts#updateSoilWithFlux` updates water from precip/ET/drainage | Yes — `soil.ts:518-659` |
| `agronomy.ts#createAgronomySystem` steps soil water and ET daily | Yes — per tick (÷4), `agronomy.ts:1943-1945` |
| `weather.ts#cropCoefficient` uses the crop id | **No** — stage band only (W-02) |
| `irrigated` flag adds water | **No** — only discounts potential ET by 15% (W-01) |
| Rainfed isolation enforced by engine | **No** — agent choice (W-05) |

## Not verified dynamically

- How much of seed-1 profit is water vs nutrient (W-07). Probe: same seed with a
  forced drought event on/off, compare harvested bushels.
- Whether the default seed expresses drought at all (inherited caveat).

## Suggested operator commands

```bash
bun run dev -- --seed 1
# compare a rainfed field against one with a forced drought event; log ETa/ETm
```

## Enhancement pass

Re-verified against current source: `etWaterQualityFactor`/`etWaterQualityCounterfactual` (`agronomy.ts:166-245`), `irrigated` flag (`:1934-1947`), `cropCoefficient` and stage bands (`weather.ts:1661-1676`), `waterStress` (`soil.ts:667-674`), `updateSoilWithFlux` ET (`soil.ts:518-589`), soil-flux call (`agronomy-field-weather.ts:321-328`), spatial ET (`spatial/grid-tick.ts:708-722`, `:1228`), `WATER_STRESS_KY`/`waterStressCropIdFor`/`etDeficitYieldFactor` (`yield.ts:195-324`).

Queries: `updateSoilWithFlux\(|et0Mm` (scoped to `agronomy.ts`); `dayEt0Mm`; `export function waterStress|WATER_STRESS_KY|waterStressCropIdFor|etDeficitYieldFactor|kyForCropStage`; `waterStressFactor` (all scoped to `src/farmbench`).

Dispositions: W-01-W-07 all confirmed; NEW-01 added (Medium: `cropKc` scales ETm but not ETa or the soil-water demand, biasing the Ky ratio by `1/Kc`). No invalidation. Not re-probed: seed-1 water-vs-nutrient profit split, whether the default seed expresses drought. Evidence classes: source-verified for every claim; no runtime probe.
