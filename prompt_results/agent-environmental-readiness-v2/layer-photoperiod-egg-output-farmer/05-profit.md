# Profit — a fixed-seed season shows a real light and molt revenue gap

## Scope

Does a fixed-seed season show a real revenue difference between maintained and
short-day lighting, with molt correctly suppressing output?

Source: the dispatcher tools
(`src/farmbench/tools/registry/poultry.ts`,
`src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`,
`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`),
the `livestock`/`markets`/`finance` tick systems, and
`src/farmbench/engine/scoring.ts#computeNav` (line 1141).
Docs: `lat.md/enterprise-economics.md#Chains and sale paths`,
`lat.md/livestock.md#Poultry lifecycle and hatchery`.

## What the probe ran (`runtime-probed`)

Probe `probes/probe-profit.seed1.ts`, seed 1, **45-day spring window (days
32–76)**: a single 60-head layer flock, no other enterprises, fed 35 kg
layer-ration every fourth day and watered to the daily need each morning,
collected with `manage_livestock action=collect product=eggs` every day and sold
through `sell_product` every day.

| Policy | Light | Molt | Eggs collected | Egg lots | Egg revenue | Feed cost | Cash Δ | NAV total |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| maintained | 14 h | none | 2,001 | 45 | 55,190 c | 11,833 c | −22,232 c | 22,106,028 c |
| short-day | 8 h | none | 0 | 0 | 0 c | 11,833 c | −77,283 c | 22,046,477 c |
| maintained + molt | 14 h | day 10 | 703 | 45 | 18,959 c | 11,833 c | −60,854 c | 22,067,406 c |

- **Maintained vs short-day**: +55,190 c egg revenue, +2,001 eggs, +45 egg
  lots; NAV +59,551 c. The short-day flock accrued zero product units and every
  daily collect was refused `INSUFFICIENT_INVENTORY` (45/45).
- **Molt suppression**: the same 14 h flock forced to molt on day 10 sold 703
  eggs — 36,231 c less than the unmolted maintained flock, a 66% output cut —
  consistent with the 15% molt multiplier for the 45-day recovery.
- **Sale settlement**: lots were priced from the canonical egg price
  (`EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/automation-effects.ts:75`) and
  reached both cash and NAV; `sell_product` revenue is in `data.revenueCents`,
  and `computeNav` carries the unsold inventory at `valueCents`.

## What is broken or missing

1. **The lighting policy has no cost side (`Medium`, finding 3).** Both policies
   pay the same 11,833 c feed bill; the maintained flock pays nothing for its
   lighting, and the short-day flock saves nothing. The revenue gap is therefore
   pure upside with no trade-off, and 18 h is as free as 14 h.
2. **A winter season is not survivable through the documented water remedy
   (`High`, finding 1).** On seed 1 the opening days freeze the trough; the
   published `manage_water_ops action=heater` remedy sets `waterQuality` while
   the reserve is 0, and `stockWaterOutage` then refuses both water tools
   (`WATER_EMPTY`). The 45-day profit window starts at day 32 to avoid this
   confounding block; a full-winter run cannot keep the flock watered.
3. **A full 365-day dispatcher season was not run.** The 45-day window plus the
   factor sweep bounds every stage; the season claim is for the probed 45-day
   window, not a full year.

## Verdict

**A real, settled revenue difference exists between maintained and short-day
lighting, and molt suppresses output as designed.** The economic comparison is
missing the lighting cost side, and the winter water block prevents exercising
the whole season on the default opening state.
