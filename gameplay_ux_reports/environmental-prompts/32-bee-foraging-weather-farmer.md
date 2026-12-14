# Bee foraging weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/32-bee-foraging-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - an Apiary desk now exists (Hives / Bloom / Forage / Pollination / Siting, reachable from the farmstead BEE tile) and shows per-hive forage percentages, the engine bloom calendar, field nectar rows, today's wind/rain/temperature beside the index, pollination rows and siting drift; still missing are the temperature band with a marker, a flyable/grounded badge naming the deciding gate, the 7-day forage strip, a harvest preview with grade and capacity, flight-gate journal alerts and any apiary season chart.

## What the prompt asks for

- Read the flight window per hive at a glance: temperature against the min/optimal/max band, rain, wind and the forage index.
- Make non-flyable days legible: name the gate that closed and by how much instead of silently dropping honey gain.
- Reward timing: honey gain rises on optimal days and falls on blocked days; plan harvest, inspection and feeding around it.
- Show the pollination overlap: a blooming contract crop in bad forage weather shows its risk before settlement.
- Harvest honestly: weather-depressed nectar shows in extractable honey and the harvest ticket, with grade and capacity visible.
- Learn the year: the recap separates "the weather was bad" from "I planned badly".
- A first-run flight-day tutorial card and a Journal alert whenever a flight gate closes or reopens.
- Manual hive pickers in the apiary tool group; an AI cockpit view with the forage calls, their weather inputs, the honey delta and rejected calls with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hive card: forage index and bloom state | yes | partial | partial | Card shows `forage N%`, `in bloom`, honey, health (`src/_astro/src/components/game/apiary-desk.tsx:217-252`); percent is `Math.round(index*100)` (`src/_astro/src/game/apiary-plan.ts:555-559`) |
| Temperature band min/optimal/max with marker | no | no | no | Band constants exist engine-side (`src/farmbench/engine/apiary-quality.ts:29`, `:36`, `:42`) and feed `tempScore` (`:421-427`); no UI file references them |
| Rain and wind shown with the index | partial | no | no | Forage tab lists today's max/min temp, wind m/s, rain mm, humidity, smoke (`apiary-desk.tsx:577-611`); farm-wide, not per hive, no band |
| Flyable / grounded badge naming the gate | no | no | no | No `flyable` string exists anywhere under `src/`; index is one multiplied number (`apiary-quality.ts:421-447`); desk admits per-gate breakdowns are unpublished (`apiary-desk.tsx:649-652`) |
| Seven-day forage window strip | no | no | no | `weather.days` is served (`src/_elysia/app/src/protocol.ts:1152-1165`; `src/_elysia/app/src/sessions/observation.ts:1118-1140`) but only the water desk reads it (`src/_astro/src/components/game/water-desk.tsx:358-359`) |
| Bloom calendar and field nectar rows | yes | partial | partial | Bloom tab renders engine windows and per-field nectar (`apiary-desk.tsx:477-546`; `apiary-plan.ts:444-456`, `:484-508`) |
| Hive list sorted by forage, blocked grouped | partial | n/a | n/a | Sort toggles only attention/honey (`apiary-desk.tsx:373-382`, `:399-410`); needs chips rank reasons (`apiary-plan.ts:353-408`) |
| Pollination overlap with weather risk or honest unavailable | partial | partial | no | Rows show overlap days, delivery basis and settlement risk, else `weather risk unavailable` (`apiary-desk.tsx:676-708`; `apiary-plan.ts:527-553`); no bloom stage or forecast |
| Harvest preview: extractable, capacity, grade | no | partial | no | Dry-run is supported for the apiary domain (`src/farmbench/tools/registry.ts:218-231`) and returns grade/capacity (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:414-427`), but the dialog renders only cents-shaped lines (`src/_astro/src/game/settlement-preview.ts:37`, `:129-141`; `src/_astro/src/components/game/action-dialog.tsx:265-297`) |
| Feed a blocked colony, promoted when urgent | partial | partial | no | QuickActions expose every apiary action with colony prefill (`apiary-desk.tsx:273-312`); starvation need exists (`apiary-plan.ts:358-364`) but Feed is never promoted to primary |
| Journal line when a flight gate closes or reopens | no | no | no | Apiary alerts cover water, health, mite, smoke, siting, queen, feed, withdrawal, dearth and bloom only (`src/farmbench/engine/bees.ts:854-961`), rendered as generic alert text (`src/_astro/src/components/game/journal-panel.tsx:346-360`) |
| Season recap: gated days vs planning | no | n/a | n/a | Apiary appears only as a herd-value money row (`src/_astro/src/game/season-recap.ts:146-149`) |
| First-run flight-day tutorial | no | n/a | n/a | Onboarding dialog has no apiary content (`src/_astro/src/components/game/onboarding-dialog.tsx`, 69 lines) |
| Empty state | yes | n/a | n/a | "No hives yet. Place a hive near bloom to start a forage record." with actions (`apiary-desk.tsx:384-395`) |
| Accessibility: tab semantics, gauge aria, units | partial | n/a | n/a | Tabs carry `role=tab`/`aria-selected`/`aria-controls` (`apiary-desk.tsx:903-932`); gauge is a labelled `progress` with unit (`src/_astro/src/components/common/game-ui.tsx:76-78`); no band zones, hatch or glossary entries (`src/_astro/src/game/glossary.ts:203` is the only `forage` hit) |
| Manual hive pickers in the apiary tool group | n/a | partial | n/a | Desk buttons prefill `colonyId` into the generic action form (`apiary-desk.tsx:290-296`); reads are `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:187-191`) and `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts:23-30`) |
| AI cockpit apiary job view | n/a | n/a | partial | Job view is a generic log/timeline (`src/_astro/src/islands/AIScreen.tsx:820-850`); decision trace groups tools by domain and lists errored codes (`src/_astro/src/islands/RunDetail.tsx:553`; `src/_astro/src/game/decision-trace.ts:258-277`), with no forage inputs or honey delta |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The hive card stops at one number.** It shows `forage N%` but no rain, wind, temperature or gate (`apiary-desk.tsx:238-252`); those inputs live one tab away and farm-wide (`:569-622`), so "can they fly today?" is still a two-screen read.
- **Every hive gauge shows the same value.** The published index depends only on weather and bloom (`src/farmbench/engine/observe-views.ts:3795-3808`), yet the desk draws one gauge per hive (`apiary-desk.tsx:629-647`), implying per-hive measurement that does not exist.
- **The gauge's 60/30 colour cutoffs are invented UI bands** (`apiary-desk.tsx:642-645`) and are not labelled as such; the engine publishes no flyable threshold.
- **No temperature band** even though min/optimal/max are calibrated (`apiary-quality.ts:29-42`); the UI cannot honestly draw 18-32 °C without a published band field.
- **The 7-day forecast is on the wire and unused by the apiary** (`protocol.ts:1152-1165`; `observation.ts:1118-1140`; only `water-desk.tsx:358-359` reads it).
- **Parsed but unrendered hive data:** `nectarWindow` is parsed per hive (`apiary-plan.ts:176-187`, `:334-336`) and never shown on the card or detail; the Bloom tab shows field windows instead (`apiary-desk.tsx:512-546`).
- **Pollination tab has no bloom stage or forage forecast** - only overlap days and a settlement-risk chip (`apiary-desk.tsx:686-705`), so the contract's weather exposure cannot be judged before settlement.
- **No harvest preview surface:** grade, extraction/storage capacity and the capacity note are returned (`registry-apiary-harvest.ts:414-427`) but filtered out of the ticket (`settlement-preview.ts:37`).
- **No season learning, tutorial or gate alert:** apiary alerts are need-based (`bees.ts:854-961`) and the recap has no apiary block (`season-recap.ts:146-149`).

## Proposed UX

- **Keep the Apiary tab; upgrade the hive card** to a flight block: `18 °C (optimal) · rain 0 mm · wind 3 m/s · forage 82%`, a band marker with a text position, and a state word. When the engine cannot say which gate decided, write `grounded by weather - the engine does not publish which gate` instead of a false badge.
- **Temperature band component:** horizontal 12 → 35 °C track, shaded 18-32 optimal zone, "you are here" marker, text position (`below optimal`), numeric °C - readable without colour. Today it can render only if the band (or today's tMax) is published with the constants.
- **Forage tab:** one card pairing today's inputs with the index, plus a 7-day strip built from `weather.days`, each cell showing temp/rain/wind with a hatch and the word `forecast`; a flyable/marginal/grounded verdict appears only when the engine publishes gate thresholds.
- **Hive list:** add `forage` to the sort toggle and keep the danger-first grouping (`apiary-plan.ts:353-408`); blocked hives show their top need chip and a `feed` shortcut.
- **Harvest preview:** in the Hives tab or the action dialog show `Honey in supers X kg · extraction cap Y · storage cap Z · grade G`, flag `capacityBound`, and label `estimate - settles at extraction`; the ticket then repeats grade and the shortfall reason.
- **Pollination card per contract:** contract id, bloom stage from `bloomCalendar`, overlap days, today's forage %, and `weather risk: high/moderate/low` only if a factor is published; otherwise keep the honest unavailable chip and show `settlementRisk` when present.
- **Journal:** a line when a bloom window opens or closes (derivable from `bloomCalendar`, `observe-views.ts:3814-3825`) and, once published, when a flight gate closes or reopens; each line carries the colony id and a Feed/Wait affordance.
- **Season recap:** an apiary block with honey lots harvested, days in bloom, harvest-day forage average, and gated days once the engine counts them.
- **First-run:** a flight-day card on first hive placement that deep-links to the Forage tab.
- **Primary flow:** BEE tile -> Apiary tab -> hive card flight block -> Forage tab (inputs + 7-day strip) -> choose harvest, feed or inspect -> preview with grade/capacity -> confirm -> settled ticket -> bloom/gate journal line -> season recap.

## Data and server needs

- Type `ApiaryDeskView` in the protocol instead of `apiary?: unknown` (`protocol.ts:936`) from `ApiaryObservation` (`src/farmbench/engine/observe.ts:1384-1456`), so `apiary-plan.ts` stops parsing loose records (`:133-165`).
- Publish the forage band (min/optimal/max) with today's tMax so the UI never hardcodes 12/18/32/35 (`apiary-quality.ts:29-42`).
- Bind `weather.days` into the apiary desk for the 7-day strip (already in `TurnContext`, `protocol.ts:1152-1165`).
- Render non-cents apiary details in the preview (`action-dialog.tsx:265-297`): `honeyGrade`, `extractionCapacityKg`, `storageCapacityKg`, `capacityBound`, `unharvestedKg`, `capacityNote` are already in the harvest result (`registry-apiary-harvest.ts:414-427`).
- Add a per-day honey-gain line (`kg gained`, limiting input, stores after) from the apiary tick (`bees.ts:1295-1333`; `updateColony` `:428-458`) to the day recap or journal.
- Add apiary rows to the season recap input (`season-recap.ts:139-149`).
- Raise the 14-field record cap or exclude the apiary from generic records so the Desk and All records do not disagree (`src/_elysia/app/src/sessions/records.ts:125`, `:149-172`).
- Include the colony id and enabling tool in every apiary alert consistently (`bees.ts:854-961` already embeds ids in messages) and add a flight-gate alert kind.
- Note the desk payload is bounded to 40 hives, 8 levels, 64 keys (`observation.ts:109-137`); the desk states the 40-hive cap (`apiary-desk.tsx:411-414`).

## Accessibility

- Keyboard path: BEE tile -> Apiary tab -> hive card -> Forage tab -> action dialog -> confirm; the office dialog traps focus (`office-dialog.tsx:313`) but the hive detail has no explicit focus return.
- Tabs use `role=tab` with `aria-selected` and `aria-controls` (`apiary-desk.tsx:903-932`) but no roving tabindex or arrow-key handling; add APG tab keyboard support.
- `MetricGauge` exposes a labelled `progress` with `${value}${unit} of ${max}` as `aria-valuetext` (`game-ui.tsx:76-78`); add the band name and a plain-language position when the band ships.
- Units: temperature °C, rain mm, honey kg, wind m/s (`apiary-desk.tsx:580-607`, `:245`, `:108`); the prompt asks wind in km/h - pick one unit and label it, and keep honey in tabular figures (`:88`).
- The temperature band must be readable without colour: labelled zones, marker with text position, numeric values.
- Forecast uncertainty must be a hatch plus the word `forecast`, never colour alone; no apiary forecast exists yet.
- Tone chips carry words (`steady`, `watch`, `act now`, `in bloom`) so meaning is not colour-only (`apiary-desk.tsx:217-236`); keep that when adding a flyable badge.
- Reduced motion: the apiary has no animation yet; when adding the badge flip and gauge easing, make both snap instantly under reduced motion.
- Add `forage index`, `bloom window`, `nectar flow`, `hive` and `grounded` to the glossary (`glossary.ts:203` currently matches `forage` only inside a TMR entry).

## Player mental model and learnability

- **Prerequisites:** bees fly only in a temperature range and are grounded by rain and wind; flowers must be blooming to give nectar; a treated hive's honey is held.
- **Likely misconception:** "a warm sunny day means a good foraging day." The desk cannot correct it yet: it shows one composite index and openly says the per-gate breakdown is unpublished (`apiary-desk.tsx:649-652`), so wind and rain never get named.
- **First success:** today the nearest is spotting a mown-forage blackout (`apiary-desk.tsx:455-476`) or the next bloom window (`:502-507`); the intended success - moving a harvest onto an optimal day before the window closes - has no window to read.
- **Teaching order:** temperature band -> rain gate -> wind gate -> forage index -> feeding through a blocked stretch -> harvest timing -> pollination overlap. The desk currently starts at step four (the index) with the bloom calendar.
- **Safe practice:** Practice mode exists (`src/_elysia/app/src/protocol.ts:596`); feeding is reversible and harvest requires the evening phase (`registry-apiary-harvest.ts:68-72`), so a blocked attempt costs nothing and teaches the phase rule.

## Usability risks

- **The forage index is read as a measured value** - prevention: label it `estimate from weather and bloom`, show its inputs beside it, never a decimal the engine does not publish (`apiary-plan.ts:555-559` keeps it integer); recovery: a detail drawer listing temp, wind, rain, bloom, smoke and drought.
- **Per-hive gauges imply per-hive differences** - prevention: one farm-wide flight gauge plus per-hive honey/health, or a note that the index is shared (`observe-views.ts:3795-3808`); recovery: state the shared basis in the caption.
- **The 60/30 colours are read as engine bands** - prevention: label them "display band" or use the engine band once published (`apiary-desk.tsx:642-645`).
- **Harvest looks simpler than it is** - prevention: show grade, capacity and `capacityBound` in the preview (`registry-apiary-harvest.ts:414-427`); recovery: the settled ticket explains the shortfall (`:426-427`).
- **A zero-honey day is blamed on the colony** - prevention: name the dearth/gate in the journal (`bees.ts:956-961` names the dearth only after the grace window); recovery: the season chart separates gated days from colony events.
- **Today's settled weather is read as tomorrow's forecast** - prevention: the Forage tab says "settled day values" (`apiary-desk.tsx:618-620`); keep that wording distinct from any forecast hatch.

## Emotional experience and pacing

- **Before:** optimism - the BEE tile shows hives, in bloom and attention count (`src/_astro/src/components/game/farm-board.tsx:324-361`), and the desk header repeats the summary (`apiary-desk.tsx:865-887`).
- **During:** the Forage tab offers a number but no decision (no gates, no window), so the intended tension of "wait or act?" collapses into reading a percentage.
- **After:** satisfaction only when honey kg visibly moves (`apiary-desk.tsx:245`); the harvest ticket appears in the action dialog, not on the desk, so the payoff is off-surface.
- **Peak and ending:** the peak should be a harvest on a peak-flow day; the ending should be the season chart showing whether timing beat the weather - the recap has no apiary chart (`season-recap.ts:146-149`). Remove the feeling of a hidden rule: the composite index currently hides which gate bit.

## Juice and feedback moments

- **Forage gauge updates** (level 1): the gauge and `%` ease to the new value with a 150 ms numeric highlight; reduced motion: instant swap; sound: none. Decision surface, so level 1.
- **Flight window opens or closes** (level 2): the state chip flips (`in bloom` / `grounded`) and the index eases; reduced motion: badge and value swap instantly; sound: a short bee hum, opt-in, never the only signal.
- **Harvest settles** (level 3): the extractor capacity meter fills to the settled litres and ticket rows land in order; reduced motion: final numbers only; sound: one extractor spin, opt-in.
- **Mown-forage blackout** (level 1): already a `role=alert` card (`apiary-desk.tsx:455-476`); keep it calm and word-led, no shake.

## Open questions

- Should the forage index be a 0-100 score, a band name, or both - given every hive shares one value today?
- How many blocked days in a row should promote Feed to the primary action, given the Needs list already ranks starvation as danger (`apiary-plan.ts:358-364`)?
- Is the pollination card worth keeping while it shows no bloom stage and only a settlement-risk chip (`apiary-desk.tsx:676-708`)?
- Does a 7-day apiary strip help when the underlying index is updated daily and has no published gate thresholds?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each hive card shows temperature against its band, rain, wind and the forage index.
- [ ] Flyable and non-flyable days are distinguished, with the deciding gate named - or an honest "gate not published" state.
- [ ] Honey gain visibly rises on optimal days and falls on cold, hot, wet or windy days.
- [ ] The harvest preview uses weather-depressed nectar, and the ticket shows grade and capacity.
- [ ] Pollination overlap shows a weather effect only when the engine publishes one; otherwise an honest unavailable state.
- [ ] The season recap answers whether weather was consequential or cosmetic.

## Core dependencies (out of scope)

- The forage index, temperature bands and rain/wind suppression are engine-owned; the UI displays them and never recomputes them (`src/farmbench/engine/apiary-quality.ts:398-448`).
- The per-gate breakdown must come from the engine: the factors are local variables today (`apiary-quality.ts:421-435`), so no client can name the deciding gate honestly.
- A flyable/grounded verdict and any "gated days" season count need engine-published semantics, not a UI threshold.
- The daily honey-gain mutation and its weather factor belong to the apiary simulation (`src/farmbench/engine/bees.ts:1295-1333`; `updateColony` `:428-458`).
- Applying forage weather to pollination efficacy is engine work: `pollinationFactor` already consumes `forageWeatherFactor` at the agronomy seam (`src/farmbench/engine/agronomy-field-weather.ts:8-28`), but no per-contract weather factor is published for the card.
- A weather-depressed versus counterfactual nectar estimate for the harvest preview is engine work; today only the settled pile exists.
- Harvest capacity, grade and settlement remain engine authority (`apiary-quality.ts:128-180`, `:913-944`; `registry-apiary-harvest.ts:68-72`, `:414-427`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The hive card stops at one number.** It shows `forage N%` but no rain, wind, temperature or gate (`apiary-desk.tsx:238-252`); those inputs live one tab away and farm-wide (`:569-622`), so "can they fly today?" is still a two-screen read.
  - **Every hive gauge shows the same value.** The published index depends only on weather and bloom (`src/farmbench/engine/observe-views.ts:3795-3808`), yet the desk draws one gauge per hive (`apiary-desk.tsx:629-647`), implying per-hive measurement that does not exist.
  - **The gauge's 60/30 colour cutoffs are invented UI bands** (`apiary-desk.tsx:642-645`) and are not labelled as such; the engine publishes no flyable threshold.
  - **No temperature band** even though min/optimal/max are calibrated (`apiary-quality.ts:29-42`); the UI cannot honestly draw 18-32 °C without a published band field.
  - **The 7-day forecast is on the wire and unused by the apiary** (`protocol.ts:1152-1165`; `observation.ts:1118-1140`; only `water-desk.tsx:358-359` reads it).
  - **Parsed but unrendered hive data:** `nectarWindow` is parsed per hive (`apiary-plan.ts:176-187`, `:334-336`) and never shown on the card or detail; the Bloom tab shows field windows instead (`apiary-desk.tsx:512-546`).
  - **Pollination tab has no bloom stage or forage forecast** - only overlap days and a settlement-risk chip (`apiary-desk.tsx:686-705`), so the contract's weather exposure cannot be judged before settlement.
  - **No harvest preview surface:** grade, extraction/storage capacity and the capacity note are returned (`registry-apiary-harvest.ts:414-427`) but filtered out of the ticket (`settlement-preview.ts:37`).
  - **No season learning, tutorial or gate alert:** apiary alerts are need-based (`bees.ts:854-961`) and the recap has no apiary block (`season-recap.ts:146-149`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
