# Thermal index early warning - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd observation publishes THI, wind-chill, the humidity-adjusted heat threshold and heat/cold danger flags, and the care wizard warns on both dangers, but the dashboard shows only the word "Heat danger" on the map tile: there is no thermal card with gauges and named bands, no band legend, no danger card with responses, no advisory answered state and no season band calendar.

## What the prompt asks for

- See the heat index and wind-chill on the herd card, computed from today's weather, with danger bands and thresholds in words.
- Understand each band: what caution, danger and extreme mean for intake, milk and condition without knowing THI arithmetic.
- Act on the flag: when a danger flag fires, the card offers the response that reduces it and the response changes herd state.
- Deliver in time: the warning reaches the player the day it can still be answered, and the journal records when it fired and whether it was answered.
- Trust the source: each index is labelled a weather-derived index, separate from the herd's observed condition.
- Learn the thresholds: a season view of days in each band and what the responses bought.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Heat and cold indices on the herd card with bands and thresholds | partial | partial | partial | Computed per herd (`src/farmbench/engine/observe-views.ts:3548-3572`) and typed (`src/farmbench/engine/observe.ts:1274-1278`); `get_herd_status` reports a thermal block (`src/farmbench/tools/registry/foundation.ts:569-593`); the herd page has no thermal section (`src/_astro/src/game/herd-plan.ts:128-235`) and the board shows only "Heat danger" (`src/_astro/src/components/game/farm-board.tsx:102-107`) |
| Band separated from herd response | no | partial | no | `HerdTile` carries only `heatDanger` (`src/_astro/src/game/view-model.ts:42-60`, `174`, `214`); the Condition gauge shows health, not a response to heat or cold (`src/_astro/src/components/game/animals-desk.tsx:355-382`) |
| One-line meaning per band in herd terms | no | no | no | Band names and thresholds exist as constants (`HEAT_DANGER_THI`, `COLD_DANGER_WINDCHILL_C` - `src/farmbench/engine/livestock-depth.ts:255-257`) but no copy explains them; the glossary has no thermal entry (`src/_astro/src/game/glossary.ts`) |
| Danger flag accompanied by a response | partial | partial | no | The risky-herd suggestion offers `water` for heat or `husbandry-bedding` for stale bedding (`src/_astro/src/game/suggestions.ts:222-258`); the care wizard warns on both dangers (`src/_astro/src/game/season-plan.ts:193-198`); heat-window alerts exist only for layers and feedlots (`src/farmbench/engine/observe-alerts.ts:1604-1660`) |
| Warning fired/answered recorded in the journal | partial | partial | no | Alerts reach the journal alerts tab as a truncated list (`src/_astro/src/components/game/journal-panel.tsx:346-360`); no answered/declined state is written or shown |
| Herd exposure strip (outside, shade, housed) | no | no | no | `shelterKind` is on the herd observation (`src/farmbench/engine/observe.ts:1274-1310`) but no surface groups stock by it |
| Season band calendar with outcomes | no | no | no | `buildSeasonRecap` has no thermal section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Seven-day band forecast | no | no | no | A seven-day weather outlook is already on the wire (`src/_elysia/app/src/sessions/observation.ts:1114-1145`; `src/_elysia/app/src/protocol.ts:1163-1166`) but only the Water desk reads it (`src/_astro/src/components/game/water-desk.tsx:356-359`) |
| Empty state | no | n/a | n/a | No thermal surface owns one |
| Accessibility: names and icons, text value, units, reduced motion | no | no | no | No thermal surface; the gauge component and tablist exist elsewhere (`src/_astro/src/components/game/animals-desk.tsx:645-674`) but nothing thermal uses them |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **`coldDanger` never reaches the board or suggestions.** `herdAlerts()` checks `heatDanger`, `beddingDry` and `withdrawalBlocked` only (`src/_astro/src/components/game/farm-board.tsx:102-107`), and the herd suggestion checks `heatDanger` only (`src/_astro/src/game/suggestions.ts:222-258`), although the care wizard reads both (`src/_astro/src/game/season-plan.ts:193-198`).
- **Indices without band words.** `thi`, `windChillC` and `thermalThreshold` are numbers (`src/farmbench/engine/observe-views.ts:3555-3570`); nothing translates them into `Caution`, `Danger` or `Extreme` for a student.
- **The index and the animal blur.** `heatDanger` mixes the day's weather with a herd-level flag, so the player cannot tell `hot day` from `the herd is suffering` - the separation the prompt requires.
- **A danger flag can have no response beside it.** Feedlot and layer heat windows alert (`src/farmbench/engine/observe-alerts.ts:1604-1660`), but a dairy herd at `heatDanger` gets no alert, and no card groups the affected herds with their available actions.
- **Alerts are a capped list, not an inbox.** The alerts tab slices to ten summaries (`src/_astro/src/components/game/journal-panel.tsx:346-360`), with no fired/answered state and no per-index cards for heat versus cold.
- **No season accounting.** Nothing counts band days or sets responses beside outcomes (`src/_astro/src/game/season-recap.ts:295-303`).

