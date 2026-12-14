# Wind drift and downwind exposure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine computes a continuous drift risk from wind speed, direction and neighbour geometry, derives a wind-scaled setback and a deposition factor, refuses a spray above tolerance, and files a persisted complaint-to-standing chain, but the dashboard never shows any of it: the spray is a generic chore, the wind is a bare m/s chip, and the neighbour desk shows standings without exposure.

## What the prompt asks for

- Continuous wind: speed in mph, direction, and the trend, not a single "windy" badge.
- A setback ring around downwind neighbours that grows with wind speed and swings with direction, drawn on the field map.
- A deposition split - target versus off-target - labelled as an estimate, with the wind snapshot that produced it.
- A hold-or-proceed spray decision driven by the computed drift risk, not a binary gate.
- Neighbour exposure and complaint risk shown before spraying, and the standing delta shown after a complaint.
- The standing feedback loop: what the change allows or costs later, shown as settled.
- A season recap comparing wind-smart passes with drifting ones.
- Complaint inbox cards with the field, the wind at the time, the off-target estimate and the standing delta.
- An empty state, crew-aware work orders, and an automation that holds above a tolerance and names the tolerance and next window.
- Accessibility: "from SW" as text plus arrow, pattern as well as colour for the deposition bar, units and tabular figures, estimate styling, reduced motion, and plain copy for "setback", "deposition" and "off-target".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Continuous wind speed, direction and trend | partial | partial | no | Today's weather carries `windMs` and `windDirectionDeg` (`src/farmbench/engine/observe-views.ts:1797`); the Manual `WeatherCard` shows `wind N m/s` only (`src/_astro/src/components/play/weather-card.tsx:79,101-103`); `WeatherDayView` has no direction field (`src/_elysia/app/src/protocol.ts:1152-1161`) |
| Setback ring scaling with wind | no | no | no | `driftSetbackDistanceM` is `30 m + 6 m per m/s over 5` (`src/farmbench/engine/weather.ts:1659-1670`); `driftGeometry` is projected per field (`observe-views.ts:671-720,811-827`) but no frontend reads it |
| Deposition split, target vs off-target | no | no | no | `driftDepositionFactor` resolves directional deposition (`weather.ts:1624-1656`); the apiary drift readout is the only consumer (`observe-views.ts:3712-3730`) |
| Hold-or-proceed risk on screen | partial | partial | partial | `sprayField` refuses above tolerance with the risk, tolerance and `enablingTool: get_drift_risk` (`src/farmbench/tools/registry/field-work.ts:391-416`); `sprayStop.driftDecision` is projected (`observe-views.ts:3122-3166`) but unrendered |
| Neighbour exposure and complaint risk before spraying | no | no | partial | `get_drift_risk` returns risk, decision, water setback and neighbours (`src/farmbench/tools/registry/community.ts:1864-1922`); it is not a curated action |
| Standing delta after a complaint | partial | partial | no | The chain persists standing and a buyer-terms multiplier (`src/farmbench/engine/community.ts:852-940`); the neighbour desk shows standings and complaint counts (`src/_astro/src/components/game/neighbours-desk.tsx:119-144,238-265,398-448`) |
| Complaint inbox card with cause | partial | partial | no | Complaints appear as a generic alert line in the journal Alerts tab (`src/_astro/src/components/game/journal-panel.tsx:346-360`), without wind, field or off-target amount |
| Standing effect on later operations | partial | partial | no | `counterparty-plan.ts` explains low standing generically (`src/_astro/src/game/counterparty-plan.ts:442-465`); no drift-specific ledger |
| Season recap comparison | no | no | no | `buildSeasonRecap` has no weather or community section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No drift surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No spray desk or drift surface.** Spray is a chore button (`src/_astro/src/game/action-catalog.ts:106-114`) that opens the generic action dialog; there is no wind block, plume, setback or deposition bar anywhere in Guided Farm.
- **The wind is one number.** `WeatherCard` prints `wind N m/s` (`src/_astro/src/components/play/weather-card.tsx:101-103`) with no direction, gust band or trend, and `Hud` shows no wind at all (`src/_astro/src/components/game/farm-summary.tsx:83-89`).
- **The computed drift read is dead data.** `sprayStop` (work-window verdict, code, next-day band, drift decision) and `driftGeometry` (setback metres and deposition factor) are projected per field (`src/farmbench/engine/observe-views.ts:3122-3166,671-720`) but no `src/_astro` file reads either key.
- **The only exposure tool is uncurated.** `get_drift_risk` has exactly the numbers the prompt wants (`src/farmbench/tools/registry/community.ts:1888-1920`), but it exists only in the Manual tool browser.
- **The refusal is the first warning.** The player learns about drift when `spray_field` rejects the booking (`src/farmbench/tools/registry/field-work.ts:402-415`), not before.
- **The complaint is anonymous.** The journal shows a summary sentence; the field, the wind at the time, the off-target estimate and the standing delta are spread across engine state with no card.
- **No automation visibility.** A rule that holds sprays above tolerance has no surface naming its tolerance or next window.
- **No recap lesson.** Wind-smart versus drifting passes are never tallied.

