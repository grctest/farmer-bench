# Wind drift and downwind exposure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, but the pieces are scattered and the decisive numbers are not projected. The Label pre-flight card already shows a required buffer in metres and the distance to a sensitive site (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:184-191`), and the product descriptor shows a wind cap in `mph (m/s)` plus buffer, PHI, REI and rainfast (`src/_astro/src/components/game/pest-desk.tsx:1992-1999`) — so the *ingredients* of a setback decision exist. The Field desk then flattens the live result into raw codes, `Spray: {status} ({code}) · drift {code} risk {risk} / tolerance {tolerance}` (`src/_astro/src/components/game/field-desk.tsx:1301-1317`), and neighbour standing/complaints are visible only as record counters (`src/_astro/src/components/game/neighbours-desk.tsx:130-139,407-460`). There is no wind compass, setback ring, deposition split, complaint inbox that replays the wind, or spray receipt carrying the settled split and standing delta. The Elysia layer publishes no drift, deposition or complaint view at all, and `weather.today` is an opaque pass-through (`src/_elysia/app/src/sessions/observation.ts:5814-5817`; `protocol.ts:3709-3712`), so the engine is the only authority for those numbers.

## What the prompt asks for

- Continuous wind read as speed in mph, direction and trend, not a single "windy" badge.
- A setback ring on the field map that grows with wind speed and swings with direction, drawn around a named neighbour.
- Deposition split into on-target and off-target amounts, labelled as an estimate with its wind snapshot.
- A spray decision that holds or proceeds on a computed drift risk, with holding shown as a legitimate choice and its cost.
- Downwind distance and direction driving exposure and complaint risk, with a complaint changing community standing.
- The settled standing change shown after a complaint, with a path back to its cause.
- A season recap comparing spraying into rising wind with waiting an hour.
- A spray preview dialog with field/product pickers, a bounded tank stepper and a neighbour named by bearing, never an id.
- In-dialog spray receipt: settled target/off-target split, any complaint and the standing delta, with "Spray another field".
- Warnings for wind rising through tolerance, direction swinging toward a neighbour and a stale wind reading; an unavailable deposition figure never shown as 0 % off-target.
- Keyboard path into the preview, focus trap and restore, text plus arrow for direction, pattern plus colour for the split, 360 px no overflow and 44 px targets.
- Brief Manual forms and AI-cockpit views exposing the drift decision, its inputs and its deposition/complaint delta.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable only through a generic chip, record row or log; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wind speed, direction, trend | no | partial | partial | Guided `weather-strip.tsx:43-67` shows temp/precip/band only; Manual `src/_astro/src/components/play/weather-card.tsx:80,102-104` shows `wind {n} m/s` with no direction/trend/age; no mph surface. |
| Setback distance around a neighbour | partial | no | no | `sprayer-hygiene-card.tsx:184-191` `Buffer {n} m required · {n} m to sensitive site` is static label data; `pest-desk.tsx:1992-1999` wind cap + buffer; no ring/scaling. |
| Deposition on/off-target split | no | no | no | `src/_astro/src/components/game/grid-telemetry.tsx:230,989-1003` `sprayDeposit × label` is a cell layer, not a split; no deposition view or projection. |
| Drift risk and tolerance | partial | partial | partial | `field-desk.tsx:1116-1124,1305-1315` prints `drift {code} risk {risk} / tolerance {tolerance}` as bare numbers, no unit or estimate tag. |
| Neighbour exposure by bearing/distance | partial | no | no | `apiary-desk.tsx:777-806` has drift exposure ×N and nearest target km for hives, not for spray; `neighbours-desk.tsx:407-460` lists neighbours and standing only. |
| Complaint with wind replay | partial | partial | partial | `neighbours-desk.tsx:130-139` "Complaints: N on file"; `src/_astro/src/game/counterparty-plan.ts:361-385` has `complaintChain` with `source: 'complaint'` and a signed delta, but no wind/direction/off-target replay. |
| Standing change shown and attributed | yes | partial | partial | `neighbours-desk.tsx:407-460` standing table; `src/_astro/src/components/game/counterparty-panel.tsx:195-206,245-257` `MetricGauge` /100 and signed delta. |
| Spray decision with hold | partial | partial | partial | `src/_astro/src/game/action-catalog.ts:235-243` `spray_field` with field/machine/operator/product/rate; no hold option in the action surface. |
| Preview with pickers and units | partial | partial | partial | `action-dialog.tsx:115,1043-1108` generic step/preview/receipt; `src/_astro/src/game/action-fields.ts:566` `rate_l_ac` has `L/ac`; neighbour/product are not dedicated pickers. |
| In-dialog receipt with split + standing | no | no | no | Generic `Tool receipt` (`src/_astro/src/components/common/game-ui.tsx:489-490`) prints raw `call.name`/`call.code` (`:543-568`), not target/off-target/standing. |
| Empty / unavailable states | partial | n/a | n/a | `neighbours-desk.tsx:328-331,355-359,411-412`; `counterparty-panel.tsx:225-229,450-453`; `field-desk.tsx:1302-1303` "Spray stop not reported."; no "Deposition unavailable" state. |
| Disabled option with a visible reason | partial | n/a | n/a | `counterparty-panel.tsx:343-352` `title={action.reason}`; `neighbours-desk.tsx:387-404` disables without a reason. |
| Glossary / first-use copy | partial | n/a | n/a | `src/_astro/src/game/glossary.ts:588-593` Setback, `:660-665` Buffer (spray), `:645-650` REI; no deposition, drift, downwind or complaint term. |
| Accessibility of compass/split | no | n/a | n/a | `weather-strip.tsx:104` only `aria-label="Weather strip"`; chips are plain spans (`:158-160`); tabular figures at `counterparty-panel.tsx:119,212`; no 44 px targets on neighbour chips. |
| Season recap wind-smart vs drifting passes | no | no | no | Recap weather is rain, gap, regime, heat dome (`src/_astro/src/game/season-recap.ts:393-452`); no spray-decision comparison. |
| Raw codes / ids on player copy | partial | partial | partial | `field-desk.tsx:1305-1315` raw drift codes; `neighbours-desk.tsx:187,214-224` "Copy id"; Play inbox raw `entry.code` and "Raw data" `pre` (`src/_astro/src/components/play/inbox-card.tsx:126,142-150`). |

