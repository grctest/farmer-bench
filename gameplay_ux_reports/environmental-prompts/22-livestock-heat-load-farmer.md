# Livestock heat load - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/22-livestock-heat-load-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine computes a THI band, heat-driven intake loss, shelter and airflow relief, fertility impact and heat alerts, and the herd observation already carries the thermal read, but the dashboard reduces it to a "Heat danger" line on the farm board and one suggestion: there is no thermal-band chip, heat card, herd-response strip, shelter drawer, breeding heat note or heat recap.

## What the prompt asks for

- See heat pressure early: today's maximum and the thermal band on the herd card, kept separate from the herd's own heat response.
- Protect intake: the heat-adjusted ration is visible before feeding, and offered versus consumed reconciles afterwards.
- Spend on shelter deliberately: shade, fan or cooling actions show relief, cost, duration and which herd they help before confirmation.
- Defend fertility: the conception impact of a hot spell is attributed to heat, or honestly marked unavailable.
- Prevent avoidable harm: condition drift and heat hazards warn while a mitigation still exists.
- Learn from the year: the recap separates mitigated from unmitigated heat days with losses beside spend.
- Three modes: the Animals desk heat card and chip; Manual herd/ration/shelter forms; an AI cockpit with the band, intake deltas, calls and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Thermal band and today's maximum on the herd card | partial | partial | partial | The herd observation carries `thi`, `windChillC`, `heatDanger`, `coldDanger` and `thermalThreshold` (`src/farmbench/engine/observe.ts:1274-1278`; built at `src/farmbench/engine/observe-views.ts:3548-3578`), and `get_herd_status` reports the thermal block (`src/farmbench/tools/registry/foundation.ts:569-593`); the Guided herd page has no thermal section at all (`src/_astro/src/game/herd-plan.ts:128-235`) and the board shows only the words `Heat danger` (`src/_astro/src/components/game/farm-board.tsx:101-108`) |
| Band separated from herd response | no | partial | no | One `heatDanger` boolean reaches the UI; the band, threshold and observed response are not shown side by side (`src/_astro/src/game/view-model.ts:148-225`) |
| Heat-adjusted ration before feeding | no | partial | no | Feed is a generic action (`src/_astro/src/game/action-catalog.ts:215-223`); the intake factor settles in the tick (`src/farmbench/engine/livestock-tick.ts:838`) but no offer/consumed preview exists; ration records are only listed afterwards (`src/_astro/src/game/herd-plan.ts:557-562`) |
| Shelter/cooling with relief, cost, duration | no | partial | no | Shelter kind and airflow hours are set through the generic `manage_livestock` form (`src/farmbench/tools/livestock/livestock.ts:97`); relief math exists (`src/farmbench/engine/livestock-ration.ts:1173-1210`) but is not previewed; the only Guided cooling action is the dairy bulk-tank cooler (`src/_astro/src/game/action-catalog.ts:314-332`) |
| Fertility heat note | no | no | no | The conception penalty is computed (`src/farmbench/engine/livestock-breeding.ts:353-379`), but no surface reports it; the breeding tab shows dates only (`src/_astro/src/components/game/animals-desk.tsx:722-729`) |
| Hazard warning while mitigation exists | partial | partial | partial | Heat-window alerts exist for layers and feedlots only (`src/farmbench/engine/observe-alerts.ts:1608-1652`) and appear as journal/alert text; the suggestion offers `water` or `husbandry-bedding` (`src/_astro/src/game/suggestions.ts:222-258`) |
| Water and frozen-drinker pressure | partial | partial | no | Frozen-water alerts exist (`observe-alerts.ts:1653-1665`); the water action is guided (`action-catalog.ts:225-233`) |
| Heat event card and season recap | no | no | no | No heat section in `buildSeasonRecap` (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No heat surface owns one |
| Accessibility: icon + word, °C/kg/L, estimate labels, reduced motion | no | no | no | No heat surface; glossary has no `thermal band` entry (`src/_astro/src/game/glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The heat read is computed twice and shown once.** The engine derives THI, thresholds and danger flags (`src/farmbench/engine/livestock-depth.ts:255-307`; `observe-views.ts:3548-3578`), and `get_herd_status` repeats the block, but the Guided Farm collapses it to one boolean on the board.
- **The weather band and the animal blur together.** `heatDanger` mixes the day's weather with a herd-level flag; the player cannot tell `Hot day` from `The herd is suffering`, which the prompt explicitly asks to separate.
- **Intake loss is invisible at the decision moment.** The factor slides from 0.95 at 32 °C to 0.7 at 38 °C, deepened by humidity, crowding, no water, and relieved by airflow and shelter (`livestock-ration.ts:916-981`, `1011-1048`); feeding shows none of it.
- **Relief is real but unreachable as a decision.** `shelterThermalRelief` gives barn `heat ×0.5`, shelter `×0.6`, windbreak and field shelter partial cold relief (`livestock-ration.ts:1173-1210`), and `airflowHours` recovers up to 0.12 of intake (`:970-973`). There is no drawer to compare them.
- **Fertility is a hidden loss.** A hot breeding window silently lowers conception (`livestock-breeding.ts:353-379`) with no line in the breeding tab, so the player cannot connect a failed pregnancy to the heat.
- **No reconciliation.** Offered feed, consumed feed and milk response are never shown together, so a heat loss looks like bad luck.
- **No year-end accounting.** Spend on bedding, water and shelter is never set beside heat days mitigated or not.

## Proposed UX

- **Heat chip on the herd card** (Home tab): a four-band strip with today's band filled, a threshold tick and the label `weather band - not herd status`. The chip is a button that opens the heat card.
- **Heat card** (one layer down, herd page `Heat` tab or a card above the tabs): today's maximum in °C with its band, intake as `% of normal and kg`, milk in L, and one line `What changed since yesterday`. A second row block, `Herd response`, shows observed condition, water use and hazard badges each with a `source:` label.
- **Ration panel:** `Normal offer 620 kg · heat-adjusted 560 kg (90%)`, `Consumed yesterday 548 kg`, and a spoilage note when feed is left. The heat adjustment line expands to show the levers (`humidity -6%, airflow +4%, crowding -2%`).
- **Shelter drawer:** rows for `Open ground`, `Windbreak`, `Field shelter`, `Barn`, plus `Airflow hours`; each row shows relief as `intake +X%, heat load -Y%`, cost, duration and which herds are assigned. Confirming books the action with a preview of the relief range.
- **Breeding heat note:** `Conception chance 62% - heat penalty -9 points` or `Heat impact unavailable - not yet reported by the herd model`, keeping the base chance visible.
- **Heat event card in the journal:** what the hot stretch did, what mitigation was in place, and what it saved or did not.
- **Recap section** `Heat`: mitigated versus unmitigated heat days, losses beside spend, and one sentence of judgment.
- **Empty state:** `No heat pressure yet. The herd card will show the first band as the season warms.`
- **Primary flow:** notice the chip -> open the heat card -> read intake and fertility -> choose shade, airflow or ration -> preview relief and cost -> confirm -> read the settled response next day -> recap.

## Data and server needs

- Add a typed `HerdThermalView` to the protocol (`src/_elysia/app/src/protocol.ts:931-962`) sourced from the existing herd observation (`thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold`, `shelterKind` - `src/farmbench/engine/observe.ts:1274-1278`; `observe-views.ts:3548-3578`).
- Project the settled intake response: `heatAdjustedOfferKg`, `consumedKg`, `milkDeltaL` and `conceptionImpactPct | null` from the nightly settlement (`src/farmbench/engine/livestock-tick.ts:230-300`, `838`; `livestock-breeding.ts:353-379`). The UI must not recompute the factor.
- Expose shelter relief and airflow recovery as preview details on `manage_livestock action:shelter|microclimate` (`src/farmbench/engine/livestock-ration.ts:1011-1048`, `1173-1210`), labelled as an estimate range.
- Publish the band names and thresholds once in the protocol so Guided, Manual and the cockpit use the same words (`HEAT_DANGER_THI` and the humidity threshold - `livestock-depth.ts:255-280`).
- Include the heat alert's field/herd ids in the alert data so the heat card and journal entry can link (`observe-alerts.ts:1608-1652`).
- The AI cockpit needs each call's returned thermal values in the transcript; today it shows tool names and error codes only (`src/_astro/src/components/game/decision-trace-panel.tsx:163-238`).

## Accessibility

- Keyboard path: herd card -> heat chip -> heat card -> shelter drawer -> confirm; focus returns to the chip on close.
- Bands, hazards and costs carry an icon and text, never colour alone; band names are words (`Comfortable`, `Warm`, `Hot`, `Danger`).
- °C, kg, L and percent use tabular figures; every projected value carries an `estimate` label beside it.
- Reduced motion: band changes and value updates snap to the final state; the field heat shimmer is decorative and can be off (`src/_astro/src/styles/global.css:216-220`).
- Plain copy on first use for `thermal band`, `intake` and `conception`; add them to the glossary (`src/_astro/src/game/glossary.ts` has no thermal-band entry).

## Player mental model and learnability

- **Prerequisites:** animals eat less when hot, shade and cooling help, and heat can cost milk and pregnancies.
- **Likely misconception:** "A hot day is one number and one response" - students read the band as the herd's health. The card must separate the weather band from the observed response and say which is which.
- **First success:** deploying shade and watching the band chip hold one level lower the next day, with the relief value settled.
- **Teaching order:** band -> intake -> milk -> shade -> cooling -> fertility -> hazard, all by doing on a mild first heat day.
- **Safe practice:** a practice session with a small herd, a previewed shelter cost and a cancelable action; the first heat event is small enough that a mistake is recoverable (`SessionView.practice`, `src/_elysia/app/src/protocol.ts:580-586`).

## Usability risks

- **The weather band is read as the herd's condition** - prevention: two labelled rows, `weather band` and `herd response`, with different sources; recovery: the herd detail reconciles them and the journal names each.
- **The heat-intake number disagrees with what the herd ate** - prevention: one authoritative consumed figure, any second source labelled `estimate` with its origin; recovery: a reconciliation row explains the difference and links to the herd record.
- **Shelter is assumed permanent** - prevention: duration and daily cost in the confirmation; recovery: the card shows the expiry day and a renew action.
- **A truncated notice hides a hazard** - prevention: always `showing 3 of 5 - open all`; recovery: the full list is one click from the card.
- **Trust risk: relief is a promise** - prevention: label relief an engine estimate range; recovery: the next day's settled intake shows what it actually bought.

## Emotional experience and pacing

- **Before:** alert but not alarmed - a hot week is coming and there is time.
- **During:** protective focus, weighing a cost against a visible relief.
- **After:** relief when the herd holds, and an honest weight when a loss lands despite the effort.
- **Peak and ending:** the peak is the first heat wave survived with the herd intact; the ending is the recap that says what mitigation bought. Remove helplessness: never show a loss without the action that could have changed it.

## Juice and feedback moments

- **Thermal band crosses** (level 1): the chip steps to the next named band and the threshold tick moves once; reduced motion: the chip changes in place; sound: none.
- **Shade or cooling lands** (level 2): the relief value settles on the row and the herd tile's heat badge fades one step; reduced motion: 150 ms highlight, no motion; sound: a soft fan hum, opt-in.
- **Heat wave ends** (level 3): the recap card counts the mitigated days and losses avoided, once; reduced motion: static recap; sound: a short warm chime, opt-in.

## Open questions

- Is a THI-style band clearer for students than a species-specific heat-load score?
- Should shelter relief be shown in degrees, index points, or only as "one band lower"?
- How many days of heat can the forecast show before uncertainty makes it noise rather than warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The herd card separates the weather thermal band from the herd's observed heat response.
- [ ] Heat-adjusted intake is visible before feeding, and offered versus consumed reconciles.
- [ ] Shade and cooling show relief, cost and duration before confirmation.
- [ ] The conception heat impact is attributed only where the engine publishes it; otherwise an unavailable state is shown.
- [ ] A heat hazard warns while at least one mitigation action is still available.
- [ ] The season recap compares mitigated and unmitigated heat days with their cost.

## Core dependencies (out of scope)

- Daily maximum temperature, thermal bands, heat intake factors, shelter relief, fertility factors, condition drift and heat hazards are engine calibration; the UI displays them and never recomputes them (`src/farmbench/engine/livestock-ration.ts:900-1210`, `src/farmbench/engine/livestock-depth.ts:255-307`).
- The nightly herd settlement owns actual intake, milk, gain and conception outcomes; the UI previews and then reports (`src/farmbench/engine/livestock-tick.ts`).
- Weather generation decides the heat days; the UI attributes them.
- A cooling-unit inventory shared across herds does not exist in state; only shelter kind and airflow hours are persisted (`src/farmbench/engine/state/herd-state.ts:148`), so multi-herd assignment needs engine work.
- Where the engine has no published heat figure for a path, the UI shows an honest unavailable state instead of an estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The heat read is computed twice and shown once.** The engine derives THI, thresholds and danger flags (`src/farmbench/engine/livestock-depth.ts:255-307`; `observe-views.ts:3548-3578`), and `get_herd_status` repeats the block, but the Guided Farm collapses it to one boolean on the board.
  - **The weather band and the animal blur together.** `heatDanger` mixes the day's weather with a herd-level flag; the player cannot tell `Hot day` from `The herd is suffering`, which the prompt explicitly asks to separate.
  - **Intake loss is invisible at the decision moment.** The factor slides from 0.95 at 32 °C to 0.7 at 38 °C, deepened by humidity, crowding, no water, and relieved by airflow and shelter (`livestock-ration.ts:916-981`, `1011-1048`); feeding shows none of it.
  - **Relief is real but unreachable as a decision.** `shelterThermalRelief` gives barn `heat ×0.5`, shelter `×0.6`, windbreak and field shelter partial cold relief (`livestock-ration.ts:1173-1210`), and `airflowHours` recovers up to 0.12 of intake (`:970-973`). There is no drawer to compare them.
  - **Fertility is a hidden loss.** A hot breeding window silently lowers conception (`livestock-breeding.ts:353-379`) with no line in the breeding tab, so the player cannot connect a failed pregnancy to the heat.
  - **No reconciliation.** Offered feed, consumed feed and milk response are never shown together, so a heat loss looks like bad luck.
  - **No year-end accounting.** Spend on bedding, water and shelter is never set beside heat days mitigated or not.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the THI/heat engine block exists (`livestock-depth.ts`, `observe-views.ts`); no wave highlight names a heat card.
