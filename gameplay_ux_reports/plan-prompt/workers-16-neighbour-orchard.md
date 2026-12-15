# Neighbour orchard (Orchard Ridge) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-16-neighbour-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - Orchard Ridge exists as a neighbour record with 45 acres of pumpkin, 1.2 km east and a sensitive-crop flag, and the engine computes and prices spray-drift risk and standing; but there is no orchard card with a text sensitivity badge, no map or buffer ring, no wind-toward-orchard warning in the spray planner, no notification verb and no complaint repair card.

## What the prompt asks for

- A sensitive-crop neighbour that is a real factor in spray decisions, not scenery.
- Buffers and notification taught by showing distance, bearing and wind direction together.
- Standing the player can see, earn and lose, with a band shared across neighbours and crew.
- A working relationship only: no home life, no persona.
- Guided Farm: the Neighbours card, the map with the orchard and buffer ring, spray-planner warnings and standing history. Manual: community, reputation and spray work-order tools. AI cockpit: a neighbour view with standing, interactions and drift decisions.
- The loop: notice -> choose (notify, adjust window/product/buffer, or skip) -> confirm the distance, buffer and expected standing -> see the pass and its history entry -> repair a complaint or plan the next spray.
- A buffer control that is bounded, defaults to the required buffer and updates the drift check live.
- Before commitment: distance, bearing, buffer met or short, notification state and expected standing effect in one strip.
- After commitment: a signed standing delta with a reason, a history entry and any complaint with its cause - never log-only.
- An in-dialog record of the notification or pass, so a complaint is never the first sign of what happened.
- Unlocks: orchard on the map and directory, then notification and buffer guidance, then complaint repair, then trades and donations.
- Recovery: drift complaint (Respond, Donate, Adjust next spray), short buffer (Adjust, Wait), sensitive-crop warning, missing counterparty.
- Accessibility: wind as words plus arrow, sensitivity as text, buffer as number plus ring, keyboard-scrollable history, reduced motion, 360 px, 44 px targets, axe-clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard card with acres, crop, distance, bearing, sensitivity badge, standing, last interaction | partial | partial | no | Record exists (`catalog/data/community/neighbours.json:16-27`); row shows id, label, score and a risk badge only (`neighbours-desk.tsx:176-197`); fields print generically when selected (`neighbours-desk.tsx:204-235`); counterparty row drops name, distance, bearing and sensitivity (`counterparty-plan.ts:102-129`) |
| Map with orchard plot, buffer ring and wind arrow | no | no | no | The Farmstead board draws fields, herds, buildings and the apiary only (`farm-board.tsx:477-573`); no neighbour, water or buffer layer |
| Spray-planner neighbour warning strip (green/amber/red) | partial | partial | no | Field environment prints an anonymous spray-stop line with drift code, risk and tolerance (`field-desk.tsx:1056-1062`, `:1300-1316`); the label pre-flight shows required buffer and distance to a sensitive site (`sprayer-hygiene-card.tsx:161-226`); neither names Orchard Ridge |
| Notify before spraying | no | no | no | No neighbour-notification tool exists in `src/farmbench/tools/registry/`; the only notice verb is the apiary notice on `manage_sprayer` (`sprayer-hygiene-card.tsx:309-318`) |
| Adjust buffer and watch the drift check update | no | partial | no | The spray form exposes rate, water volume and nozzle only (`action-fields.ts:553-565`); the manure wizard's typed water/house setbacks are a different flow (`manure-spread-wizard.tsx:285-355`) |
| Trade or donate with the orchard | partial | partial | no | `trade_with_neighbour` and `donate` exist as engine tools (`community.ts:880`, `:1385`) and appear as specialist chips, but no orchard card hosts them and the picker lists raw ids (`entity-options.ts:257-273`) |
| Respond to a complaint with a repair path | partial | partial | no | `respond_to_complaint` prices a mitigation and restores standing (`community.ts:1771`); causes and linked history show in the counterparty panel (`counterparty-panel.tsx:217-333`); the form offers neighbour ids, not the complaint id it reads (`input-schema-fallbacks.ts:225-233`) |
| Standing history of notifications, trades, donations and complaints | partial | partial | no | Bounded cause list and linked records (`counterparty-panel.tsx:217-333`; `counterparty-plan.ts:364-427`); chain map in History (`history-desk.tsx:679-789`); no per-neighbour timeline and no notification entries |
| In-dialog receipt for the notification or pass | partial | partial | no | Generic receipt with summary, money lines and outcome banners (`action-dialog.tsx:883-981`); the spray flavor line is `action-dialog.tsx:874`; no neighbour history entry |
| Empty state | no | no | no | The board says `No neighbour or community records match.` (`neighbours-desk.tsx:327-330`), not an orchard invitation |

