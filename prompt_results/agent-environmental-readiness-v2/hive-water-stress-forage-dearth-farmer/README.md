# Prompt: The hive-water-stress forage-dearth farmer

Audit of whether a colony's daily water draw and a drought-driven nectar
dearth jointly cut honey gain and colony health through the public tool
surface over a 365-day season. Re-derived from current `src/` and `lat.md/`
on 2026-12-29, with fixed-seed (`1`) dispatcher and engine probes.

## Overall verdict

**Ready — the water-stress loop is live, consequential, observable and
profitable end to end after the 2026-12-30 fixes.**

- **Live mechanics:** the per-tick draw scales with colony population, heat
  and drought through the published `colonyWaterDrawLPerTick` helper
  (`runtime-probed`: fresh 4 L colony draws 4 L/day; a 31.3 °C medium-drought
  day draws 5.36 L/day). An exhausted reserve halves nectar and applies a
  net −0.5/tick health debit with daily recovery suppressed
  (`runtime-probed`: 40 ticks dry health 61.5 / honey 0.085 kg vs watered 100 /
  0.221 kg), and `manage_bees action=water` restores the reserve at 1 ¢/L
  behind an idempotency key, billing only the litres the tank accepts
  (`runtime-probed`: 50 L requested at 290 L → 10 L accepted, 10 ¢ charged).
- **Observability and economics:** `get_apiary_quality` names
  `manage_bees action=water` when stressed, the published `forageIndex`
  matches its gate breakdown under drought (0.113 = 0.904 × 0.125),
  `inspect` exposes the 0.3 bloom dearth floor, the high-drought desiccation
  factor is floored at 0.1 instead of zeroing nectar, and a fixed-seed 60-day
  drought window now shows a **+18,290 ¢ NAV delta** for watering
  (`waterSpendCents 296`), with harvested honey traceable and saleable through
  `sell_product`.

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | File/symbol resolved and inspected in the current tree. |
| `runtime-probed` | Executed on fixed seed `1` through the engine/dispatcher; no live model provider. |
| `doc-derived` | Read from the required `lat.md` design docs. |

## Stage reports

- [01-orientation.md](01-orientation.md) — can the agent see water reserve, dearth floor and the next water action?
- [02-draw.md](02-draw.md) — does the tick debit the documented litres from persisted colony state?
- [03-stress.md](03-stress.md) — does a dry colony lose health and nectar gain in dearth?
- [04-refill.md](04-refill.md) — does the water action restore once, cost cash and repeat under a unique id?
- [05-profit.md](05-profit.md) — does a fixed-seed hot dry period show a real loss vs a watered counterfactual?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked defects with exact file/symbol fixes.
- [verification.md](verification.md) — anchor resolution, lat.md links and the probe log.

## Probe summary (seed `1`)

| Check | Result | Evidence |
|---|---|---|
| Fresh colony reserve (`get_observation`) | 4 L persisted, stressed false, cover 1 day, refill 296¢ | `runtime-probed` |
| Draw per tick (`colonyWaterDrawLPerTick`) | 1 L at 20k pop / mild weather; 1.34 L in medium drought + 31.3 °C (5.36 L/day), persisted | `runtime-probed` |
| Empty-reserve stress | nectar × 0.5, health −0.5/tick with recovery suppressed (no masking) | `runtime-probed` |
| 12-tick honey, medium drought | 0.027 kg dry (health 75.5) vs 0.053 kg watered (health 92) | `runtime-probed` |
| 40-tick honey, medium drought | 0.085 kg dry (health 61.5) vs 0.221 kg watered (health 100) | `runtime-probed` |
| Refill 50 L | 50¢, water 0 → 50 L; same id → `ALREADY_APPLIED` | `runtime-probed` |
| Near-full overbuy (290 L + 50 L) | 10 L accepted, 10¢ billed, `newWaterL 300` | `runtime-probed` |
| 60-day drought window honey | 0.196 kg dry (health 0) vs 1.167 kg watered (health 96) | `runtime-probed` |
| 60-day NAV delta (watered − dry) | +18,290¢ (water spend 296¢; colony value 0 → 18,586¢) | `runtime-probed` |
| `forageIndex` vs gate product (medium drought) | 0.113 published = 0.904 × 0.125 gates | `runtime-probed` |
| `get_apiary_quality` water enabling tool | `"manage_bees action=water"` when `waterStressed` | `runtime-probed` |
| High-drought nectar channel | desiccation floored at 0.1 (never zero) | `source-verified` |

## Scope

Lens only: colony water draw, drought-driven nectar dearth, honey gain,
colony health and honey value. Crop agronomy, cattle, poultry, machinery,
home life and post-death succession were inspected only where this loop
required them.

## Method

- Read the required non-test `lat.md` docs (`livestock.md#Apiary`,
  `livestock-systems.md#Species-specific husbandry`, `weather.md#Daily
  weather`, `enterprise-economics.md#Apiary quality`) and `README.md`.
- Traced every prompt-cited symbol in current `src/` and checked callers with
  `rg`.
- Ran five fixed-seed probes under `probes/` (orientation, draw, stress,
  refill, profit); every `.out` file is committed beside its `.ts` script.
- Existing report files in this folder were overwritten; no `prior/` folder
  exists and no `src/`, test, catalog, config or `lat.md/` file was modified.

