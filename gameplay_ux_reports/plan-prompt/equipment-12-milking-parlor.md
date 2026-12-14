# Milking parlor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-12-milking-parlor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Dairy desk surfaces tank temperature, cooler state, dump share and withdrawal holds, and the parlor is a real catalog machine with calibration, but there is no milking session, stall view, summary or cadence choice, and milking settles automatically in the Night tick.

## What the prompt asks for

- Make milking a rhythmic daily ritual with a clear start, a readable session and a satisfying summary.
- Make herd health visible per cow: milk, SCC, components, mastitis flags and withdrawal holds.
- Protect milk quality: a treated cow is held back, a full tank stops milking, and discarded milk has a visible cost.
- Teach the trade-off between 2x and 3x milking: output versus mastitis risk and labour time.
- Keep the parlor's condition, service, breakdown, repair and winter lay-up in the same flow.
- Keep every session and hold traceable in records.
- Provide a parlor dashboard, session summary, cow detail drawer, herd-health strip, shop compare and milking/treatment/discard logs.
- Support a crew milking duty, a standing schedule and a robotic-milker handoff, with each automated session reviewable in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Start a milking session | partial | yes | partial | Milking settles in the Night dairy tick (`dairy-operations.ts:119`; `livestock-tick.ts:1008-1074`); `Collect products` maps to `manage_livestock action=collect` (`action-catalog.ts:246-251`) and needs a parlor or serviced robotic milker (`livestock.ts:97`); AI calls appear in the transcript (`RunDetail.tsx:597-630`) |
| Cow queue / stall view | no | no | no | The parlor is a fleet row in Equipment (`equipment-desk.tsx:233-274`); six stalls are catalog data (`equipment.json:945-977`) and `parlorStalls` is a tool-result field (`machinery.ts:1214-1215`), not a dashboard |
| Per-cow milk, SCC, components | no | partial | no | Herd-level product units, lactation day and health (`dairy-desk.tsx:164-195`); SCC and mastitis come from `manage_dairy action=get_dairy_status` (`animal-care.ts:2294-2330`), not the herd view |
| Withdrawal hold list | yes | yes | partial | Hold badge and countdown (`dairy-desk.tsx:60-77`, `131-140`, `197-203`); herd Health tab clocks (`animals-desk.tsx:711-721`); `saleBlock` (`herd-plan.ts:620-652`) |
| 2x / 3x cadence with trade-off | no | no | no | The engine supports `milkingsPerDay` 2 or 3 (`dairy-operations.ts:156-163`) and reports it (`animal-care.ts:2304`), but no UI or tool sets it |
| Tank headroom blocks milking | partial | no | partial | Cooler and tank temperature are shown (`dairy-desk.tsx:143-162`); tank litres/headroom are not; the engine enforces the 2,000 L capacity (`dairy-operations.ts:530-587`) |
| Parlor condition / repair / lay-up | partial | partial | partial | Generic dossier: condition, hours, service, calibration, repair, delivery (`equipment-desk.tsx:758-1074`); `milking_parlor` is a supported calibration kind (`machinery-logistics.ts:120`, `267-286`) |
| Mastitis alert and treat path | partial | partial | no | `Treat mastitis` action (`action-catalog.ts:335-341`); a red `Withdrawal active` badge (`dairy-desk.tsx:131-140`); no inbox alert card |
| Session summary / records | partial | partial | partial | Browser-local journal (`language.ts:117-153`); generic records (`records.ts:178-232`); `get_dairy_status` reports milkings today/missed/queued (`animal-care.ts:2300-2310`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No session surface.** There is no Start, no stall tiles, no live progress and no summary. The milking economy settles in the Night tick (`livestock-tick.ts:1008-1074`) and `collect` is a one-shot product pull, so the player never sees the ritual the prompt describes.
- **Per-cow state is hidden.** Milk, SCC, components, mastitis history and hold per cow are not in `TurnContext.herds`; the Dairy desk reads herd-level rows only (`dairy-plan.ts:156-203`).
- **SCC and mastitis are behind a tool call.** `get_dairy_status` returns them (`animal-care.ts:2294-2330`), but the desk never shows them as a health strip or cow drawer.
- **No cadence decision.** `milkingsPerDay` is engine state (`dairy-operations.ts:156-163`) with no control, so the 2x/3x trade-off cannot be taught or chosen.
- **No tank headroom.** The 2,000 L gate (`dairy-operations.ts:530-587`) and the full-tank block are invisible until the engine refuses; the desk shows only temperature.
- **No discarded-milk cost.** Dump share is a percentage (`dairy-desk.tsx:164-167`); litres and money lost are never shown.
- **No parlor-specific page.** Vacuum, liner hours and calibration live in a tool result and the generic calibration table (`equipment-desk.tsx:979-1039`).
- **No session log.** Records are generic; there is no milking log, treatment log or discarded-milk log.
- **AI review is thin.** The transcript shows that `collect` or `manage_dairy` ran, not per-cow results or holds.

## Proposed UX

- **Morning milking / Evening milking card** on the Dairy desk: cows due, stalls free, tank headroom, cows on hold and one Start. A cadence toggle (2x/3x) sits beside Start with a one-line risk/time preview.
- **Session view**: six stall tiles fill one by one, each with a text status (`milking`, `held`, `high SCC`, `done`); the timer is secondary, never the only cue.
- **Session summary**: cows milked, litres, average SCC, cows held, milk discarded in litres and money, operator hours, tank temperature and a `what changed` list.
- **Cow detail drawer**: stage, days in milk, last SCC, mastitis history, treatment state, withdrawal countdown and hold badge.
- **Herd-health strip**: fresh / sick / treated / dry counts, each clickable.
- **Tank widget** with volume, headroom and a pickup/dump next step when full, plus a **mastitis alert card** with a Treat action.
- **Parlor asset page** reusing the equipment dossier but adding stalls, vacuum, liner hours and the milking calibration row.
- **Primary flow:** card shows cows due and holds -> Start -> stalls fill -> summary -> treat a flagged cow or schedule the next session.
- **Labels and modes:** live litres are marked in-progress and the summary is the settled total; units are L, %, days and currency. The Guided Start card is `Human + advisor`, the Manual collect form is `Human`, a delegated standing schedule or robotic milker is `Hybrid`, and a model-run session in the AI cockpit is `AI`.

## Data and server needs

- Add per-cow dairy state to a typed `HerdDetailView` in `protocol.ts` (`TurnContext` at `protocol.ts:1191-1219`): milk, SCC, components, mastitis flags, withdrawal days, `saleBlocked`.
- Project the parlor fields already in tool output (`parlorStalls`, `vacuumKpa`, `linerHours`, `parlorSessionCows`) into the machinery view (`observation.ts:886-980`; `machinery.ts:1214-1215`, `1665-1666`).
- Add tank litres, capacity, temperature, dump share and grade to the dairy projection using the engine helpers (`dairy-operations.ts:530-587`).
- Declare a schema for `manage_dairy` so `bind_tank`, `cool_tank`, `service_cooler`, `treat_mastitis` and `get_dairy_status` render as labelled choices (`animal-care.ts:1903-1908`).
- Expose `milkingsPerDay`, `milkingsToday` and missed milkings in the herd view, and add a set-cadence tool if 2x/3x is meant to be a player choice.
- Return typed preview details for collection (litres, SCC, tank headroom, operator hours) rather than primitive key/values (`protocol.ts:1240-1248`).
- Record sessions, treatments and discarded milk as typed records (`records.ts:178-232`).

## Accessibility

- Start is the only primary action; the cow list is a table with row checkboxes; the summary is reachable without leaving the session.
- Mastitis and hold states use icon + text + colour.
- Reduced motion stops stall animations and meter tweening.
- Numbers show litres, %, days and money with clear units; SCC has a `lower is better` tooltip.
- Each stall has a text status, so the session timer is not the only progress cue.

## Player mental model and learnability

- **Prerequisites:** the student knows cows produce milk daily, that a sick cow can be treated, and that treated milk must not go into the tank.
- **Likely misconception:** more milking is always more milk. Three times a day raises output 15% (`dairy-operations.ts:156-163`) but also mastitis risk and labour time, and the cadence preview must show both sides.
- **First success:** run the guided session (cows preselected, 2x cadence, one Start) and read the summary that reconciles litres, SCC and tank temperature.
- **Teaching order:** start a session, read the summary, understand the hold list, choose 2x vs 3x, treat a flagged cow, then coordinate the tank.
- **Safe practice:** the first session is fully guided, and a retried session never milks the same cow twice into the tank.

## Usability risks

- **Milking a cow on withdrawal hold** - prevention: held cows are visibly excluded with a reason and a countdown; recovery: the treat/clear path in the cow drawer.
- **Starting with a full tank** - prevention: the session is blocked before it starts with `Arrange a pickup or dump milk`; recovery: pickup and dump actions sit in the refusal.
- **Reading a high-SCC cow as a stall** - prevention: the flag is a lane flag, not a stop, with a treat link; recovery: the mastitis inbox card.
- **Trusting the live litres as final (trust)** - prevention: the live meter is marked in-progress and the summary is the authoritative total; units are L, %, days and currency; mode labels as above. Recovery: the summary's `what changed` list matches the records log.

## Emotional experience and pacing

- **Before:** calm routine at dawn, with a check of who is due and who is held.
- **During:** a steady rhythm watching stalls fill, with a small jolt at a mastitis flag.
- **After:** quiet completion and the satisfaction of a clean summary.
- **Peak and ending:** the session summary is the peak; the tank gauge and next session are the ending. Remove the rush and the fear of contaminating the tank.

## Juice and feedback moments

- **Session starts** (level 2): stall tiles light up one by one and meters begin; reduced motion: tiles appear filled; sound: pump start, opt-in.
- **Mastitis flag** (level 1): the cow's tile gets a marker and the inbox card slides in; reduced motion: static marker; sound: none.
- **Tank gauge fills** (level 2): the gauge rises toward the pickup line; reduced motion: numeric update; sound: none.
- **Summary posted** (level 2): litres, SCC and held cows count to final values; reduced motion: final values; sound: soft chime, opt-in.

## Open questions

- Is 2x vs 3x a real decision with the current labour and mastitis numbers, or does one dominate?
- Can a student connect a mastitis flag to the likely cause (stall hygiene, cadence) from the cow drawer?
- When should the game push a tank pickup - at a fill percentage or when the session queue predicts overflow?

## Acceptance criteria

- [ ] A student can run a milking session without reading JSON or a tool name.
- [ ] Cows on withdrawal are visibly excluded from the tank with a reason and a countdown.
- [ ] The cadence choice shows its mastitis-risk and time trade-off before confirming.
- [ ] A full tank blocks the session with a pickup/dump next step.
- [ ] The session summary reconciles litres, SCC, held cows and tank temperature.
- [ ] Every session posts to the journal and records log and can be inspected.
- [ ] A broken parlor shows downtime and repair options and never silently completes a milking.
- [ ] Retrying a failed session does not double-post milk or money.

## Core dependencies (out of scope)

- The exact per-cow milk curve, SCC response, mastitis rates, component math and tank-cooling physics are engine-owned; the UI displays their outcomes.
- Stall count and throughput limits must come from the engine; the UI must not promise capacity the simulation does not enforce.
- Vacuum/liner calibration exists only if the engine consumes it; otherwise the settings panel shows read-only status.
- Repair quotes, downtime, auction fees and depreciation are engine economics.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - calibration state
- **Still open** (this report's own Gaps):
  - **No session surface.** There is no Start, no stall tiles, no live progress and no summary. The milking economy settles in the Night tick (`livestock-tick.ts:1008-1074`) and `collect` is a one-shot product pull, so the player never sees the ritual the prompt describes. - still open
  - **Per-cow state is hidden.** Milk, SCC, components, mastitis history and hold per cow are not in `TurnContext.herds`; the Dairy desk reads herd-level rows only (`dairy-plan.ts:156-203`). - still open
  - **SCC and mastitis are behind a tool call.** `get_dairy_status` returns them (`animal-care.ts:2294-2330`), but the desk never shows them as a health strip or cow drawer. - still open
  - **No cadence decision.** `milkingsPerDay` is engine state (`dairy-operations.ts:156-163`) with no control, so the 2x/3x trade-off cannot be taught or chosen. - still open
  - **No tank headroom.** The 2,000 L gate (`dairy-operations.ts:530-587`) and the full-tank block are invisible until the engine refuses; the desk shows only temperature. - still open
  - **No discarded-milk cost.** Dump share is a percentage (`dairy-desk.tsx:164-167`); litres and money lost are never shown. - still open
  - **No parlor-specific page.** Vacuum, liner hours and calibration live in a tool result and the generic calibration table (`equipment-desk.tsx:979-1039`). - _likely addressed - verify_ (wave: "calibration state")
  - **No session log.** Records are generic; there is no milking log, treatment log or discarded-milk log. - still open
  - **AI review is thin.** The transcript shows that `collect` or `manage_dairy` ran, not per-cow results or holds. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