## Gaps

- **Wind is a single unitless-to-the-player reading.** Guided `WeatherStrip` has no wind at all (`weather-strip.tsx:43-67`); Manual shows `m/s` only (`play/weather-card.tsx:102-104`). No direction, trend, mph, gust band or reading age exists anywhere in the client, so "low wind means no drift" cannot be corrected with a number.
- **Setback is static label data.** `sprayer-hygiene-card.tsx:184-191` shows a required buffer and a distance to a sensitive site, and `pest-desk.tsx:1992-1999` shows a wind cap and buffer; neither scales with live wind or swings with direction, and neither is drawn on the farm map (`farm-board.tsx`).
- **Deposition is not a concept in the client or server.** `grid-telemetry.tsx:989-1003` is a cell layer with `sprayDeposit × label`; there is no `deposition`, `drift` or `complaint` projection in `src/_elysia/app/src` (grep), and `WeatherView.today` is `unknown` (`protocol.ts:3709-3712`; `observation.ts:5814-5817`). The UI cannot show an on/off-target split without new engine data.
- **Live drift is raw codes.** `field-desk.tsx:1301-1317` prints `workWindowStatus`, `workWindowCode`, `driftCode`, `driftRisk` and `driftTolerance` verbatim, with no units and no estimate/settled tag, while the rest of the board uses honest "not published" and "(estimate ... not a forecast)" copy (`:1270-1284`).
- **Complaint has no replay or receipt.** Standing and complaint counts exist (`neighbours-desk.tsx:130-139,407-460`; `counterparty-plan.ts:361-385`), but no card names the field, wind at the time, off-target estimate and standing delta together. The generic receipt says "Tool receipt" and prints raw call name/code (`game-ui.tsx:489-490,543-568`).
- **No holding choice.** `action-catalog.ts:235-243` offers only `spray_field`; there is no hold action, no queued next acceptable window and no cost of delay.
- **No season lesson.** The recap has category counts and failure codes (`season-recap.tsx:241-250`; `season-recap.ts:379-385`), not a wind-smart-versus-drifting comparison.
- **Disabled reason and 44 px gaps.** `neighbours-desk.tsx:387-404` disables actions with no visible reason; neighbour/standing chips use 10 px text and small buttons, and the only 44 px rule in the repo is a PlayScreen constant (`src/_astro/src/islands/PlayScreen.tsx:59`).
- **Escape is not a plain close.** `action-dialog.tsx:262-271` only opens a discard prompt when the form is dirty and never closes from the receipt; a pristine preview has no Escape path back to the field card.

