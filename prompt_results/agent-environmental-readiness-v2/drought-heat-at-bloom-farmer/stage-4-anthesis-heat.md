# Stage 4 — Anthesis heat

Does extreme heat during bloom destroy pollination?

Verdict: **Functional, but the kill gate is over-aggressive and inconsistently calibrated.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A | Engine physics. |
| Registration/availability | Live | `src/farmbench/engine/agronomy.ts:1790-1823`. |
| Handler | Live | `floweringHeatYieldFactor` (`src/farmbench/engine/timing-curves.ts:699-717`). |
| Engine mutation | Live | Yield factor folded into stand quality; stand kill at `agronomy.ts:1902-1913`. |
| Scheduler/Night caller | Live | Agronomy tick; `floweringHotDays` increments on the night phase (`agronomy.ts:1799-1803`). |
| Persisted state/invariants | Live | `failedStand`/`killCause = 'heat'` (`:1911-1919`). |
| Observation/alert | Live | Heat outlook `events.ts:136-155`. |
| Ledger/NAV | Live | Failed stand → no harvest. |

## Per-stage trace

- Per-crop heat rules: `FLOWERING_HEAT_RULES` (`src/farmbench/engine/timing-curves.ts:624-696`). Corn 32 °C / 1 day; soybean 32 °C / 4 days; small grain 32 °C / 1; sorghum 38 °C / 1; sunflower 36 °C; pumpkin 32 °C / 2; canola 30 °C.
- Yield factor: `max(0, 1 - (lossPctPerDay/100) * hotDays)` above threshold and after `minimumHotDays` (`:712-716`).
- Kill gate: at flowering, if `tMaxC > heatDomeTriggerC` and `floweringHotDays >= HEAT_DOME_REQUIRED_HOT_DAYS`, the stand fails with `killCause = 'heat'` (`src/farmbench/engine/agronomy.ts:1902-1913`).
- `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`src/farmbench/engine/events.ts:531`).
- The heat-dome event also arms at 32 °C for one July day (`events.ts:524-580`; `calibrated-weather.ts:358-362` records the live-vs-declared divergence).

## Gaps

- The kill path ignores each crop's `minimumHotDays`: soybean (4-day curve) and pumpkin (2-day curve) are killed after a single hot night, because the kill gate only checks the global `HEAT_DOME_REQUIRED_HOT_DAYS` (1). See [F34-03](findings-and-fixes.md).
- The comment at `agronomy.ts:1908-1910` still claims "at least five consecutive days" and "35 C for corn", but the live rule is 32 °C and one day (`timing-curves.ts:626`, `events.ts:531`). Stale documentation. See [F34-04](findings-and-fixes.md).
- `floweringHeatFactor` (`timing-curves.ts:275-287`) is a corn-hardcoded wrapper with no production caller. See [F34-05](findings-and-fixes.md).
