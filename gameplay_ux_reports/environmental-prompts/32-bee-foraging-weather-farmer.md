# Bee foraging weather farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/32-bee-foraging-weather-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Apiary desk already has a Forage tab with the settled day's weather inputs and a per-hive "Engine forage index" gauge, and it is refreshingly honest: it states "These are the settled day values the engine forage index reads" and "Per-gate breakdowns are not published" (`src/_astro/src/components/game/apiary-desk.tsx:615-655`). The Hives tab also marks cards as "engine readings, not projections" (`:412-415`). What is absent is the player-facing flight report itself: no temperature band with min/optimal/max zones and a "you are here" marker, no flyable/not-flyable badge naming the deciding gate, no 7-day forage window with uncertainty, and no harvest dialog that shows weather-depressed nectar. The player sees an index number, not a reason.

## What the prompt asks for

- Per-hive flight window: temperature against min/optimal/max band, rain, wind and forage index in one glance.
- Non-flyable days named by gate and how far past the limit, not a silent zero honey gain.
- Honey gain rising on optimal days and falling on blocked days, planned around harvest/inspection/feeding.
- A 7-day flyable strip with per-gate confidence, forecast hatch for estimates and solid fill for settled days.
- Harvest preview with extractable honey estimate, grade, capacity meter and weather-depressed note.
- Pollination overlap card showing contract bloom in bad forage weather as a risk before settlement, or an honest unavailable state.
- Pickers for hive/site/bloom source; feed amount bounded by store gap, frames by what the hive holds.
- Journal lines naming the gate ("rain 6 mm — no flight; honey gain 0 kg") and receipts.
- Work orders that pause on non-flyable days with the reason and next window shown.
- Season chart separating weather-gated days from colony events; 360 px, 44 px targets, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weather inputs on forage tab | yes | partial | partial | Max/min temp, wind (m/s), rain, humidity, smoke (`src/_astro/src/components/game/apiary-desk.tsx:578-618`) |
| Per-hive forage index | yes | partial | partial | Gauge with tone thresholds 60/30 (`apiary-desk.tsx:624-655`) |
| Temperature band with zones + marker | no | no | no | Only raw max/min numbers; no band (`apiary-desk.tsx:578-602`) |
| Flyable / not-flyable badge + gate | no | no | no | Hive card shows in-bloom, winter, needs chips, not flyability (`apiary-desk.tsx:220-238`) |
| Per-gate breakdown | no | no | no | UI explicitly says "Per-gate breakdowns are not published" (`apiary-desk.tsx:650-653`) |
| 7-day forage window strip | no | no | no | Weather strip outlook has temperature/precip, not flight gates (`src/_astro/src/components/game/weather-strip.tsx:172-184`) |
| Harvest estimate with grade/capacity | partial | partial | no | Generic manage-bees action; no harvest dialog (`src/_astro/src/game/action-catalog.ts:1097-1103`) |
| Pollination weather risk | partial | partial | no | Rows show overlap days/settlement risk; weather risk unavailable until engine publishes (`apiary-desk.tsx:681-706`) |
| Feed action with cover target | partial | partial | no | Feed is a generic action; hive facts show syrup reserve and feed ETA (`apiary-desk.tsx:121-130`) |
| Journal line naming the gate | no | partial | partial | Journal explanations cover colony distress, not forage gates (`src/_astro/src/game/language.ts:491`) |
| Work order pause reason / next window | no | partial | partial | No apiary work-order view for flight gating (`src/_astro/src/game/work-window.ts`) |
| Season chart of gated vs colony days | no | no | no | Recap apiary block lists colonies/honey/withdrawals only (`src/_astro/src/game/season-recap.ts:1001-1035`) |
| Empty state | yes | partial | no | "No hives yet. Place a hive near bloom…" (`apiary-desk.tsx:385-395`) |
| No raw hive ids as labels | no | partial | no | Hive cards/detail print `colonyId` in monospace (`apiary-desk.tsx:221`, `:328-330`) |

## Gaps

- **No flight gates.** Temperature, wind and rain are shown as separate numbers with no min/optimal/max band or deciding gate (`apiary-desk.tsx:578-618`, `:650-653`).
- **The index looks measured.** The forage gauge is labeled "Engine forage index" but the hive card shows a bare "forage NN%" chip with no estimate label (`apiary-desk.tsx:247-249`, `:637-646`).
- **Wind unit mismatch.** The projection publishes `windMs` and the card prints "m/s", while the prompt's gate language and worker safety copy use km/h (`src/_astro/src/game/apiary-plan.ts:500-515`; `apiary-desk.tsx:588-591`).
- **No forecast strip.** The 7-day outlook has temperature bands only, and the strip explicitly says there are no future-day work-window verdicts (`weather-strip.tsx:154-180`).
- **No harvest dialog.** The single "Manage bees" catalog entry has only `action` and optional `colonyId` (`src/_astro/src/game/action-catalog.ts:1097-1103`; `src/_astro/src/game/action-fields.ts:415`).
- **No gate-named journal line.** Colony distress copy exists, but a zero-honey day is not attributed to a gate (`src/_astro/src/game/language.ts:491`).
- **AI trace groups bees under `other`.** `domainOfTool` has no bee/apiary prefix (`src/_astro/src/game/decision-trace.ts:5-103`).
- **Raw ids on the surface.** `colonyId` is printed verbatim on cards and detail (`apiary-desk.tsx:221`, `:328-330`).

## Proposed UX

