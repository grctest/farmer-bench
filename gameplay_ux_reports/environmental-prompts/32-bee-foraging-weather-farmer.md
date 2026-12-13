# Bee foraging weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/32-bee-foraging-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine computes a forage index from bloom temperature, wind, rain, smoke and drought, gates daily honey gain on it, and publishes `forageIndex`, `inBloom` and `bloomCalendar` per colony, but the dashboard has no apiary surface: hive cards, the forage window strip, the harvest dialog and the pollination overlap card do not exist, the projected apiary desk view renders nowhere, and the generic colony record caps fields before the forage index.

## What the prompt asks for

- Read the flight window per hive at a glance: temperature against the min/optimal/max band, rain, wind and the forage index, so "can they fly today?" is one look.
- Make non-flyable days legible: say which gate closed and by how much instead of silently dropping honey gain.
- Reward timing: honey gain rises on optimal days and falls on blocked days, and the player plans harvest, inspection and feeding around that rhythm.
- Show the pollination overlap: a blooming contract crop in bad forage weather shows its risk before settlement.
- Harvest honestly: weather-depressed nectar shows in extractable honey and the harvest ticket, with grade and capacity limits visible.
- Learn the year: the recap separates "the weather was bad" from "I planned badly".
- A first-run flight-day tutorial card and a journal alert whenever a flight gate closes or reopens.
- Manual hive pickers in the apiary tool group; an AI cockpit view with the forage calls, their weather inputs, the honey delta and rejected calls with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hive card: temperature band, rain, wind, forage index, flyable badge | no | no | no | Per-colony `forageIndex`, `inBloom` and `bloomCalendar` are projected (`src/farmbench/engine/observe-views.ts:3751`, `3802-3826`); no hive card exists, and the apiary desk payload is unrendered - `neighbours-desk` casts the apiary array to a record so no scalar rows appear (`src/_astro/src/components/game/neighbours-desk.tsx:285-291`, `630-682`; `src/_elysia/app/src/sessions/observation.ts:620-635`) |
| Colony record readable in the generic list | partial | partial | no | `collectEntityRecords` walks the apiary array into `apiary` records (`src/_elysia/app/src/sessions/records.ts:184-224`), but `fieldsOf` stops at 14 scalar fields (`:152-172`), so late fields such as `forageIndex` are dropped; the Animals desk lists them (`src/_astro/src/components/game/animals-desk.tsx:1052-1096`) |
| Temperature band with min/optimal/max zones | no | no | no | The band is calibrated (`FORAGE_MIN_BLOOM_TEMP_C` 12, `FORAGE_OPTIMAL_MAX_TEMP_C` 32, `FORAGE_MAX_BLOOM_TEMP_C` 35 - `src/farmbench/engine/apiary-quality.ts:28-45`) and used in the index (`:421-427`), but never shown |
| Non-flyable day names the deciding gate | no | no | no | `forageIndex` multiplies temp, wind, rain, frost, bloom, smoke and drought into one number (`src/farmbench/engine/apiary-quality.ts:394-448`); the per-gate breakdown is not returned, and driving rain zeroes it at `:420` |
| Honey gain posts with a reason and a journal line | partial | partial | no | Daily gain settles in the apiary tick (`src/farmbench/engine/bees.ts:1295-1333`); apiary alerts and journal lines exist (`src/farmbench/engine/bees.ts:875-892`; `src/farmbench/engine/observe.ts:3780-3810`), shown as generic alert text in the journal (`src/_astro/src/components/game/journal-panel.tsx:346-360`) |
| Harvest dialog: extractable estimate, capacity, grade | no | partial | no | `manage_bees action:harvest` is a specialist generic form (`src/farmbench/tools/livestock/apiary.ts:42-50`; `src/_astro/src/game/action-catalog.ts:1240-1260`); grade exists in the engine (`src/farmbench/engine/apiary-quality.ts:127-160`) but no preview surface shows it |
| Pollination overlap card | no | no | no | Contract `bloomOverlapDays`, `settlementRisk` and `deliveryBasis` are projected per colony (`src/farmbench/engine/observe-views.ts:3836-3850`) and settled in the engine (`src/farmbench/engine/bees.ts:1720-1835`); no card shows them |
| Feed a blocked colony | no | partial | no | `manage_bees action:feed` exists through the specialist form; nothing prompts it when a window closes |
| Seven-day forage window | no | no | no | A seven-day weather outlook is on the wire (`src/_elysia/app/src/sessions/observation.ts:1114-1145`) but no apiary view reads it |
| Season chart: gain bars against flyable days | no | no | no | `buildSeasonRecap` has no apiary section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No apiary surface owns one |
| Accessibility: labelled zones, units, forecast hatch, reduced motion | no | no | no | No apiary surface; the glossary has no forage or bloom entry (`src/_astro/src/game/glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The apiary is a desk payload with no desk.** `DeskViews.apiary` is typed as `unknown` (`src/_elysia/app/src/protocol.ts:936`) and filled from the observation (`src/_elysia/app/src/sessions/observation.ts:620-635`), but no component reads it usefully; the only consumer casts an array to a record and finds no scalars (`src/_astro/src/components/game/neighbours-desk.tsx:285-291`).
- **The forage index is published but lands nowhere.** It is computed per colony (`src/farmbench/engine/observe-views.ts:3802-3812`) and dropped by the 14-field record cap (`src/_elysia/app/src/sessions/records.ts:152-172`).
- **The gate that closed is never named.** One multiplied number comes back (`src/farmbench/engine/apiary-quality.ts:394-448`); rain, wind and temperature contributions are not returned separately, so a zero-honey day cannot be explained.
- **No harvest preview.** Capacity, grade and weather-depressed extractable honey are engine values (`src/farmbench/engine/apiary-quality.ts:16-26`, `127-160`) but the harvest form is the raw specialist dialog.
- **No pollination risk surface.** The settlement already prices forage and risk (`src/farmbench/engine/bees.ts:1742-1750`) and explains it in `deliveryBasis` (`:1795-1801`), but the player sees neither before settlement.
- **No season learning.** The recap has no apiary chart, so weather-gated days cannot be separated from planning mistakes (`src/_astro/src/game/season-recap.ts:295-303`).

## Proposed UX

- **Apiary section** on the Animals desk (an `Apiary` tab beside the herd board - one new surface, not a new top-level desk): a hive card per colony - `Colony B-001 - 18 °C (optimal) - rain 0 mm - wind 3 m/s - forage 0.82 - Flyable`.
- **Forage block on the hive card:** a horizontal temperature band with `min 12`, `optimal 18-32`, `max 35` zones, a "you are here" marker and a text position (`below optimal`). Rain and wind are numbers with units; the flyable badge names the deciding gate (`Grounded: wind`).
- **Forage window strip** (one layer down): seven day cells, each `flyable` / `marginal` / `grounded`, with a hatch and the word `forecast` on projected days and solid fill on settled days.
- **Hive list** sorted by forage index, blocked hives grouped with their reason.
- **Harvest dialog:** `Extractable 42 kg (weather-depressed from 55 kg)`, a capacity meter, `Grade B preview`, and the note `estimate - settles at extraction`.
- **Pollination card:** contract, bloom stage, forage forecast, and `weather risk: high` or an honest `weather factor not published`.
- **Season chart:** daily honey bars shaded against flyable days, so the correlation is visible.
- **Empty state:** "No hives yet. Place a hive near bloom to start a forage record." with the Place action.
- **Primary flow:** hive card -> read the band and gates -> forage strip -> choose harvest, feed or inspect -> preview -> confirm -> the day settles and the journal names the gate -> the season chart.

## Data and server needs

- Publish a per-gate forage breakdown (`tempScore`, `windScore`, `rainScore`, `frostPenalty`, `bloomFactor`, `smoke`, `drought`) beside the combined index: the engine already computes each factor in `src/farmbench/engine/apiary-quality.ts:421-447`; return them in the apiary observation instead of recomputing in the UI.
- Type an `ApiaryHiveView` in the protocol (`src/_elysia/app/src/protocol.ts:930-940`) from `ApiaryObservation`: `forageIndex`, `inBloom`, `bloomCalendar`, `honeyKg`, `healthPct`, `syrupReserveKg`, `winterRisk`, `waterStressed`, contract fields (`src/farmbench/engine/observe.ts:1383-1445`; `src/farmbench/engine/observe-views.ts:3689-3860`).
- Raise the record cap or exclude the apiary from generic records so the same data is not shown twice with different completeness (`src/_elysia/app/src/sessions/records.ts:152-172`).
- Add a per-day honey-gain line (kg gained, gate that limited it, stores after) from the apiary tick (`src/farmbench/engine/bees.ts:1295-1333`) to the journal or a typed daily block.
- Expose harvest preview details (extractable kg, capacity, grade) on `manage_bees action:harvest` through `PreviewResult.details` (`src/_elysia/app/src/protocol.ts:1240-1260`).
- Include the colony id in apiary alerts so the hive card can link (`src/farmbench/engine/bees.ts:875-892`).
- Add apiary rows to the recap input (`src/_astro/src/game/season-recap.ts:295-303`).

## Accessibility

- Keyboard path: hive list -> hive card -> forage strip -> action dialog -> confirm; focus returns to the hive card.
- The temperature band is readable without colour: labelled zones, a marker with a text position and the numeric °C value.
- Rain in mm and wind in km/h always carry units; honey is kg with tabular figures.
- Forecast uncertainty is a hatch plus the word "forecast", never colour alone.
- Reduced motion: the day's honey count snaps to its value and the strip updates without sliding; sound is opt-in and never the only signal.
- Add `forage index`, `bloom` and `nectar flow` to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** bees fly only in a temperature range and are grounded by rain and wind; flowers must be blooming to give nectar.
- **Likely misconception:** "a warm sunny day means a good foraging day" - wind and rain can close the window on the warmest day, so the hive card shows all three gates side by side and no single number gets the blame.
- **First success:** reading a marginal day correctly and moving the harvest onto the optimal day before the window closes.
- **Teaching order:** temperature band -> rain gate -> wind gate -> forage index -> feeding through a blocked stretch -> harvest timing -> pollination overlap.
- **Safe practice:** Practice mode with the window always shown; feeding and inspecting are reversible, and the first harvest is previewed with no penalty for waiting (`SessionView.practice`, `src/_elysia/app/src/protocol.ts:580-586`).

## Usability risks

- **The forecast is read as a promise** - prevention: every forecast day carries a hatch and the word "forecast"; recovery: the settled day replaces it and the journal shows the miss.
- **A weather loss is blamed on the colony** - prevention: the hive card names the gate that closed and the journal repeats it; recovery: the season chart separates gated days from colony events.
- **Harvesting on a marginal day wastes capacity** - prevention: the harvest dialog shows the flyable state and warns when the estimate is below capacity; recovery: the ticket explains the shortfall.
- **Trust risk: the forage index looks measured** - prevention: label it an estimate derived from weather and bloom, and never show a decimal the engine does not publish; recovery: the detail drawer lists the inputs.

## Emotional experience and pacing

- **Before:** morning optimism - the hive is strong, the forecast is warm.
- **During:** a small tension while checking the gates and deciding whether to wait or act.
- **After:** satisfaction when the harvest lands on the good day, and a fair, non-punishing disappointment when the weather turns - the colony is fine, the day was not.
- **Peak and ending:** the peak is a harvest on a peak-flow day; the ending is the season chart showing whether timing beat the weather. Remove the feeling of being punished by a hidden rule.

## Juice and feedback moments

- **Flight window opens** (level 2): the flyable badge flips and the forage index eases to its new value; reduced motion: badge and value swap instantly; sound: a short bee hum, opt-in.
- **Honey gain posts** (level 2): the day's kg ticks into stores and the season chart adds its bar; reduced motion: final value with a 150 ms highlight; sound: none.
- **Harvest settles** (level 3): the extractor meter fills to the settled kg and the ticket rows land in order; reduced motion: final numbers; sound: one extractor spin, opt-in.

## Open questions

- Should the forage index be shown as a 0-100 score, a band name, or both - and which teaches the temperature gate faster?
- How many blocked days in a row before the game should proactively suggest feeding?
- Is the pollination overlap worth a card at all while the weather factor is not published per contract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each hive card shows temperature against its band, rain, wind and the forage index.
- [ ] Flyable and non-flyable days are distinguished, with the deciding gate named.
- [ ] Honey gain visibly rises on optimal days and falls on cold, hot, wet or windy days.
- [ ] The harvest preview uses weather-depressed nectar, and the ticket shows grade and capacity.
- [ ] Pollination overlap shows a weather effect only when the engine publishes one; otherwise an honest unavailable state.
- [ ] The season recap answers whether weather was consequential or cosmetic.

## Core dependencies (out of scope)

- The forage index, temperature bands, and rain/wind suppression are engine-owned; the UI displays them and never recomputes them (`src/farmbench/engine/apiary-quality.ts:394-448`).
- The daily honey-gain mutation and its weather factor belong to the apiary simulation (`src/farmbench/engine/bees.ts:1295-1333`).
- Applying forage weather to pollination efficacy and honey grade is engine work; until it ships the UI shows an unavailable state rather than an estimate (`src/farmbench/engine/bees.ts:1742-1750`).
- Harvest capacity, grade and settlement remain engine authority (`src/farmbench/engine/apiary-quality.ts:127-160`).
