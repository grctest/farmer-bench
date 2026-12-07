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
