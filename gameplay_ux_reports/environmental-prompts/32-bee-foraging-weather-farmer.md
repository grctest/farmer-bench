# Bee foraging weather - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/32-bee-foraging-weather-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine publishes a per-hive forage index built from temperature, wind, rain, frost, bloom, smoke and drought, and the Apiary desk's Forage tab shows today's weather inputs and a per-hive gauge, but there is no flyable badge, no gate named when the window closes, no seven-day forage strip, no harvest or feed dialog tied to the window, and no season chart.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/32-bee-foraging-weather-farmer.e2e.ts` · 11 expected · 3 unexpected · 0 flaky · 235 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Each hive card shows temperature against its band, rain, wind and the forage index | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Wind') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Wind') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-32-b-33afc--wind-and-the-forage-index-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-32-b-33afc--wind-and-the-forage-index-/error-context.md) |
| Flyable and non-flyable days are distinguished, with the deciding gate named | gap holds | gap: no flyable/grounded day state or deciding gate exists; the engine already distinguishes them (forageIndex is 0 above 5 mm rain and 0.2 outside 12-35 °C, results stage 3) but the apiary shows one forage index and no flight-window strip [assertion: Error: expect(locator).toBeVisible() failed] |
| Honey gain visibly rises on optimal days and falls on cold, hot, wet or windy days | gap holds | gap: the Apiary desk shows only a honey total; results stage 4 says no per-day nectar-flow history is published, and F32-02 scores honey and pollination from two inconsistent weather models, so optimal and blocked days cannot be compared [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest preview uses weather-depressed nectar, and the ticket shows grade and… | gap holds | gap: the harvest action has no weather-depressed nectar estimate, no grade preview and no capacity meter; the apiary publishes no harvest ticket, and F32-04 shows grade never follows foraging weather (only smoke taint links weather to grade) [assertion: Error: expect(locator).toBeVisible() failed] |
| Pollination overlap shows a weather effect only when the engine publishes one;… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv… (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-32-b-ae006-n-honest-unavailable-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-32-b-ae006-n-honest-unavailable-state-/error-context.md) |
| The season recap answers whether weather was consequential or cosmetic | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-32-b-87391--consequential-or-cosmetic-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-32-b-87391--consequential-or-cosmetic-/error-context.md) |
| Hive, site and bloom source are pickers; feed amount and harvest frames are bounded by… | gap holds | gap: no feed or harvest form is reachable from the Apiary desk with a hive picker, a default feed amount or frames bounded by stores; results stage 6 notes harvest capacity is real but booked, not derived from the day nectar [assertion: Error: expect(locator).toBeVisible() failed] |
| Every non-flyable day names the gate that closed and the value against its limit | gap holds | gap: no grounded-day line names a gate or a value against a limit; the Forage tab publishes raw weather inputs without thresholds, though the engine gates are 12/32/35 °C, 4 m/s wind and 5 mm rain (results stage 3) [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest estimate is labelled weather-depressed and an estimate until the ticket… | gap holds | gap: there is no harvest estimate or settled ticket in the apiary, so the estimate label and the preview rows cannot be compared; F32-04 also leaves foraging weather out of the grade [assertion: Error: expect(locator).toBeVisible() failed] |
| The Apiary desk and harvest dialog at 360 px have no horizontal overflow, with 44 px… | gap holds | gap: the shared button sizes are 32 px tall (h-8), below the 44 px target the prompt promises for Feed and Harvest [assertion: Error: every action target is at least 44 px tall] |
| Axe reports no serious or critical violations with the harvest dialog open | gap holds | gap: there is no harvest dialog to open, so axe can only run over the Apiary desk [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Each hive card shows temperature against its band, rain, wind and the forage index` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Wind') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Wind') resolved to 2 elements:.
- **New truth** - `Pollination overlap shows a weather effect only when the engine publishes one;…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Pollination overlap') resolv….
- **New truth** - `The season recap answers whether weather was consequential or cosmetic` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.



### Notes
- 2 tests fail with strict-mode violations from substring `getByText` in the Apiary desk: `Wind` matches the `<dt>` `Wind` plus the paragraph `The index is the engine value over temperature, w...`, and `Pollination overlap` matches the card title plus `No pollination overlap is published. Weather risk...` - each locator resolved to 2 elements.
- The Season recap dialog never opens: after `advanceDay`, `getByRole('dialog', { name: 'Season recap' })` is not found within 20000 ms (`element(s) not found`).
<!-- test-run-evidence:end -->

## What the prompt asks for

- Per hive, temperature against the min/optimal/max band, rain, wind and the forage index, so "can they fly today?" is one look.
- A non-flyable day that says which gate closed and by how much, instead of a silent honey drop.
- Honey gain that rises on optimal days and falls on blocked days, with harvest, inspection and feeding planned around it.
- A pollination-overlap risk read on the contract card before settlement.
- A harvest dialog with weather-depressed nectar, grade and capacity limits, and a harvest ticket that keeps them.
- A season chart that separates "the weather was bad" from "I planned badly".
- Journal alerts when a flight gate closes or reopens, and a first-run flight-day card.
- Feed promoted when stores are low and the next flyable day is far away; no dead end on a grounded day.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hive card shows temperature band, rain, wind, forage index | partial | partial | no | forage chip `apiary-desk.tsx:246-248`; weather inputs `576-621`; gauge `623-654` |
| Flyable / not flyable with the deciding gate named | no | no | no | "Per-gate breakdowns are not published" `apiary-desk.tsx:649-652`; gates are engine-only `apiary-quality.ts:398-444` |
| Temperature against min/optimal/max zones | no | no | no | band constants `apiary-quality.ts:24-36`; only raw tMax/tMin shown `apiary-desk.tsx:578-585` |
| Rain and wind with units | yes | yes | no | `apiary-desk.tsx:586-594` in m/s and mm |
| Seven-day forage window strip | no | no | no | no strip exists; the weather strip has no forage field `weather-strip.tsx:76-96` |
| Harvest dialog: weather-depressed estimate, grade, capacity | partial | partial | no | harvest is a form under `manage_bees action=harvest` (`registry-apiary-harvest.ts:62-235`); capacity `apiary-quality.ts:916-950` |
| Feed promoted on a blocked stretch | partial | partial | no | Feed lives in the generic quick actions `apiary-desk.tsx:273-311`; starvation is only a need chip `apiary-plan.ts:358-364` |
| Pollination overlap weather risk | partial | partial | no | overlap and settlement risk `apiary-desk.tsx:676-708`; unavailable state `695-704` |
| Grounded-day journal line naming the gate | partial | no | no | bloom/dearth notices are engine-side (`bees.ts:856`, `apiary-gates.ts:24-28`); no gate line in the UI |
| Season chart flyable vs honey | no | no | no | the recap only folds the apiary into terminal value `season-recap.ts:166` |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- The forage index is a single number with a 60/30 tone (`apiary-desk.tsx:642-644`); the temperature, wind, rain, frost, bloom, smoke and drought gates that compose it are unpublished in the UI, so a grounded day cannot be explained.
- There is no flyable badge on the hive card; the card shows `forage N%` only when the index is published (`apiary-desk.tsx:246-248`).
- The Forage tab lists raw weather (`apiary-desk.tsx:576-621`) but not against the 12/32/35 °C band or the 4 m/s wind and 5 mm rain cutoffs the engine actually uses (`apiary-quality.ts:24-36`, `398-444`).
- No seven-day forage window exists anywhere; `weather-strip.tsx:76-96` is temperature, rain and band only.
- Harvest, feed and inspect are generic forms reached through `manage_bees` (`apiary-desk.tsx:273-311`); there is no harvest dialog showing extractable honey, capacity and grade before committing, and no "first optimal day" chip.
- A grounded day produces no line naming the gate; the player sees a lower index with no cause.
- Pollination weather risk is an honest unavailable chip (`apiary-desk.tsx:695-704`) because the engine publishes no factor; the bloom overlap is shown without a risk word.
- The season recap has no apiary or forage section (`season-recap.tsx:119-159`).

## Proposed UX

- Add a **Forage block** to each hive card: a small temperature band with min/optimal/max zones and a "you are here" marker, rain and wind as numbers with units, and a `Flyable` / `Marginal` / `Grounded` badge whose tooltip and text name the deciding gate (`Grounded · wind 9 m/s above 4`).
- Add a **Forage window strip** at the top of the Forage tab: seven day cells, each `flyable` / `marginal` / `grounded` with a hatch on forecast days and solid fill on settled days; each cell is a button opening the same gate detail, so nothing is hover-only.
- Gate detail (drawer or inline expansion) lists every gate with its value, its limit and its contribution, in the engine's order, with a `not published` state rather than a guess.
- Hive list grouped: blocked hives first with the gate that blocked them, then marginal, then flyable, sortable by forage index.
- **Harvest dialog** from the hive card: extractable honey estimate, capacity meter (extraction and storage), grade preview, and a weather-depressed note when the estimate is under capacity because of the window; confirm keeps the rows on the ticket.
- **Feed** is promoted to the primary hive-card action when stores are low and the next flyable day is more than two days out, with days of cover previewed.
- Journal line per grounded day in plain words, e.g. "Hive 2: rain 6 mm - no flight; honey gain 0 kg", and a line when the window reopens.
- **Pollination overlap card:** bloom stage beside the forage forecast and an honest `weather risk unavailable` until the engine publishes a factor.
- **Season chart:** daily honey bars against flyable days, so gated days and colony events are visually separate.
- Empty state: "No hives yet. Place a hive near bloom to start a forage record." with the Place action.

## Data and server needs

- Publish the forage index's per-gate breakdown (temperature, wind, rain, frost, bloom, smoke, drought) with each gate's value, limit and factor from `forageIndex` (`apiary-quality.ts:398-444`).
- Publish the temperature band constants (12 / 32 / 35 °C) and the wind and rain cutoffs with the hive row, or one `flyable` state plus the blocking gate id.
- Publish a seven-day forage forecast using the seeded weather path, with the estimate marker the weather strip already uses (`weather-strip.tsx:52-96`).
- Publish per-hive harvest readiness: extractable kg, extraction and storage capacity, grade preview, and the weather-depressed flag (`apiary-quality.ts:916-950`).
- Publish the next flyable day per hive so feed can be promoted deterministically.
- Publish a honey-gain-per-day series for the season chart.
- Keep the gate formulas, daily honey mutation and pollination efficacy engine-owned.

## Accessibility

- Keyboard path: hive list → hive card → forage strip → action dialog → confirm, with focus restored on close.
- The temperature band is readable without colour: labelled zones, a marker with a text position ("below optimal"), numeric °C values.
- Rain (mm) and wind (km/h or m/s, consistently) always carry units; honey in kg with tabular figures.
- Forecast uncertainty is a pattern plus the word "forecast", never colour alone.
- Reduced motion: honey counts snap to value and the strip updates without sliding; sound is opt-in and a window chime is never the only signal.
- At 360 px the hive card, forage strip and harvest dialog stack in one column with no horizontal overflow; Harvest and Feed are 44 px targets.
- Axe clean on the Apiary desk with the harvest dialog open; the flyable badge's name includes the deciding gate and matches its visible text.

## Player mental model and learnability

- **Prerequisites:** bees fly only in a temperature range and are grounded by rain and wind; flowers must be blooming to give nectar.
- **Likely misconception:** "A warm sunny day means a good foraging day." Wind and rain can close the window on the warmest day, so the card shows all gates side by side and no single number gets the blame.
- **First success:** reading a marginal day correctly and moving the harvest onto the optimal day before the window closes.
- **Teaching order:** temperature band → rain gate → wind gate → forage index → feeding through a blocked stretch → harvest timing → pollination overlap.
- **Safe practice:** Practice mode with the window always shown; feeding and inspecting are reversible and the first harvest is previewed with no penalty for waiting.

## Usability risks

- **The forecast is read as a promise** - prevention: every forecast day carries a hatch and the word "forecast"; recovery: the settled day replaces it and the journal shows the miss.
- **A weather loss is blamed on the colony** - prevention: the hive card names the gate that closed and the journal repeats it; recovery: the season chart separates gated days from colony events.
- **Harvesting on a marginal day wastes capacity** - prevention: the harvest dialog shows flyable state and warns when the estimate is below capacity; recovery: the ticket explains the shortfall.
- **Trust risk: the forage index looks measured** - prevention: label it an estimate derived from weather and bloom, and never show a decimal the engine does not publish; recovery: the gate detail lists the inputs.
- **A grounded day is shaded with no explanation** - prevention: each non-flyable day names its gate and how far past the limit; recovery: day detail lists all gates.
- **A hive with no stores reading appears empty** - prevention: "not measured" instead of 0 kg; recovery: an inspection supplies the reading and Feed uses the gap.

## Emotional experience and pacing

- **Before:** morning optimism - the hive is strong and the forecast is warm.
- **During:** a small tension while checking the gates and deciding whether to wait or act.
- **After:** satisfaction when the harvest lands on the good day; a fair, non-punishing disappointment when the weather turns - the colony is fine, the day was not.
- **Peak and ending:** the peak is a harvest on a peak-flow day; the ending is the season chart showing whether timing beat the weather. Remove the feeling of being punished by a hidden rule.

## Juice and feedback moments

- **Flight window opens** (level 2): the flyable badge flips and the forage index eases to its new value; reduced motion: badge and value swap instantly; sound: a short bee hum, opt-in.
- **Honey gain posts** (level 2): the day's kg ticks into stores and the season chart adds its bar; reduced motion: final value with a brief highlight; sound: none.
- **Harvest settles** (level 3, milestone): the extractor meter fills to the settled kg and the ticket rows land in order; reduced motion: final numbers; sound: one extractor spin, opt-in.

## Open questions

- Should the forage index be a 0-100 score, a band name, or both - and which teaches the temperature gate faster?
- How many blocked days in a row before the game should proactively suggest feeding?
- Is the pollination overlap worth a card at all while the engine publishes no weather factor?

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
- [ ] Hive, site and bloom source are pickers; feed amount and harvest frames are bounded by stores and capacity.
- [ ] Every non-flyable day names the gate that closed and the value against its limit.
- [ ] The harvest estimate is labelled weather-depressed and an estimate until the ticket settles, and the ticket keeps the preview's rows.
- [ ] The Apiary desk and harvest dialog at 360 px have no horizontal overflow, with 44 px action targets.
- [ ] Axe reports no serious or critical violations with the harvest dialog open.

## Core dependencies (out of scope)

- The forage index, temperature bands and rain/wind suppression are engine-owned; the UI displays them and never recomputes them.
- The daily honey-gain mutation and its weather factor belong to the apiary simulation.
- Applying forage weather to pollination efficacy and honey grade is engine work; until it ships the UI shows an unavailable state rather than an estimate.
- Harvest capacity, grade and settlement remain engine authority.
