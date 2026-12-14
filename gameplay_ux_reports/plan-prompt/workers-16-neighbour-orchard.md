# Neighbour orchard (Orchard Ridge) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-16-neighbour-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Orchard Ridge already exists as a neighbour record with standing, distance, bearing and a sensitive-crop flag, and the engine computes directional drift risk and files drift complaints, but the dashboard has no orchard card, no buffer ring or wind arrow on the map, no neighbour check inside the spray flow, no notification record and no complaint-repair path tied to the orchard.

## What the prompt asks for

- Make a sensitive-crop neighbour a real factor in spray decisions rather than scenery.
- Teach buffers and notification by showing distance, bearing and wind direction together.
- Make standing something the player can see, earn and lose.
- Keep it a working relationship: a counterparty, not a character with a home life.
- Provide an Orchard Ridge card: "Orchard Ridge, farm", 45 acres of pumpkin, 1.2 km east, a "Sensitive crop" badge, standing band and last interaction.
- Show the orchard plot, a buffer ring and a wind arrow on the map while a spray is planned.
- Provide a standing history timeline of notifications, trades, donations and complaints.
- Put a "neighbour check" strip inside the spray planner that turns green, amber and red.
- Provide the empty state "No interactions yet. Notify them before your first spray nearby."
- Before commitment: "Orchard Ridge is 1.2 km east, downwind. Buffer respected: 30 m of 30 m required" or "Buffer short by 12 m".
- Warn "This spray could drift toward a sensitive crop" and "No notification sent yet".
- After commitment: a signed standing delta with a reason, a history entry and any complaint with its cause.
- Surface the whole drift chain in the UI; nothing about it may be log-only.
- Stage the teaching: the orchard first, then the spray warning, buffer check, notification and complaint repair.
- Recover from a drift complaint (Respond, Donate, Adjust next spray), a short buffer (Adjust, Wait), a sensitive-crop warning and an unreachable neighbour (card stays with retry).
- Let the spray hand read the sensitivity and show the check before confirming; no automatic notification unless enabled, and then the history shows exactly what was sent.
- Use one standing-band vocabulary across crew and neighbours.
- Accessibility: wind as words plus arrow, distance in player units, sensitivity as text not only an orange icon, buffers as number plus map ring, a keyboard-scrollable timeline, no pulsing under reduced motion, and plain-language complaint dialogs.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard card with crop, acres, distance, bearing, sensitivity, standing | partial | partial | no | The neighbour record renders as a generic field list (`neighbours-desk.tsx:199-230`); the catalog facts are in `neighbours.json:17-27` but there is no typed card or crop name |
| Standing band with effect sentence and last interaction | partial | partial | no | `neighbours-desk.tsx:79-93` derives a band and outlook; `lastInteractionDay` is a raw field; the counterparty panel uses another band vocabulary (`counterparty-plan.ts:337-343`) |
| Orchard on the map with a buffer ring and wind arrow | no | no | no | `farm-board.tsx:118-157` draws fields, herds and buildings only; the weather projection carries wind speed but no direction (`protocol.ts:1152-1164`) |
| Neighbour check in the spray planner | no | no | no | Spray is a generic action (`action-catalog.ts:106-112`); the only wind text is in pest triage (`pest-triage-wizard.tsx:126-136`) |
| Drift-risk preview before commitment | partial | partial | partial | `get_drift_risk` returns risk, a decision and the water gate (`tools/registry/community.ts:1864-1917`), but it is a separate read-only specialist tool with no UI of its own |
| Notify the orchard before spraying | no | no | no | No neighbour-notification tool exists; only beekeeper bloom notification (`tools/registry/sprayer-hygiene.ts:142-170`, `engine/sprayer-hygiene.ts:774`) |
| Complaint surfacing with a repair path | partial | partial | no | `respond_to_complaint` exists (`tools/registry/community.ts:1748-1830`); only a complaint count appears (`neighbours-desk.tsx:128-133`), with no complaint id, kind or delta |
| Standing history timeline | partial | no | no | `counterparty-plan.ts:287-305` lists records that link or mention the id; there are no signed deltas or reasons |
| Trade or donate with the orchard | partial | partial | no | `trade_with_neighbour` (`tools/registry/community.ts:875-930`) and `donate` (`tools/registry/community.ts:1380-1600`) are specialist forms with no orchard prefill |
| Empty state | no | no | no | The board says "No neighbour or community records match" (`neighbours-desk.tsx:319-322`), not the orchard's next step |
| AI cockpit neighbour view | no | no | partial | `decision-trace.ts:3-83` has no community domain, so calls group as Other; `AIScreen.tsx` streams raw logs |