## Proposed UX

- **Wind block on the Field desk and the spray dialog:** a compass arrow with `from SW, 12 mph` in text, a gust band `9-15 mph`, a small trend sparkline and `reading 4 min old`. The arrow is never the only channel.
- **Setback ring on the farm board:** a dashed ring around each downwind neighbour at the computed distance, captioned `42 m setback - grows with wind, swings with direction`, with a text row in the field card `Nearest neighbour: creek, 380 m, SW, outside setback`.
- **Deposition bar in the spray dialog:** one bar split `on target 82%` / `off target 18%`, the wind snapshot that produced it, and an `estimate` tag. Pattern fills as well as colour.
- **Neighbour exposure card** in the dialog footer: each neighbour with bearing, distance, exposure band and complaint risk, plus `A complaint would cost about X standing points - standing changes contract terms`. A `Hold and queue` button beside `Spray now` with `next calmer window: tomorrow morning (band)`.
- **Complaint card** in the journal: field, product, wind at the time, off-target estimate, standing delta and `See what this changes`. A `Standing ledger` row on the Neighbours desk lists recent deltas and the operations they affect.
- **Season recap row** `Wind-smart sprays: 14 of 18 passes - 2 complaints, standing 74 - drifting passes cost $X in worse terms`.
- **Empty state:** `No drift complaints this season. Wind is the risk to watch: the plume shows where the spray would go before you confirm.`
- **Primary flow:** open the field -> read the compass and ring -> open Spray -> read the split and the neighbour risk -> hold or confirm -> read the receipt -> follow any complaint to the ledger.

## Data and server needs