Legend: yes = the mode exposes the task end to end and legibly; partial = a generic or incomplete affordance exists; no = absent from that mode; n/a = the mode has no surface for it.

## Gaps

- **The orchard is a raw record, not a neighbour.** Name, crop, distance, bearing and sensitivity are published in the record and the community slice (`observe-views.ts:2145-2171`) but the counterparty row keeps only kind, role and standing (`counterparty-plan.ts:102-129`), so the directory reads `neighbour-orchard farm 50`.
- **No spatial model.** There is no orchard plot, buffer ring or wind arrow, so the prompt's central teaching idea - distance, bearing and wind together - has nowhere to land (`farm-board.tsx:477-573`).
- **The drift readout is anonymous.** `driftComplaintRisk` weights neighbour sensitivity, proximity, wind alignment and the planned buffer (`community.ts:1015-1060`), and `get_drift_risk` can return the affected neighbour ids (`community.ts:1903`), but the spray dialog never calls it; the field line shows only an aggregate code and two numbers.
- **No buffer input on the spray side.** The label buffer is displayed (`sprayer-hygiene-card.tsx:182-190`) but the player cannot plan a different one and see the risk move.
- **No notification verb.** The prompt's Notify has no engine record, so the UI cannot honestly offer it; this is a core dependency, not a styling gap.
- **Complaint repair is buried and ill-prefilled.** The respond tool requires the complaint id, the fallback options list only neighbour ids (`input-schema-fallbacks.ts:225-233`), and no orchard card carries `Respond`.
- **Standing moves without a card.** Complaint deltas live in the chain and causes list (`counterparty-plan.ts:371-383`), not beside the orchard's name with a repair action.
- **The spray receipt is generic.** It names the action and money lines, not the neighbour, the buffer result or the standing effect (`action-dialog.tsx:883-981`).

## Proposed UX

- **Orchard card** in the Neighbours directory, one card per neighbour: `Orchard Ridge`, `Farm · 45 acres of pumpkin`, `1.2 km east`, a `Sensitive crop` text badge, a standing chip `Friendly · 68/100`, last interaction, and `Trade`, `Donate`, `History`. The card's accessible name includes the badge.
- **Buffer row under the card:** `Buffer required 30 m · your plan 30 m` with a small ring sketch; the numbers are repeated in a list so the ring is never the only carrier.
- **Spray companion strip** in the spray dialog and its preview, one row per affected neighbour: `Orchard Ridge · 1.2 km east · downwind · buffer 30/30 m`, green when met, amber when short, red when the engine would stop it. Source the wind and risk from the published drift decision, never a client guess.
- **Buffer control** in the strip: metres, bounded, defaulting to the label requirement, with `Required 30 m` beside the chosen value and the drift row recomputing on change.
- **Notification row (when the engine gains a record):** `Notify Orchard Ridge` writes a courtesy entry and clears `No notification sent yet`. Until then the row says `Notification is not modelled yet` rather than pretending.
- **Complaint card:** `Orchard Ridge filed a drift complaint · day 182 · standing -5`, the kind in plain words, and `Respond ($X mitigation)`, `Donate`, `Adjust next spray`; the respond form is prefilled with the complaint id.
- **Standing timeline:** notifications, trades, donations and complaints with signed deltas and reasons, keyboard-scrollable.
- **Empty state:** `No interactions with Orchard Ridge yet. Check the wind before your first spray nearby.`
- **Primary flow:** open the orchard card -> read `Sensitive crop · 1.2 km east` -> plan a spray -> the strip shows downwind and a short buffer -> widen the buffer or wait -> the strip turns green -> spray -> the receipt records the pass -> a later complaint opens the repair card.

## Data and server needs

- Render the already-published neighbour detail (`name`, `kind`, `distanceKm`, `bearing`, `sensitiveCrop`, `standing`, `lastInteractionDay`) from the community slice (`observe-views.ts:2145-2171`; protocol shape `protocol.ts:2393-2401`); no new engine data is needed for the card.
- Wire `get_drift_risk` into the spray preview as a read-only check, or project its `sprayDriftDecision`, `cropNeighbours` and `bufferApplied` into the field view (`community.ts:1903-1960`).
- Project the per-neighbour drift row (name, alignment, distance, required buffer, risk, tolerance) instead of the aggregate `sprayStop` only (`field-desk.tsx:1056-1062`).
- Expose complaint ids as entity options for `respond_to_complaint` (`input-schema-fallbacks.ts:225-233`).
- A persisted notification record does not exist; it needs an engine state, tool and history entry before the UI can show it.
- Keep standing deltas in the existing complaint chain and donation history (`counterparty-plan.ts:364-427`); the card only reads them.