## Gaps

- `src/_astro/src/game/action-catalog.ts:1188-1264` covers no community tool, so `get_drift_risk`, `respond_to_complaint` and `trade_with_neighbour` arrive through the specialist branch (`:1233-1252`) as `humanize(tool.name)` buttons in the tool index, not as orchard verbs.
- `src/_astro/src/components/game/neighbours-desk.tsx:26-44` tests `record.kind` for "neighbour", but `records.ts:78-90` has already reduced every entry in `state.neighbours` to kind `neighbour`, so Orchard Ridge, Cedar Creek and Milltown share one "Neighbour" group and `RELATION_TEXT` never reaches its farm/town/water lines.
- `src/_elysia/app/src/sessions/observation.ts` never projects `externalities.neighbours` (`observe.ts:2716-2727`), which already carries name, distance, bearing, sensitiveCrop, standing, lastInteractionDay and donations; the client only sees the capped generic records (`records.ts:125-165`).
- `src/_astro/src/game/counterparty-plan.ts:337-343` invents a trusted/good/neutral/watch/blacklisted band while `neighbours-desk.tsx:31` uses Hostile/Strained/Neutral/Friendly/Ally and `engine/community.ts:132-139` publishes ally/friendly/neutral/strained/hostile - three vocabularies for one score.
- `src/_astro/src/components/game/counterparty-panel.tsx:178-188` renders standing through `MetricGauge` with its default `%` unit (`game-ui.tsx:45-49`), so a 0-100 score reads "50%", while `counterparty-plan.ts:400` writes "50/100".
- The spray dialog is the shared `action-dialog.tsx`; nothing there reads the orchard, wind direction or drift risk, and `PreviewResult.details` (`protocol.ts:1240-1248`) has no buffer fields to show even if the engine returned them.
- `src/_astro/src/game/language.ts:3-30` has no entry for `LABEL_VIOLATION`, `DRIFT_RISK_EXCEEDED` or `UNKNOWN_NEIGHBOUR`, so the outcome banner falls back to "Label violation." with no orchard, wind or next step (`outcome-banner.tsx:179-191`).
- No record type carries a standing change: `counterparty-plan.ts:287-305` can only show a complaint's text, never "+4 because you notified before spraying".

## Proposed UX

- **Orchard Ridge card (Neighbours desk, first row for sensitive farms):** "Orchard Ridge · farm" with a pumpkin glyph, "45 ac · pumpkin", "1.2 km east", a text badge "Sensitive crop", "Standing 62 · Friendly" and "Last interaction: day 84 - notified before spray". Provenance sits on one muted line.
- **Neighbour check strip (spray dialog, above the product picker):** three rows that never rely on colour - "Wind: 4.2 m/s from the west, 38° off Orchard Ridge" with an arrow, "Buffer: 30 m required, 42 m available" and "Notice: not sent". A green/amber/red dot sits beside each word.
- **Buffer ring on the map:** when a spray is staged, the orchard appears at its bearing with a 30 m ring drawn to the same acre-weighted scale as the fields, plus a wind arrow; the ring is labelled in metres and a list row beneath the map repeats the same numbers for non-visual players.
- **Notification dialog:** date, spray window and a preview of the history line ("Notified Orchard Ridge for the day-92 spray"); a sent notice becomes a timeline entry and clears the strip's notice row.
- **Standing history timeline:** reverse-chronological rows with day, event, signed delta and reason - notification, trade, donation, drift complaint, response - as a keyboard-scrollable table with a caption.
- **Drift complaint card:** "Orchard Ridge filed a drift complaint on day 95. Standing -8." with the complaint kind in plain words, the mitigation cost, and Respond / Donate / Adjust next spray.
- **Short-buffer recovery:** "Buffer short by 12 m. Increase it or wait for the wind to shift." with Adjust (returns to the buffer field) and Wait (shows the next forecast day whose wind moves away from the orchard).
- **Unreachable neighbour:** keep the card and its last known standing with "This neighbour isn't available right now" and Retry; never blank the panel.
- **Primary flow:** the strip shows "Wind toward Orchard Ridge" -> open the orchard card -> Notify -> the buffer row turns green with the distance -> preview -> confirm -> the signed delta and history entry appear.