## Proposed UX

- **Extend the Spray desk inside the Crop desk, not a new desk.** Add a wind block that reuses the existing `MetricGauge`/`NotPublished` building blocks (`game-ui.tsx:138-226`): an arrow icon plus `from SW, 12 mph (5.4 m/s), veering west`, a gust band and a trend sparkline. The arrow is never the only channel; the accessible name is the text reading.
- **Setback ring on the existing farm map** (`farm-board.tsx`): draw a distance ring around each named downwind neighbour, scaled by the engine's setback and rotated by direction, with a caption `Grows with wind speed, swings with direction — 34 m required, neighbour at 28 m`. Reuse the buffer and distance values already shown statically at `sprayer-hygiene-card.tsx:184-191`.
- **Deposition bar in the preview dialog.** Split one bar into `on target` and `off target` with both numbers, a `estimate` tag and the wind snapshot that produced them: `Wind from SW 12 mph, reading 12 min old`. Pattern plus colour plus text; never a single percentage.
- **Neighbour exposure card and complaint inbox.** One card per neighbour with bearing, distance, exposure band and complaint risk in words; a complaint card that replays field, wind, direction, distance and off-target estimate, then shows the signed standing delta. Feed from `complaintChain` (`counterparty-plan.ts:361-385`) rather than a bare count.
- **Hold as an equal choice.** Offer `Hold — next calmer window day 118` beside `Spray at this risk`, with the cost of a missed window named. Queue the hold as a work order chip (`plan-tray.tsx:15-129`) showing what it waits on.
- **In-dialog receipt.** Reuse `ActionDialog`'s receipt stage (`action-dialog.tsx:1043-1108`), but replace the generic `Tool receipt` with `Spray receipt`: settled target/off-target split, any complaint, standing before → after, wind actually used, and "Spray another field" / "Done".
- **Honest unavailable states.** `Deposition unavailable — the engine has not published a split for this pass` and `Wind reading 40 min old — Confirm will use this reading` (never 0 % off-target); hold without penalty until a figure publishes.
- **Warnings.** Rising through tolerance, direction swinging toward a neighbour, setback overlapping a neighbour, complaint risk near tolerance — each with the field, number and next action.
- **Recap `Spray decisions`.** Compare wind-smart passes with drifting ones: wind at confirm, target/off-target estimate versus settled, complaint and standing cost.
- **Primary flow:** Crop desk → wind block → open preview → read ring and split → choose Spray or Hold → confirm → read receipt → inspect complaint card → find the row in the recap.

## Data and server needs