## Proposed UX

- **Thermal card** (Animals desk, above the herd board, always present once a herd exists): two gauges - `Heat (THI)` and `Cold (wind-chill)` - each with named bands, a threshold tick and today's value; the active one is emphasized and the other is dimmed but readable. Under each: one line `Danger: intake falls, milk can drop, watch water` or `Danger: wind-chill below -12 °C, shelter and dry bedding`.
- **Source line:** `Weather-derived index today 34 °C max, 62% humidity - not a measurement of the herd`, with the herd's observed condition shown separately as `Herd condition 78%`.
- **Herd rows** under the gauges: `Dairy herd - heat band Danger - sheltered: barn` with a `Respond` button; a herd with no shelter shows `Respond` plus `No shelter assigned`.
- **Danger card** (opens from a gauge or a `Respond` button): which index fired, the threshold crossed, the herds affected, and response buttons - `Shade`, `Cool water`, `Airflow`, `Bedding`, `Shelter` - each with cost and expected relief as an estimate.
- **Herd exposure strip:** `12 outside - 40 in shade - 8 housed` derived from each herd's shelter kind, so the risk attaches to real stock.
- **Advisory inbox entry:** the full advisory text, the day it fired, and a `Noted` / `Decline` pair that writes an answered state.
- **Season band calendar** in the recap: days per band for heat and cold, and one line per response with what it bought.
- **Empty state:** "No thermal danger today. Indices are shown on the herd card."
- **Primary flow:** read the gauge -> open the band legend -> a band crosses -> danger card -> choose a response -> preview relief and cost -> confirm -> next day the gauge eases and the advisory shows `answered` -> recap calendar.

## Data and server needs

- Type a `HerdThermalView` on `TurnContext.herds` (beside the array, `src/_elysia/app/src/protocol.ts:1191-1200`) with `thi`, `windChillC`, `heatThreshold`, `coldThreshold`, `heatDanger`, `coldDanger`, `bandNames` and `shelterKind`, sourced from the existing observation (`src/farmbench/engine/observe.ts:1274-1278`; `src/farmbench/engine/observe-views.ts:3548-3572`).
- Publish the band names and thresholds once in the protocol so Guided, Manual and the cockpit use the same words (`src/farmbench/engine/livestock-depth.ts:255-304`).
- Project seven-day heat/cold bands from the existing forecast (`src/_elysia/app/src/sessions/observation.ts:1114-1145`) with an uncertainty marker; do not recompute the index in the UI.
- Include herd ids in the heat-window alert data so the danger card and journal can link (`src/farmbench/engine/observe-alerts.ts:1604-1660`).
- Preview details for the response actions (`manage_livestock action:shelter|water|microclimate`, `husbandry_task task:bedding` - `src/_astro/src/game/action-catalog.ts:225-233`, `384-391`): cost, relief range and duration labeled an estimate.
- Persist an advisory answered/declined state (or derive it from the journal) so `Noted` survives a reload.
- Add band days and response outcomes to the recap input (`src/_astro/src/game/season-recap.ts:295-303`).
- The AI cockpit needs the returned thermal values per call; today the trace shows tool names and error codes only (`src/_astro/src/components/game/decision-trace-panel.tsx:275-300`).

## Accessibility

- Keyboard path: thermal card -> gauge -> danger card -> response -> confirm; focus returns to the gauge.
- Bands use a name plus an icon, and each gauge exposes a text value (`THI 84, band Danger`), never colour alone.
- °C, THI as a plain number with its band name, km/h and cost in tabular figures.
- Reduced motion: gauges snap to their values; shimmer and snow are decorative and can be off.
- Explain "heat index", "wind-chill" and "danger band" once, with a short "what it means for the herd" line, and add them to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** heat and cold stress animals, and shade, wind and bedding change how they feel.
- **Likely misconception:** that the index is a herd health score - students read a THI number as the animal's condition. The card separates the index (weather) from the herd response (observed) and says so in the source line.
- **First success:** answering a danger flag and seeing the gauge fall a band the next day with the herd holding.
- **Teaching order:** heat gauge -> band meaning -> response -> cold gauge -> danger flags, by doing through one week.
- **Safe practice:** Practice mode with a small herd and previewed responses; a warning can be acknowledged at no cost.