## Data and server needs

- Add a typed `neighbours` projection to `TurnContext`: id, name, kind, acres, cropId, distanceKm, bearing, sensitiveCrop, waterBody, standing, band, complaints, lastInteractionDay, donations and open obligations, sourced from `communityReport` (`engine/community.ts:476-528`).
- Add `windDirectionDeg` to `WeatherDayView`/`WeatherView` (`protocol.ts:1152-1165`); the engine already computes it (`weather.ts:67-69`, `:429-447`).
- Project the complaint chain (`observe.ts:2701-2713`) into the community desk slice with id, kind, day, neighbourId and standingDelta so a complaint can be listed and answered.
- Expose a drift preview on the spray action's `PreviewResult.details`: risk, tolerance, downwind neighbour, distance and buffer required/available, from `driftComplaintRisk` (`engine/community.ts:789-820`) and `sprayDriftDecision` (`application-constraints.ts:28-42`).
- Add a notification record (neighbour, day, window, sentBy), or keep the strip's notice row honest as "not modelled yet"; this is engine work.
- Extend `action-catalog.ts` with orchard verbs (Notify, Respond to complaint, Trade, Donate) so they are not tool-index entries, and prefill `neighbour_id` plus `complaint_id`.
- Replace the three band vocabularies with the engine's published band (`engine/community.ts:132-139`) carried on the row.

## Accessibility

- Wind direction is always words plus an arrow plus degrees; with reduced motion the arrow is static and the words carry the meaning.
- Sensitive-crop status is a text badge beside the crop name, never an orange icon alone.
- The buffer is a number with a unit and a ring; the list under the map repeats the same row for screen-reader and keyboard users.
- The history timeline is a table with a caption, reverse-chronological order and no hover-only details.
- Complaint dialogs name the complaint kind in plain language before the response buttons, and focus moves to the dialog heading.

## Player mental model and learnability

- **Prerequisites:** the student knows wind carries spray and that a neighbour can be affected; they have seen one Neighbours record and one field map.
- **Likely misconception:** sending a notification makes the spray safe. The strip must keep the buffer row red even after Notify and say "Notice is courtesy; the buffer and wind decide."
- **First success:** plan a spray with the orchard downwind, notify, satisfy the buffer and spray without a complaint.
- **Teaching order:** orchard card and map ring -> neighbour check strip -> buffer check -> notification -> complaint repair. Trades and donations appear after a clean season.
- **Safe practice:** the first nearby spray is staged in light wind away from the orchard; the preview consumes no input, so a blocked or abandoned spray costs nothing.

## Usability risks

- **Spraying with a short buffer** - prevention: the buffer row is red with "short by 12 m" before confirm; recovery: Adjust the buffer or Wait for the wind.
- **Forgetting to notify** - prevention: "No notification sent yet" stays in the preview until a notice is recorded; recovery: Notify from the strip.
- **Treating a complaint as log-only** - prevention: the orchard card carries the complaint kind and standing delta; recovery: Respond, Donate or Adjust next spray.
- **Confusing the orchard with the generic neighbour** - prevention: the card names Orchard Ridge, its crop and its sensitivity badge; recovery: the detail repeats distance and bearing.
- **Trust risk: three band words for one score** - prevention: one published band from `engine/community.ts:132-139` everywhere, with "62/100" beside it.

## Emotional experience and pacing

