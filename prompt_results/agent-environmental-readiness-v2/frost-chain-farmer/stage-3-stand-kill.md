# Stage 3 — Stand kill

See [README.md](README.md). This stage asks whether a frost event kills tender stands through a real factor that mutates the stand, not just a notice.

## What works

- `timing-curves.ts#frostKillFactor` (`:208-223`) now uses `slope = hardened ? 12 : 3`; tender hardiness is 0 (`agronomy.ts#hardinessThresholdC`, `:172-183`, default 0), so a tender stand dies at min temp ≤ −3 °C. The prior audit's unreachable −6 °C threshold is resolved.
- A seed-1 pure-function probe: minimum tMin is **−10.9 °C (day 310)**, with **92 days ≤ −3 °C**, so the kill threshold is genuinely reachable in-season; `frostKillFactor(tender, −3) = 0`.
- `frostKillGate` (`agronomy.ts:314-325`) adds the structural buffer + guard buffer before calling `frostKillFactor`; the kill branch at `agronomy.ts:1051-1065` sets `failedStand = true`, `killCause:'frost'`, and the failed-stand mutation at `:1123-1136` writes `stage:'failed'`, `dailyQuality:0`, `cumulativeQuality ≤ 0.02` — real state.
- **Graded** damage now settles: `gradedFrostFactor` (`:1059`) multiplies `thermalQuality` at `:1204-1208`, so 0 < factor < 1 reduces cumulative quality without killing. [[lat.md/crops#Planting timing and weather losses]]
- `frostDamagePct` telemetry (`:1174-1176`) is visible in `get_field_status` and `observe-alerts.ts:837-844`.

## What is broken / missing for an agent

1. The active `frost` event forces `frostKillMinC = Math.min(localWeather.tMinC, -2)` (`src/farmbench/engine/agronomy-field-weather.ts:68-70`), i.e. at most −2 °C → `frostKillFactor = 0.33` (graded injury, **no kill**). Event-driven kill relies on natural extremes, not the event itself; a shoulder-season frost event can never kill a tender stand on its own.
2. Hardened crops use `hardiness = -5` and slope 12 (`agronomy.ts:172-183`, `:221`), needing ≤ −17 °C — effectively unreachable; winter-kill is inert even though the code path exists.
3. The kill is still binary at the stand level; graded damage works but does not publish an explicit `frostInjuryPct` separate from `frostDamagePct`.

## How to fix

- Map the `frost` event's severity to a forced low cold enough to cross the kill threshold for tender crops (e.g. `min(tMin, -3 - severityBonus)`), and add a seeded assertion that an armed vs unarmed tender stand diverges on a frost-event night.
- Recalibrate hardened hardiness/slope to a reachable winter-kill band, or remove the dormant path.