- Publish a typed `wind` block for the field: `speedMph`, `speedMs`, `directionFrom`, `trend`, `gustBand`, `readingAgeMinutes`, `basis` settled/estimate. `WeatherDayView` has `windMs` but not direction/trend (`protocol.ts:3691,3685-3707`), and today's object is opaque (`observation.ts:5814-5817`).
- Project `setbackM`, `neighbourBearing`, `neighbourDistanceM` and `driftRisk` with units and a tolerance band; keep the raw `driftCode` in technical detail only. The engine owns drift/complaint (`src/farmbench/engine/application-constraints.ts:461-477,976-1032`).
- Project a `depositionQuote` with `onTargetPct`, `offTargetPct` (or litres), `windSnapshot` and `basis: 'estimate'|'settled'`; expose an explicit unavailable reason when the engine has no figure. Keep it under `previewDetails` caps (`src/_elysia/app/src/sessions/preview-details.ts:4-8,20-64`).
- Project a complaint event with `fieldId`, `windAtTime`, `offTargetEstimate`, `standingDelta` and `source: 'complaint'`, reusing the existing chain shape (`counterparty-plan.ts:361-385`); keep whole-field records inside the 14-field cap (`records.ts:167,216-232`).
- Add a `holdSpray` decision record so the recap can compare hold versus spray without altering score.
- Translate `workWindowCode`/`driftCode` to cause words at the projection boundary, reusing the cause map in `weather-strip.tsx:25-41` and `language.ts` codes.
- Redaction: neighbour names and standing are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45` and never expose operator identity in a student-facing complaint receipt.

## Accessibility

- Keyboard path: field → wind block → preview → confirm, using `useFocusTrap` (`src/_astro/src/hooks/use-focus-trap.ts:7-59`) with focus restored to the field card on close. Add an unconditional Escape close with a discard guard when dirty (`action-dialog.tsx:262-271` currently has neither for a pristine form).
- Direction is text plus arrow; target/off-target use pattern plus colour plus numbers. The compass's accessible name is `from SW, 12 mph`, never the arrow alone.
- Tabular figures with units for mph, m, %, minutes and standing `/100` (`counterparty-panel.tsx:119,212`; `game-ui.tsx:177`); estimates carry a visible `estimate` tag and a different weight.
- Reduced motion: the plume and compass snap to the current reading with a short highlight; `global.css:216-236` already disables keyframe classes.
- Plain copy: define setback (`glossary.ts:588-593`), buffer (`:660-665`) and deposition/rainfast on first use; `pest-desk.tsx:1992-1999` already carries label vocabulary to reuse.
- 360 px: the preview stacks deposition bar, setback caption and deal block above a sticky footer with no horizontal overflow; every picker row ≥44 px (current chips are 10 px and buttons 24–36 px, `button.tsx:21-31`; only `PlayScreen.tsx:59` has a 44 px constant).
- Axe: not run in this static pass. Scan the dialog for labelled pickers, the bar's text equivalent, the complaint card's name matching its visible text, and focus return.

## Player mental model and learnability

- **Prerequisites:** spray droplets travel with the wind, and the neighbour downwind is the one at risk; a label buffer is a distance, not a speed.
- **Likely misconception:** low wind means no drift. The ring and split break it with a number: a light wind aimed at a neighbour 28 m away still puts product off target.
- **First success:** choosing a window where the plume stays on the field and the neighbour card drops to low risk.
- **Teaching order:** wind compass → setback ring → deposition split → neighbour exposure → complaint → standing.
- **Safe practice:** Practice mode with a far neighbour and steady wind; the first complaint is previewed as a "what if" and holding is free.

## Usability risks

- **The arrow is read as "wind goes this way"** - prevention: caption says `from SW` and the plume is drawn from the field toward the neighbour; recovery: the neighbour card repeats the bearing in words.
- **One wind reading trusted for the whole pass** - prevention: show the reading's age and trend and have Confirm name the reading it uses; recovery: the receipt reports the wind actually used.
- **A stale reading treated as current** - prevention: grey the reading past a threshold and name its age in Confirm; recovery: the receipt reports the settled wind.
- **Missing deposition read as 0 % off-target** - prevention: render `Deposition unavailable` with the reason, never a 0 % slice (`field-desk.tsx:1302-1303` is the honest pattern to reuse); recovery: hold without penalty until a figure publishes.
- **Trust risk — raw codes and unlabelled risk numbers** - prevention: translate `driftCode`/`workWindowCode` to words and tag estimates (`field-desk.tsx:1305-1315` currently leaks them); recovery: the receipt reconciles estimate with settled deposition.
- **A complaint looks arbitrary** - prevention: replay wind, direction, distance and off-target amount; recovery: standing history names the cause and the path back.
- **A neighbour action disabled with no reason** - prevention: keep it in the list with `title={action.reason}` (`counterparty-panel.tsx:343-352`), not like `neighbours-desk.tsx:387-404`; recovery: offer the next acceptable window.

## Emotional experience and pacing

- **Before:** focused optimism — the tank is full and the forecast has a gap.
- **During:** a held breath as the wind veers; the deposition numbers are the tension, not an animation.
- **After:** the clean satisfaction of a plume that stayed home, or the sting of a complaint with a clear cause and a settled standing delta.
- **Peak and ending:** the deposition bar settling with the neighbour still green is the peak; the standing ledger at season close is the ending. Remove guilt without explanation — every consequence names its cause.

## Juice and feedback moments

- **Wind compass settles** (level 1): the needle eases to the value and mph counts to the final number; reduced motion: final needle/number; sound: none.
- **Deposition plume preview** (level 2): the plume bends toward the neighbour and the off-target slice grows with a soft colour shift; decision surface stays calm; reduced motion: static split bar; sound: faint wind bed, opt-in.
- **A complaint is filed** (level 2): the complaint card lands with the standing delta counting down; reduced motion: final delta; sound: one low note, opt-in.
- **Hold confirmed** (level 1): a quiet queue chip and journal line; reduced motion: unchanged; sound: none.

## Open questions

- Is continuous wind wobble teachable, or does it make the spray decision feel random?
- Should complaint risk read as a band or a single labelled number, given standing is already a `/100` gauge?
- How much standing detail stays legible before the community system becomes a second spreadsheet?
- Can a setback ring be drawn honestly when the server publishes no neighbour geometry?

## Acceptance criteria

- [ ] A student can complete spray or hold without reading JSON, a tool name, a raw drift code or a neighbour id.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable, with the complaint replaying its wind.
- [ ] Wind speed in mph and direction are visible before a spray is confirmed, with reading age and trend.
- [ ] The setback ring scales with wind and follows direction on the farm map, around a named neighbour.
- [ ] The preview splits target and off-target deposition and labels it an estimate.
- [ ] Neighbour exposure and complaint risk are shown before spraying; the standing delta is shown after.
- [ ] Holding is a legitimate choice with its own cost and a next acceptable window.
- [ ] The receipt carries the settled split, wind used, complaint and standing delta, with "Spray another field".
- [ ] A stale reading is visibly aged and Confirm names it; a missing figure reads `unavailable`, never 0 %.
- [ ] At 360 px the preview has no horizontal overflow, picker rows are 44 px, axe is serious/critical clean, and Escape closes with focus restored.
- [ ] A test names the behaviour: the receipt reconciles the preview estimate with the settled deposition and standing delta.

## Core dependencies (out of scope)

- Continuous drift setback, deposition and complaint risk are engine models (`src/farmbench/engine/application-constraints.ts:461-477,976-1032`); the UI displays their values and never recomputes them.
- Community standing settlement after a complaint is engine-owned (`src/farmbench/engine/community.ts:191`); the UI attributes and explains it.
- Where label and settlement authorities disagree, the receipt shows the settled value; the UI never invents a number.
- Wind direction, gust band and any value the engine does not publish keep an honest unavailable state rather than a UI estimate.