- Render the already-projected `sprayStop` and `driftGeometry` field blocks (per field setback metres, deposition factor, drift decision code, risk, tolerance and next-day band) in a typed field view (`src/farmbench/engine/observe-views.ts:671-720,3122-3166`).
- Add `windDirectionDeg` to `WeatherDayView` and the field wind block (`src/_elysia/app/src/protocol.ts:1152-1161`); the value exists today (`observe-views.ts:1797`).
- Curate `get_drift_risk` as a read-only Guided Farm action or publish its payload (`driftComplaintRisk`, `sprayDriftDecision`, `waterSetback`, `neighbours`) into the context (`src/farmbench/tools/registry/community.ts:1864-1922`).
- Project the complaint chain (`standingDelta`, `standing`, `termsMultiplier`) into the neighbour record or a `community` desk view (`src/farmbench/engine/community.ts:852-940`; `src/_elysia/app/src/protocol.ts:937-941`).
- Attach a spray stop-rule preview (`windKphMax`, `rainRisk`) to the spray preview details so the hold cost is engine-priced (`src/farmbench/tools/registry/observability.ts:2828-2900`).
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69`): wind and deposition are not seeds.

## Accessibility

- Keyboard path: field -> wind block -> Spray -> preview -> confirm, with focus trapped in the dialog and restored on close.
- Direction is text plus arrow (`from SW`), never the arrow alone; target and off-target use pattern as well as colour.
- Numbers carry units (mph, metres, %) and tabular figures; estimates carry an `estimate` tag and a lighter weight than settled values.
- Reduced motion: the plume and compass snap to the current reading with a short highlight.
- Plain copy: "setback" has a glossary entry (`src/_astro/src/game/glossary.ts:408-413`); "deposition" and "off-target" need entries and first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** spray droplets travel with the wind, and the neighbour downwind is the one at risk.
- **Likely misconception:** "low wind means no drift". Direction and distance matter as much as speed - a light wind pointed at a neighbour still carries product. The deposition split breaks the assumption with a number.
- **First success:** choosing a window where the plume stays on the field and the neighbour card drops to low risk.
- **Teaching order:** wind compass -> setback ring -> deposition split -> neighbour exposure -> complaint -> standing.
- **Safe practice:** practice mode with the first neighbour far away and the wind steady; the first real complaint is previewed as a "what if".

## Usability risks

- **The arrow is read as "wind goes this way"** - prevention: the caption says `from SW` and the plume is drawn from the field toward the neighbour; recovery: the neighbour card repeats the bearing in words.
- **One wind reading is trusted for the whole pass** - prevention: show the reading's age and trend; recovery: the receipt shows the wind actually used.
- **The deposition estimate is read as settled** - prevention: estimate styling, the wind snapshot and a `may differ at settlement` note; recovery: the receipt reconciles it.
- **A complaint looks arbitrary** - prevention: the complaint card replays wind, direction, distance and off-target amount; recovery: the standing history shows the cause and the path back.
- **Trust risk: standing changes contract terms invisibly** - prevention: the ledger names each affected operation; recovery: the counterparty plan explains the multiplier.

## Emotional experience and pacing

- **Before:** focused optimism - the tank is full and the forecast has a gap.
- **During:** a held breath as the wind veers; the preview numbers are the tension.
- **After:** either the clean satisfaction of a plume that stayed home, or the sting of a complaint with a clear cause.
- **Peak and ending:** the peak is the deposition bar settling with the neighbour still green; the ending is the standing ledger at season close. Remove guilt without explanation - every consequence names its cause.

## Juice and feedback moments

- **Wind compass settles on a reading** (level 1): the needle eases to the value while the mph counts to the final number; reduced motion: final needle and number; sound: none.
- **Deposition plume preview** (level 2): the plume bends toward the neighbour and the off-target slice grows with a soft colour shift; reduced motion: static split bar; sound: a faint wind bed, opt-in.
- **A complaint is filed** (level 2): the complaint card lands in the inbox with the standing delta counting down; reduced motion: final delta; sound: one low note, opt-in.

## Open questions

- Is continuous wind wobble teachable, or does it make the spray decision feel random?
- Should neighbour complaint risk read as a band or as a single labelled number?
- How much standing detail stays legible before the community system becomes a second spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Wind speed in mph and direction are visible before a spray is confirmed.
- [ ] The setback ring scales with wind and follows direction on the map.
- [ ] The spray preview splits target and off-target deposition and labels it as an estimate.
- [ ] Neighbour exposure and complaint risk are shown before spraying, and a complaint's standing delta after.
- [ ] Holding a spray is presented as a legitimate choice with its own cost.

## Core dependencies (out of scope)

- Continuous drift setback, deposition and complaint risk are engine models; the UI displays their values and never recomputes them.
- Community standing settlement after a complaint is engine-owned; the UI attributes and explains it.
- Where label and settlement authorities disagree, the receipt shows the settled value; the UI never invents a number.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No spray desk or drift surface.** Spray is a chore button (`src/_astro/src/game/action-catalog.ts:106-114`) that opens the generic action dialog; there is no wind block, plume, setback or deposition bar anywhere in Guided Farm.
  - **The wind is one number.** `WeatherCard` prints `wind N m/s` (`src/_astro/src/components/play/weather-card.tsx:101-103`) with no direction, gust band or trend, and `Hud` shows no wind at all (`src/_astro/src/components/game/farm-summary.tsx:83-89`).
  - **The computed drift read is dead data.** `sprayStop` (work-window verdict, code, next-day band, drift decision) and `driftGeometry` (setback metres and deposition factor) are projected per field (`src/farmbench/engine/observe-views.ts:3122-3166,671-720`) but no `src/_astro` file reads either key.
  - **The only exposure tool is uncurated.** `get_drift_risk` has exactly the numbers the prompt wants (`src/farmbench/tools/registry/community.ts:1888-1920`), but it exists only in the Manual tool browser.
  - **The refusal is the first warning.** The player learns about drift when `spray_field` rejects the booking (`src/farmbench/tools/registry/field-work.ts:402-415`), not before.
  - **The complaint is anonymous.** The journal shows a summary sentence; the field, the wind at the time, the off-target estimate and the standing delta are spread across engine state with no card.
  - **No automation visibility.** A rule that holds sprays above tolerance has no surface naming its tolerance or next window.
  - **No recap lesson.** Wind-smart versus drifting passes are never tallied.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