- **Before:** awareness of the neighbour over the fence, and a look at the wind.
- **During:** the tension of a wind direction you cannot control, eased by numbers you can act on.
- **After:** relief after a clean spray; regret after a complaint, with a repair path in reach.
- **Peak and ending:** the wind shifting away before confirm is the peak; the standing history is the ending. Remove the feeling that the orchard is an obstacle rather than a neighbour.

## Juice and feedback moments

- **Buffer satisfied** (level 1): the strip row turns green with "30 m of 30 m"; reduced motion: same text and icon; sound: none.
- **Notification sent** (level 1): the history entry posts and the notice row clears; reduced motion: same; sound: none.
- **Drift complaint** (level 2): the orchard card shows the standing drop with its reason and repair buttons; reduced motion: static card; sound: none.
- **Wind arrow turns** (level 1): the arrow and the words update together as the day advances; reduced motion: words update only; sound: none.

## Open questions

- Is a 30 m buffer legible on an acre-weighted treemap without a scale bar?
- Does notification feel meaningful when the buffer is already met, or is it pure ceremony?
- Should the orchard's standing affect trade prices as much as the family farm's?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see that Orchard Ridge is a sensitive crop and where it is.
- [ ] A spray near the orchard shows the buffer and wind check before commitment.
- [ ] Notification and complaint actions update standing visibly with a reason.
- [ ] A drift complaint offers a repair path.
- [ ] The neighbour is a working relationship with no home-life content.

## Core dependencies (out of scope)

- Drift risk, buffer enforcement, standing deltas and pollinator interactions are engine rules; the UX shows them.
- The orchard catalog entry (45 acres, pumpkin, 1.2 km east, sensitive flag) is catalog data; the UX reads it.
- A neighbour-notification record and its standing courtesy effect are not modelled today; adding them is engine work.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_astro/src/game/action-catalog.ts:1188-1264` covers no community tool, so `get_drift_risk`, `respond_to_complaint` and `trade_with_neighbour` arrive through the specialist branch (`:1233-1252`) as `humanize(tool.name)` buttons in the tool index, not as orchard verbs. - still open
  - `src/_astro/src/components/game/neighbours-desk.tsx:26-44` tests `record.kind` for "neighbour", but `records.ts:78-90` has already reduced every entry in `state.neighbours` to kind `neighbour`, so Orchard Ridge, Cedar Creek and Milltown share one "Neighbour" group and `RELATION_TEXT` never reaches its farm/town/water lines. - still open
  - `src/_elysia/app/src/sessions/observation.ts` never projects `externalities.neighbours` (`observe.ts:2716-2727`), which already carries name, distance, bearing, sensitiveCrop, standing, lastInteractionDay and donations; the client only sees the capped generic records (`records.ts:125-165`). - still open
  - `src/_astro/src/game/counterparty-plan.ts:337-343` invents a trusted/good/neutral/watch/blacklisted band while `neighbours-desk.tsx:31` uses Hostile/Strained/Neutral/Friendly/Ally and `engine/community.ts:132-139` publishes ally/friendly/neutral/strained/hostile - three vocabularies for one score. - still open
  - `src/_astro/src/components/game/counterparty-panel.tsx:178-188` renders standing through `MetricGauge` with its default `%` unit (`game-ui.tsx:45-49`), so a 0-100 score reads "50%", while `counterparty-plan.ts:400` writes "50/100". - still open
  - The spray dialog is the shared `action-dialog.tsx`; nothing there reads the orchard, wind direction or drift risk, and `PreviewResult.details` (`protocol.ts:1240-1248`) has no buffer fields to show even if the engine returned them. - still open
  - `src/_astro/src/game/language.ts:3-30` has no entry for `LABEL_VIOLATION`, `DRIFT_RISK_EXCEEDED` or `UNKNOWN_NEIGHBOUR`, so the outcome banner falls back to "Label violation." with no orchard, wind or next step (`outcome-banner.tsx:179-191`). - still open
  - No record type carries a standing change: `counterparty-plan.ts:287-305` can only show a complaint's text, never "+4 because you notified before spraying". - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
