# Yield monitor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-04-yield-monitor.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Harvest is a Guided Farm chore and the monitor can be bought through a generic tool, but no yield estimate, error band, variety comparison or strip-trial card exists, so the monitor has nothing to improve on screen.

## What the prompt asks for

- Buy and install a field-bound yield monitor with price, accuracy, install hours and lifetime visible.
- A noisy yield estimate with a published error band - never false precision or hidden truth.
- The estimate changing a real decision: strip-trial read, harvest-location choice or variety comparison.
- Honest NAV pricing, persistence through the year boundary, and canonical yield untouched.
- Refuse duplicate or unbound installs without taking cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Monitor Shop card | no | partial | no | `ShopDialog` has no Sensors tab; `buy_sensor` generic tool |
| Install bound to a field | no | partial | no | `buy_sensor` schema; no UI explanation |
| Pass yield estimate with band | no | partial | no | Harvest result text in `JournalPanel`; `record_block_yield` exists as a tool; no band display |
| Variety comparison | no | no | no | No variety table anywhere |
| Strip-trial card with confidence | no | partial | no | Strip-trial tools exist in the catalog; no result panel |
| Harvest-location suggestion | no | no | no | No suggestion joins yield estimate and window |
| NAV residual counted once | no | no | no | No sensor asset in NAV breakdown |

## Gaps

- The monitor is undiscoverable in the Shop and invisible in Holdings.
- Yield numbers never appear with a band; the harvest toast is a code sentence.
- There is no variety or strip-trial surface in either island.
- Nothing suggests harvest order from yield estimates.
- Sensor residual and lifetime are not projected.

## Proposed UX

- **Sensor Shop tab:** monitor card with price, accuracy, `field device - one field`, install hours, lifetime and an honesty note ("you see an estimate, not the true yield").
- **Field sensors strip:** monitor chip and last pass estimate.
- **Pass yield card** after harvest: estimated bu/ac (or the crop's unit) with ± band, a confidence word and a `monitor-backed` chip.
- **Variety comparison table:** rows per variety with estimate, band and a plain verdict ("no clear difference - bands overlap" / "B looks higher - bands separated").
- **Strip-trial card:** per-year and pooled estimates with an 80% interval, confidence label (low/moderate/high/none) and what would raise confidence.
- **Harvest-location suggestion:** "Harvest field B first - its estimated yield is higher and its window is shorter", with the numbers behind it.
- **Primary flow:** harvest → pass estimate with a wide band → buy/install → next pass band narrows → compare varieties or read a trial → choose the next field.

## Data and server needs

- Extend the `sensors` projection with the monitor and per-pass yield estimates `{fieldId, day, cropId, estimate, unit, band, confidence}`.
- Add a `stripTrials` projection: trial id, crop, varieties, per-year means, pooled estimate, interval, confidence and replicates needed.
- Return structured `details` on harvest entries with the estimate and band.
- Include sensor residual value in `navBreakdown`.
- Keep hidden yield draws, noise multipliers and trial statistics server-side.

## Accessibility

- Estimates always pair a number with a band and a word.
- Units follow the crop (bu/ac, lb/ac, kg) with tabular figures.
- Comparison verdicts are text, not colour-only; charts have text summaries.
- Dialogs trap focus; purchases are announced.
- Reduced motion disables bar animations.

## Acceptance criteria

- [ ] A student can buy, install and read a monitor without reading JSON or a tool name.
- [ ] Yield is always an estimate with a band; hidden truth is never shown.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] The estimate changes a real variety, strip-trial or harvest decision.
- [ ] The purchase posts once, persists through the year boundary and is counted once in NAV.
- [ ] The canonical yield record is unaffected by the device.

## Core dependencies (out of scope)

- Hidden yield draws, noise multipliers, strip-trial statistics and residual valuation are engine-owned; the UI displays only published estimates and bands.
- Sensor catalog rows are content; the UI reads them.
- Harvest yield settlement is owned by the crop system; the monitor observes it but cannot change it.