## Usability risks

- **A danger flag has no action beside it** - prevention: every flag card carries at least one enabling response or states why none exists; recovery: the advisory inbox keeps the flag until answered.
- **The index is read as certain** - prevention: label it as derived from today's weather and show tomorrow as a band; recovery: the seven-day strip shows the range.
- **Heat and cold warnings collide in one message** - prevention: separate cards per index with their own bands; recovery: the advisory inbox lists each with its day.
- **A warning is missed in a long notice list** - prevention: danger advisories sort first and are never silently truncated; recovery: `open all` from the card.

## Emotional experience and pacing

- **Before:** calm attention to a warm or cold morning.
- **During:** a clear, answerable tension when the flag fires - what do I do, and can I do it now.
- **After:** relief when the band eases, and a fair accounting when it did not.
- **Peak and ending:** the peak is the response that keeps the herd in the safe band; the ending is the season band calendar. Remove alarm fatigue: few warnings, each actionable.

## Juice and feedback moments

- **Index crosses a threshold** (level 1): the gauge steps into the next named band as the threshold tick passes; reduced motion: the band name changes in place; sound: none.
- **Danger flag fires** (level 2): the danger card appears once with the affected herds and response buttons; reduced motion: static card; sound: one low note, opt-in.
- **Response takes effect** (level 2): the gauge eases and the exposure strip updates; reduced motion: final values; sound: none.
- **Season band calendar** (level 3, season end only): the year's band days fill in and count once; reduced motion: static calendar; sound: a short calm tone, opt-in.

## Open questions

- Should the index be shown as the raw number, a band, or both, for a student audience?
- How many warnings per week can a player answer before fatigue sets in?
- Does the wind-chill band need a different warning cadence from the heat band?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Heat and cold indices appear on the herd card with named bands and thresholds.
- [ ] Each band has a one-line meaning in herd terms.
- [ ] A danger flag is accompanied by an enabling response or a stated reason there is none.
- [ ] Every warning records when it fired and whether it was answered.
- [ ] The index is visually and verbally distinct from the herd's observed condition.
- [ ] A loss after an unanswered warning is attributed to it.

## Core dependencies (out of scope)

- The heat and cold index formulas, danger thresholds and herd effects are engine calibration; the UI displays them and never recomputes them (`src/farmbench/engine/livestock-depth.ts:255-304`).
- The nightly herd pass owns the condition and production outcomes that follow a warning; the UI reports them (`src/farmbench/engine/livestock-tick.ts`).
- Weather generation decides the days that drive the indices; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **`coldDanger` never reaches the board or suggestions.** `herdAlerts()` checks `heatDanger`, `beddingDry` and `withdrawalBlocked` only (`src/_astro/src/components/game/farm-board.tsx:102-107`), and the herd suggestion checks `heatDanger` only (`src/_astro/src/game/suggestions.ts:222-258`), although the care wizard reads both (`src/_astro/src/game/season-plan.ts:193-198`).
  - **Indices without band words.** `thi`, `windChillC` and `thermalThreshold` are numbers (`src/farmbench/engine/observe-views.ts:3555-3570`); nothing translates them into `Caution`, `Danger` or `Extreme` for a student.
  - **The index and the animal blur.** `heatDanger` mixes the day's weather with a herd-level flag, so the player cannot tell `hot day` from `the herd is suffering` - the separation the prompt requires.
  - **A danger flag can have no response beside it.** Feedlot and layer heat windows alert (`src/farmbench/engine/observe-alerts.ts:1604-1660`), but a dairy herd at `heatDanger` gets no alert, and no card groups the affected herds with their available actions.
  - **Alerts are a capped list, not an inbox.** The alerts tab slices to ten summaries (`src/_astro/src/components/game/journal-panel.tsx:346-360`), with no fired/answered state and no per-index cards for heat versus cold.
  - **No season accounting.** Nothing counts band days or sets responses beside outcomes (`src/_astro/src/game/season-recap.ts:295-303`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