## Accessibility

- Wind direction is words plus an arrow (`downwind · wind from the west`); the arrow is decorative and `aria-hidden`.
- Sensitive-crop status is a text badge in the card's accessible name, never an orange icon alone.
- Buffer is a number with the player's unit setting plus a ring; the list view repeats `30 m of 30 m required`.
- The spray strip is a labelled list, each row reading neighbour, bearing, alignment, buffer and status.
- The standing timeline is a keyboard-scrollable list with signed deltas as text.
- Reduced motion stops map pulsing and strip transitions; colours and words remain.
- Complaint dialogs state the complaint kind in plain language before the response choices.
- At 360 px the card, strip and buffer control stack with no horizontal overflow; Notify and Adjust keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows wind carries spray and that a neighbour can be affected.
- **Likely misconception:** a notification replaces the buffer. Notice is courtesy; the buffer and the wind still decide whether the pass is safe.
- **First success:** plan a spray with the orchard downwind, see the buffer row satisfied, notify, and spray without a complaint.
- **Teaching order:** the orchard card and buffer row, the spray strip, the buffer check, then notification and complaint repair.
- **Safe practice:** the first nearby spray is in light wind away from the orchard, and the strip is visible before confirm.

## Usability risks

- **Spraying with a short buffer** - prevention: the strip says `Buffer short by 12 m` in words, not only red; recovery: `Adjust` the buffer or `Wait` for the wind.
- **Forgetting to notify** - prevention: `No notification sent yet` appears in the preview; recovery: `Notify` from the strip.
- **Treating a complaint as log-only** - prevention: the complaint appears on the orchard card with its delta; recovery: `Respond`, `Donate` or `Adjust next spray`.
- **Confusing the orchard with the family farm** - prevention: the card names Orchard Ridge, its crop and its sensitivity badge; recovery: the detail repeats distance and bearing.
- **Mistaking the aggregate drift number for the orchard's own risk** - prevention: each row names its neighbour and alignment; recovery: the row explains which factor changed.

## Emotional experience and pacing

- **Before:** awareness of the neighbour over the fence.
- **During:** the tension of a wind direction you cannot control.
- **After:** relief at a clean pass; regret at a complaint.
- **Peak and ending:** the wind shifting away at the right moment is the peak; the standing timeline is the ending. Remove the feeling that the orchard is an obstacle rather than a neighbour.

## Juice and feedback moments

- **Buffer satisfied** (level 1): the strip turns green with the distance text; reduced motion: same; sound: none.
- **Notification sent** (level 1): the history entry posts and the notice warning clears; reduced motion: same; sound: none.
- **Drift complaint** (level 2): the orchard card shows the drop with a reason and repair buttons; reduced motion: static card; sound: none.

## Open questions

- Is a 30 m buffer legible on the map without a scale?
- Does notification feel meaningful if the buffer is already met?
- Should the orchard's standing affect trade prices as much as the family farm's?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see that Orchard Ridge is a sensitive crop and where it is.
- [ ] A spray near the orchard shows the buffer and wind check before commitment.
- [ ] Notification and complaint actions update standing visibly with a reason.
- [ ] A drift complaint offers a repair path.
- [ ] The neighbour is a working relationship, with no home-life content.
- [ ] No raw tool name, JSON or neighbour id appears on the orchard card; it reads `Orchard Ridge` with a `Sensitive crop` badge in text.
- [ ] Buffer distance is bounded, defaults to the required buffer, follows the unit setting, and shows the required value beside the chosen one.
- [ ] The preview restates distance, bearing, buffer status, notification state and expected standing effect.
- [ ] The notification or pass ends in an in-dialog record with its history entry, not only a toast.
- [ ] At 360 px the planner does not overflow, axe is clean of serious/critical violations, and a test names the buffer-short block.

## Core dependencies (out of scope)

- Drift risk, buffer enforcement, standing deltas and pollinator interactions are engine rules (`community.ts:946-1060`; `application-constraints.ts:335-346`); the UX only shows them.
- The catalog entry (45 acres, pumpkin, 1.2 km east, sensitive flag) is catalog data (`neighbours.json:16-27`); the UX reads it.
- A persisted neighbour-notification record and its standing effect need engine work before the Notify action can exist.
