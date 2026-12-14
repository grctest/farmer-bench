# Drought-heat-at-bloom - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/34-drought-heat-at-bloom-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models drought desiccation of nectar, arms a heat dome after five 32 °C+ days, kills flowering crops above per-crop heat thresholds and prices pollination settlement risk, and the Water desk shows a drought gauge plus the weather strip shows today's temperatures, but the dashboard has no heat dome card, no regime banner, no bloom heat row, no pollination contract card and no hive card.

## What the prompt asks for

- See the regime: dry-hot climate state, drought severity and heat outlook with uncertainty before committing hives.
- Feel the heat dome: a hot-day counter against its threshold (5 hot days arms it), so the event is a building threat rather than a surprise.
- Watch nectar desiccate: a dry regime cuts honey gain toward a desiccation floor instead of a flat constant.
- See anthesis heat: per-crop flowering heat thresholds (35 °C for corn) and whether the bloom was blasted or spared.
- Connect pollination: heat-scaled pollination shows on active contracts before settlement.
- Harvest honestly: drought-depressed nectar changes extractable honey, grade and cash.
- Learn hedging: the recap compares held, moved, fed and harvested-early hives.
- Journal alerts at each hot day and when the dome arms or breaks, plus a suggestion when a hive sits beside a crop at heat risk.
- Manual regime control in scenario setup and the raw hive actions; an AI cockpit view with regime inputs, heat thresholds, honey and contract deltas, and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Regime banner: name, drought gauge, nectar meaning | partial | partial | no | The observation projects the climate regime and a drought gauge exists on the Water desk (`src/farmbench/engine/observe-views.ts:1770-1790`, `3893-3900`; `src/_astro/src/game/water-plan.ts:819-840`; `src/_astro/src/components/game/water-desk.tsx:348`, `546-553`); the dashboard weather strip shows only today's high/low and rain (`src/_astro/src/components/game/farm-summary.tsx:83-88`) |
| Heat dome card: hot-day counter, peak temps, arming state | no | no | no | The engine publishes `heatDome { armed, hotDayStreak, triggerTempC, requiredHotDays }` (`src/farmbench/engine/observe-views.ts:1847-1852`; `src/farmbench/engine/observe.ts:2577-2582`), but `TurnContext.weather` carries only `today` and seven basic days (`src/_elysia/app/src/sessions/observation.ts:1114-1145`; `src/_elysia/app/src/protocol.ts:1163-1166`) |
| Drought desiccation of nectar with a floor | no | no | no | The factor is implemented (`src/farmbench/engine/apiary-quality.ts:106-110`, `435-447`) and feeds foraging (`src/farmbench/engine/bees.ts:1349-1355`, `1728-1737`); no UI shows it |
| Bloom heat row: per-crop threshold and blasted/spared | no | partial | no | Per-crop flowering heat rules gate yield and kill (`src/farmbench/engine/crop-kill-gates.ts:90-100`, `158-196`, `259-267`; `src/farmbench/engine/timing-curves.ts:274`, `619-650`); a `crop:flowering_heat` alert exists (`src/farmbench/engine/observe-alerts.ts:1260-1270`) but the Field desk shows no bloom heat line (`src/_astro/src/components/game/field-desk.tsx:186-194`) |
| Pollination heat-scaled efficacy on contracts | no | no | no | Settlement prices forage and settlement risk (`src/farmbench/engine/bees.ts:1742-1750`, `1795-1835`); contract fields are projected per colony (`src/farmbench/engine/observe-views.ts:3836-3850`) and no card shows them |
| Harvest reflects drought-depressed nectar | no | partial | no | `manage_bees action:harvest` is a specialist form (`src/farmbench/tools/livestock/apiary.ts:42-50`); no preview shows a drought-depressed estimate, grade or capacity |
| Season chart: honey against hot days and drought | no | no | no | `buildSeasonRecap` has no apiary or climate section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Journal hot-day, arming and breaking alerts | partial | partial | no | A flowering-heat crop alert exists (`src/farmbench/engine/observe-alerts.ts:1260-1270`); no alert exists for the dome arming or breaking, and alerts appear as generic journal text (`src/_astro/src/components/game/journal-panel.tsx:346-360`) |
| Seven-day heat outlook with a band | no | no | no | `forecastOutlook` bands exist in the weather observation (`src/farmbench/engine/observe.ts:2584-2600`) but are not in `WeatherView.days` (`src/_elysia/app/src/sessions/observation.ts:1114-1145`) |
| Empty state | no | n/a | n/a | No heat surface owns one |
| Accessibility: icon + text + threshold, °C/mm/kg, band not point, text counter, reduced motion | no | no | no | No heat-dome or bloom surface; the glossary has no heat or drought entry (`src/_astro/src/game/glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The heat dome is computed and published but never displayed.** `hotDayStreak` and the arming state are in the weather observation (`src/farmbench/engine/observe-views.ts:1778-1785`, `1847-1852`) and dropped by `WeatherView` (`src/_elysia/app/src/sessions/observation.ts:1114-1145`).
- **The regime has no banner.** The climate regime (kind, severity, end day) is projected (`src/farmbench/engine/observe-views.ts:3893-3900`) but the dashboard only has the weather line and the Water desk's inferred drought gauge (`src/_astro/src/game/water-plan.ts:819-840`).
- **Nectar desiccation is invisible.** The drought factor (`src/farmbench/engine/apiary-quality.ts:106-110`) is folded into one forage number with no line saying "drought cut nectar to 60%".
- **Bloom heat has an alert but no row.** The crop alert (`src/farmbench/engine/observe-alerts.ts:1260-1270`) is text only; the threshold, today's peak and the `blasted/at risk/safe` state are not shown with the crop.
- **Contracts settle on heat and weather invisibly.** `settlementRisk` and `deliveryBasis` (`src/farmbench/engine/bees.ts:1795-1835`) reach the colony projection but no player surface.
- **No hedging recap.** Held, moved, fed and harvested-early outcomes are never compared (`src/_astro/src/game/season-recap.ts:295-303`).

## Proposed UX

- **Regime banner** at the top of the weather summary card: `Dry-hot regime - drought severity 0.8 - ends day 240` with one line `What this means for nectar: flow cut toward the desiccation floor`.
- **Heat dome card** (Animals desk header or the weather summary): `Heat dome - 3 of 5 hot days - arming` with each day's max as a band (`38 °C ± 3`), and an `armed` or `broken` state. The counter is text first: "3 of 5 hot days".
- **Bloom heat row** on the Field card: `Corn - flowering - threshold 35 °C - today 34 °C - below threshold, no heat kill` or `38 °C - blasted, 2 hot days`. A threshold tick is drawn on a small temperature bar.
- **Pollination contract card** in the Apiary tab: contract, bloom stage, `weather risk: high` (or `weather factor not published`), expected settlement range, and the hives assigned.
- **Hive card** with nectar flow estimate, stress badges and stores - the same hive card the foraging feature needs, reused rather than duplicated.
- **Harvest dialog** note: `Estimate is drought-depressed (60% of base flow)` with grade and capacity.
- **Hedge card** when the dome arms: `Move`, `Feed`, `Harvest early`, `Hold` - each with cost and expected nectar kept, labelled an estimate.
- **Season chart:** daily honey bars against hot days and drought severity.
- **Empty state:** "No flowering crops yet. A heat event only matters at bloom."
- **Primary flow:** regime banner -> dome counter -> bloom heat row -> hedge choice -> preview -> confirm -> the day settles with the nectar result -> recap compares hedged and held hives.

## Data and server needs

- Extend `WeatherView` (`src/_elysia/app/src/protocol.ts:1163-1166`) with the published `heatDome` block and the bounded `forecastOutlook` bands from the weather observation (`src/farmbench/engine/observe-views.ts:1847-1852`; `src/farmbench/engine/observe.ts:2577-2600`); the UI must not recompute the streak.
- Project the climate regime (kind, severity, ends day) from `climateView` (`src/farmbench/engine/observe-views.ts:3893-3900`) into `TurnContext` or a desk view.
- Publish the drought desiccation share beside the forage index so the hive card can say what drought cut (`src/farmbench/engine/apiary-quality.ts:435-447`).
- Project per-crop flowering heat state (threshold, hot days, factor, kill cause) from the kill-gate verdict (`src/farmbench/engine/crop-kill-gates.ts:150-290`) onto `TurnContext.fields`.
- Include contract `settlementRisk`, `bloomOverlapDays` and `deliveryBasis` in a typed apiary view (`src/farmbench/engine/observe-views.ts:3836-3850`; `src/_elysia/app/src/protocol.ts:930-940`).
- Add dome arming/breaking and per-hot-day journal entries with field or herd ids (`src/farmbench/engine/events.ts:625-645`).
- Add drought and heat rows to the recap input (`src/_astro/src/game/season-recap.ts:295-303`).

## Accessibility

- Heat risk is an icon plus text plus the threshold number, never red alone.
- Temperatures in °C, rainfall in mm, honey in kg and money with its currency, all in tabular figures.
- Forecast uncertainty is a range or band (`38 °C ± 3`), never a bare point value.
- The dome counter reads as text: "3 of 5 hot days".
- Reduced motion: the dome card does not pulse, and heat shimmer is optional and off by default.
- Keyboard path: regime -> dome -> hive -> action dialog -> confirm; focus returns to the dome card.
- Add `heat dome`, `drought severity` and `desiccation` to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** heat and drought stress plants and bees, and flowering is when pollination happens.
- **Likely misconception:** "hot, sunny weather is good for bees and pollination" - extreme heat at anthesis can blast pollen and dry nectar; the bloom heat row shows the threshold and the result.
- **First success:** shielding one hive from a heat dome and seeing its nectar hold while another falls.
- **Teaching order:** drought gauge -> nectar desiccation -> hot-day counter -> bloom heat threshold -> contract risk -> hedging.
- **Safe practice:** Practice mode with a mild regime; moves are previewed with stress and are reversible (`SessionView.practice`, `src/_elysia/app/src/protocol.ts:580-586`).

## Usability risks

- **Heat dome panic: the counter reads as certain loss** - prevention: show what arming changes and what the player can still do; recovery: the hedge card lists the available actions.
- **Trust risk: a below-threshold day is blamed for bloom loss** - prevention: the row says "below threshold - no heat kill"; recovery: the journal records the actual cause.
- **Drought is mistaken for no nectar at all** - prevention: show the desiccation floor and the remaining flow; recovery: the hive card separates drought share from other gates.
- **Moving hives during extreme heat** - prevention: the move preview shows heat stress at the destination and the time of day; recovery: the settlement reports any loss with its cause.

## Emotional experience and pacing

- **Before:** unease as the forecast climbs.
- **During:** focus and a little pressure as the dome counter rises.
- **After:** relief if hedged; a fair, inspected loss if not.
- **Peak and ending:** the peak is the dome breaking after a hedge; the ending is the season chart showing whether hedging paid. Remove helplessness - there must always be a next action.

## Juice and feedback moments

- **Heat dome arms** (level 2): the heat card's counter locks and the sky tint deepens one step; reduced motion: counter text only; sound: a low dry wind, opt-in.
- **Bloom heat hit** (level 2): the crop row stamps "blasted" and the pollination chip greys; reduced motion: static stamp; sound: none.
- **First rain after the drought** (level 3, once): the drought gauge eases and the hive card's flow number climbs; reduced motion: final values; sound: soft rain, opt-in.

## Open questions

- Is the hot-day threshold best shown as a counter, a forecast bar, or both?
- How early should the heat dome be forecast for hedges to be meaningful?
- Should a below-threshold heat day still warn, and how loudly?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The regime is visible with drought severity before hives are committed.
- [ ] The heat dome shows its hot-day counter and forecast uncertainty.
- [ ] A dry regime visibly reduces nectar, with the desiccation floor explained.
- [ ] Each flowering crop shows its heat threshold and whether heat kill occurred.
- [ ] Heat-scaled pollination appears on contracts only where the engine publishes it; otherwise an honest unavailable state.
- [ ] Harvest reflects drought-depressed nectar.

## Core dependencies (out of scope)

- Climate regime mutation, drought zeroing, flowering heat curves and calibrated extremes are engine-owned (`src/farmbench/engine/events.ts:531-645`; `src/farmbench/engine/crop-kill-gates.ts:90-290`).
- Whether heat reaches apiary honey and pollination settlement is engine wiring; the UI shows the published values or an unavailable state (`src/farmbench/engine/bees.ts:1742-1750`).
- Honey grade and settlement remain engine authority (`src/farmbench/engine/apiary-quality.ts:127-160`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The heat dome is computed and published but never displayed.** `hotDayStreak` and the arming state are in the weather observation (`src/farmbench/engine/observe-views.ts:1778-1785`, `1847-1852`) and dropped by `WeatherView` (`src/_elysia/app/src/sessions/observation.ts:1114-1145`).
  - **The regime has no banner.** The climate regime (kind, severity, end day) is projected (`src/farmbench/engine/observe-views.ts:3893-3900`) but the dashboard only has the weather line and the Water desk's inferred drought gauge (`src/_astro/src/game/water-plan.ts:819-840`).
  - **Nectar desiccation is invisible.** The drought factor (`src/farmbench/engine/apiary-quality.ts:106-110`) is folded into one forage number with no line saying "drought cut nectar to 60%".
  - **Bloom heat has an alert but no row.** The crop alert (`src/farmbench/engine/observe-alerts.ts:1260-1270`) is text only; the threshold, today's peak and the `blasted/at risk/safe` state are not shown with the crop.
  - **Contracts settle on heat and weather invisibly.** `settlementRisk` and `deliveryBasis` (`src/farmbench/engine/bees.ts:1795-1835`) reach the colony projection but no player surface.
  - **No hedging recap.** Held, moved, fed and harvested-early outcomes are never compared (`src/_astro/src/game/season-recap.ts:295-303`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