- **Hive card forage block.** Add a temperature band with labeled min/optimal/max zones and a "you are here" marker, rain (mm) and wind (km/h) with limits, a flyable/not-flyable badge, and the forage index labeled "estimate from weather + bloom". Replace the raw `colonyId` heading with a hive name/site.
- **Forage window strip.** Seven buttons with flyable / marginal / grounded, an uncertainty hatch plus the word "forecast" on forecast days and solid fill on settled days. Each cell opens the same gate drawer listing all three gates and how far each is past its limit — no hover-only affordance.
- **Harvest dialog.** Reuse the **action dialog**: frames bounded by what the hive holds, extractable kg as a labeled estimate with a capacity meter, grade preview and a "weather-depressed" note. The ticket keeps frames, kg, grade and capacity used.
- **Feed flow.** Amount bounded by the store gap, defaulting to the days-of-cover target; receipt shows stores before → after and days of cover.
- **Pollination overlap card.** Bloom stage beside the forage forecast with "weather risk: high/moderate/low" only when the engine publishes a factor; otherwise keep the existing honest "weather risk unavailable" line (`apiary-desk.tsx:681-684`).
- **Journal + work orders.** "Hive 2: rain 6 mm — no flight; honey gain 0 kg." Apiary work orders queue for flyable days and show a pause reason and next window in the work-orders desk.
- **Season chart.** Daily honey gain bars against flyable days, with gated days separated from colony events, in the season recap.
- **Empty state.** "No hives yet. Place a hive near bloom to start a forage record." — already present.

## Data and server needs

- Typed apiary desk slice (`src/_elysia/app/src/protocol.ts:2742` types it `unknown`) with per-hive temperature band, gates (min/optimal/max, rain/wind limits), current gate state and how far past each limit.
- A forage-index estimate label and its input list for a detail drawer; the UI currently parses only the scalar index (`src/_astro/src/game/apiary-plan.ts:270-272`).
- Seven-day forage forecast with per-gate confidence and settled/estimate marker.
- Harvest readouts: extractable kg estimate, grade, capacity, weather-depressed flag.
- Redaction: site coordinates and neighbour apiary ids stay behind the desk; show site names.

## Accessibility

- Keyboard path: hive list → card → forage strip → dialog → confirm, focus restored on close.
- Temperature band readable without color: labeled zones, text position ("below optimal") and numeric °C.
- Rain mm, wind km/h, honey kg with tabular figures; forecast uncertainty is a pattern plus the word "forecast".
- Reduced motion: honey count snaps; window strip updates without sliding. Sound opt-in and never the only signal.
- 360 px: hive card, strip and dialog stack with no horizontal overflow; Harvest/Feed ≥44 px; axe-clean with dialog open and flyable badge name including the deciding gate.

## Player mental model and learnability

- **Prerequisites:** bees fly only in a temperature range and are grounded by rain and wind; flowers must bloom to give nectar.
- **Likely misconception:** "a warm sunny day is a good foraging day." Showing all three gates side by side corrects it.
- **First success:** reading a marginal day and moving the harvest onto the optimal day before the window closes.
- **Teaching order:** temperature band → rain → wind → forage index → feeding through a blocked stretch → harvest timing → overlap.
- **Safe practice:** Practice mode with the window always shown; feed/inspect reversible, first harvest previewed.

## Usability risks

- **Forecast read as promise** - prevention: uncertainty hatch + "forecast" on each day; recovery: settled day replaces it and journal shows the miss.
- **Weather loss blamed on colony** - prevention: hive card names the gate and journal repeats it; recovery: season chart separates gated days.
- **Harvest on marginal day** - prevention: dialog shows flyable state and warns when estimate is below capacity; recovery: ticket explains shortfall.
- **Trust risk: index looks measured** - prevention: label estimate, publish input list; recovery: detail drawer lists inputs.
- **Grounded day shaded with no explanation** - prevention: each non-flyable day names gate and value; recovery: day detail lists all gates.
- **No stores read as 0 kg** - prevention: "not measured" distinct from zero; recovery: inspection supplies reading.

## Emotional experience and pacing

- **Before:** morning optimism — the hive is strong, the forecast warm.
- **During:** small tension checking gates and deciding whether to wait or act.
- **After:** satisfaction on a good harvest; fair disappointment when weather turns — the colony is fine, the day was not.
- **Peak and ending:** a harvest on a peak-flow day; the season chart. Remove the feeling of a hidden rule.

## Juice and feedback moments

- **Flight window opens** (level 2): badge flips, index eases to new value; reduced motion: instant swap; sound: bee hum, opt-in.
- **Honey gain posts** (level 2): kg ticks into stores, chart adds bar; reduced motion: final value + 150 ms highlight; sound: none.
- **Harvest settles** (level 3, milestone): extractor meter fills, ticket rows land; reduced motion: final numbers; sound: extractor spin, opt-in.

## Open questions

- Forage index as 0–100 score, band name or both — which teaches the temperature gate faster?
- How many blocked days in a row before proactively suggesting feed?
- Is the overlap card worth keeping while no weather factor is published?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Hive card shows temperature band, rain, wind and forage index.
- [ ] Flyable and non-flyable days distinguished with deciding gate named.
- [ ] Harvest preview uses weather-depressed nectar; ticket shows grade/capacity.
- [ ] Overlap shows weather effect only when engine publishes one.
- [ ] Hive, site, bloom source are pickers; feed/frames bounded.
- [ ] Every non-flyable day names its gate and value against its limit.
- [ ] 360 px, no overflow, 44 px targets, axe-clean with harvest dialog open.

## Core dependencies (out of scope)

- Forage index, temperature bands and rain/wind suppression are engine-owned; the UI displays them and never recomputes.
- Daily honey-gain mutation and its weather factor belong to the apiary simulation.
- Applying forage weather to pollination efficacy and honey grade is engine work; until it ships the UI shows unavailable.
- Harvest capacity, grade and settlement remain engine authority.
