# Yard-runoff ditch contamination - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - no yard entity, Yard card or containment action exists, the only live Night caller passes no containment so the routing branch can never fire, and the dashboard shows only the ditch/drainage records and neighbour standings that surround the feature.

## What the prompt asks for

- Show the route: containment state, ditch proximity and the last rain event, with a simple picture of where yard water will go.
- Turn rain into a share computed from rain and containment state - a readable percentage, not a hidden flag.
- Carry it to a consequence: a contamination event or neighbour complaint that follows from the share, names the yard and offers a specific enabling action.
- Make containment the lever: a contained yard routes nothing, an uncontained one routes more the harder it rains, and the difference is visible.
- Teach standing as a resource: standing moves with the complaint and the season shows what a wet year cost a contained versus an uncontained yard.
- Screens: Yard card, route sketch, containment dialog, complaint notice, ditch detail, season tile, and an empty state.
- Feedback: current share, estimated share after containment, cost and standing at risk before commit; state, Night share, notice and complaint after.
- Warnings: heavy rain with an uncontained yard, a stack inside the setback, standing falling.
- Never hide: the share is a model estimate, the complaint follows the computed share, and yard-runoff setbacks are a different rule from manure-application setbacks.
- Workers: containment and stack moves are work orders with crew hours and machines; automation may flag ahead of rain, with cost shown before it runs.
- Accessibility: keyboard path, state/share/standing as text plus icon plus colour, a caption for every drawing, units (m, mm, %, standing), reduced motion and plain words.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard card: containment, ditch distance, last rain, routed share | no | no | no | No yard entity in `DeskViews` (`protocol.ts:930-960`) or in the frontend desks; containment exists only as a function argument (`automation.ts:276-280`) |
| Route sketch of yard, slope, ditch, stream | no | no | no | No component exists; `drainageFacts` shows raw record fields only (`water-desk.tsx:287-291`) |
| Share computed from rain and containment, shown as % | no | no | no | `yardRunoffRouting` computes `contaminationRisk` and a warning (`tile-drainage.ts:680-710`) but nothing persists or projects it |
| Consequence: contamination event or complaint from the share, naming the yard | partial | partial | partial | A `YARD_RUNOFF_TO_DITCH` notice is written (`automation.ts:384-400`); it is not in `NOTICE_TOOL_BY_CODE` and notices are skipped from records (`records.ts:17-29`); neighbour runoff complaints come from manure runoff and eroding fields, not yard share (`community.ts:1072-1083`) |
| Containment as the lever | no | no | no | No contain-yard tool; `contain_spill` covers recorded spills only (`operations.ts:328-345`); the live caller fixes `contained` at its default true (`scheduler/index.ts:2236-2242`, `automation.ts:323-324`) |
| Ditch detail: conveyance, sediment, which yards drain to it | partial | partial | no | `waterwayConveyanceShare` (`tile-drainage.ts:358-366`); the Water desk lists drainage records and assets (`water-desk.tsx:366-376,1143-1214`); no yard attribution |
| Stack setback check | partial | partial | partial | `manureSetbackCheck` on application (`manure-storage.ts:1012-1070`); distances labelled in the manure plan (`manure-plan.ts:188-189`); no yard-runoff rule shown |
| Standing as a resource, with season history | partial | partial | no | Neighbour standings and complaint counts (`neighbours-desk.tsx:238-267,398-450`); standing deltas post at Night (`community.ts:650-660,1411-1490`); no time series |
| Before/after feedback and journal link | partial | partial | no | Turn receipts only (`journal-panel.tsx:72-90`); the yard notice never reaches the inbox |
| Accessibility: text plus icon, units, route caption, reduced motion, plain words | partial | partial | no | Generic record fields use text; no route sketch, no motion policy, and "conveyance"/"standing" have no glossary entries |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- No yard exists as an entity, so there is no card, no containment state and no last-rain event to show.
- The only live Night caller omits containment (`scheduler/index.ts:2236-2242`), so `contained` defaults to true (`automation.ts:323-324`) and `yardRunoffRouting` returns no routing on every real session (`tile-drainage.ts:695-697`).
- Even when routed, the engine writes a notice only - no contamination event, no complaint, no standing hit linked to the yard (`automation.ts:384-400`).
- The share is computed but discarded; nothing lands in the observation, so no desk can show "34% of yard runoff reaches the ditch".
- The `YARD_RUNOFF_TO_DITCH` notice is invisible in the dashboard: notices are skipped from records (`records.ts:17-29`) and the code is missing from the enabling-tool map (`observe-alerts.ts:3800-3935`).
- The setback distinction the prompt demands (yard runoff versus manure application) is never shown; only manure setbacks appear in records.
- No season view of standing or of containment spend against avoided events.

## Proposed UX

- **Yard card (Manure or Water desk):** containment as word plus icon ("Uncontained", "Partial berm", "Contained"), ditch distance in metres against the setback, last rain in mm and days ago, and the routed share as a percentage labelled a model estimate.
- **Route sketch:** a small top-down picture of yard, slope arrow, ditch and stream with a text caption: "about 34% of yard runoff reaches the ditch in a 20 mm rain".
- **Containment dialog:** method, cost, crew hours and the expected share after as a range, not a promise; the queue shows the work order while it waits.
- **Stack move dialog:** destination, setback check with the applicable rule named, and the routing risk before and after.
- **Complaint notice:** "A neighbour complained after Tuesday's 31 mm rain. Yard runoff reached the ditch. Community standing -6." with a link to the enabling action.
- **Ditch detail:** conveyance share, sediment loss and which yards drain to it.
- **Season tile:** complaints, standing over time, and containment spend against avoided events.
- **Honest limit line, required by the prompt:** while the engine does not consume yard containment, the card says what the player can actually change today - stack placement, spill containment, application setbacks and erosion cover - instead of implying the berm will change the Night share.
- **Empty state:** "No complaints this season. An uncontained yard near a ditch is the risk to watch."
- Primary flow: rain forecast -> Yard card -> contain or move the stack with a preview -> Night post -> read the share or the notice -> open the complaint -> plan the next wet spell.

## Data and server needs

- Persist a yard state (area, slope, containment, ditch distance, last event) and pass it as `DrainageContainmentInput` into `runNightAutomations` at the only live caller (`scheduler/index.ts:2236-2242`, `automation.ts:276-280`); today it is omitted.
- Add a bounded `YardView` to `DeskViews` (`protocol.ts:930-960`) and `observation.ts` with containment, ditch distance, setback, last rain and routed share.
- Persist and project the share and contamination risk returned by `yardRunoffRouting` (`tile-drainage.ts:680-710`) instead of dropping them.
- Link the `YARD_RUNOFF_TO_DITCH` notice to a complaint and standing delta, add it to `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:3800-3935`) and surface notices in the journal/inbox (`records.ts:17-29`).
- Distinguish the yard-runoff setback from the manure-application setback in one shared readout, sourced from `manureSetbackCheck` (`manure-storage.ts:1012-1070`).
- Add a standing history series for the season tile; the neighbour row already carries `standing` and `complaints` (`community.ts:549-565`).

## Accessibility

- Keyboard path: Yard card -> Contain -> confirm, with focus restored to the card.
- Containment state, share and standing are text plus icon plus colour; the route sketch has a caption for every drawing.
- Units: metres for distance, mm for rain, % for the share, and standing as a number with a scale.
- Reduced motion: the sketch is static and the share snaps to its value.
- "Conveyance", "setback" and "standing" are explained once, with glossary entries added.

## Player mental model and learnability

- **Prerequisites:** rain runs downhill and animal waste can pollute water.
- **Likely misconception:** "containment is a one-time build and then it is fine", or "the complaint is random" - the card must show the lever and the result together, and admit when the lever is not yet wired.
- **First success:** containing the yard before a forecast rain and seeing no complaint afterwards.
- **Teaching order:** yard -> ditch -> rain -> share -> containment -> complaint -> standing.
- **Safe practice:** practice mode with a light rain and a tolerant neighbour, where a complaint teaches without a lasting penalty.

## Usability risks

- **The complaint looks random** - prevention: the notice shows the rain, the share and the yard; recovery: the season view lines up rains, shares and complaints.
- **Setback rules are confused** - prevention: the card labels whether the distance is a yard-runoff or manure-application setback and links to each rule; recovery: the stack-move preview checks the right one.
- **Trust risk: the routed share is read as measured** - prevention: label it a modelled estimate with its inputs (rain, containment, yard area); recovery: the ditch detail shows the sediment actually settled.
- **Containment is assumed to be permanent** - prevention: show condition and maintenance on the contained state; recovery: a failed berm appears as a work order.

## Emotional experience and pacing

- **Before:** a mild worry as the sky darkens over an unfinished yard.
- **During:** purposeful effort - deciding where the stack goes and ordering the berm.
- **After:** quiet pride in a clean ditch after rain, or the social sting of a complaint - both earned.
- **Peak and ending:** the peak is a heavy rain with a contained yard and no complaint; the ending is the season standing tile. Remove shame spirals and random-feeling blame.

## Juice and feedback moments

- **Containment completes** (level 2): the yard sketch redraws with the berm and the path arrow disappears; reduced motion: static sketch; sound: a short gravel scrape, opt-in.
- **Heavy rain on an uncontained yard** (level 2): the route path thickens and the share climbs; reduced motion: number only; sound: a rain bed, opt-in.
- **Complaint posted** (level 2): a calm amber inbox card with the yard, rain and standing change; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Is the routed share best taught with the sketch, the number, or both?
- How should standing recover after a complaint - time, apology, or fixing the yard?
- When a yard is partially contained, what is the honest way to show the remaining risk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Yard card shows containment state, ditch proximity and last rain before a containment decision.
- [ ] The routed share is labelled a model estimate with its inputs, and forecast rain is a band, not a point.
- [ ] A complaint, when it fires, names the yard, the rain and the share at the time, and links to the enabling action.
- [ ] The card distinguishes yard-runoff setbacks from manure-application setbacks.
- [ ] While the engine does not consume yard containment at the only live caller, the UI does not promise that the player's containment changes the Night routing - it says what the player can actually change.

## Core dependencies (out of scope)

- The conveyance share, sediment loss and contamination trigger are engine calibration; the UI displays them.
- Whether yard containment is an input to the Night drainage pass or hardcoded at the caller is engine behaviour (`automation.ts:323-324`, `scheduler/index.ts:2236-2242`); the UI can only show what the engine consumes.
- Manure setbacks, complaint posting and community standing are engine authority.
- Where a derived value is not published, the UI keeps an honest unavailable state instead of reconstructing it.

## Progress (2026-12-13)

- **Ledger:** Needs core work - status: core-deferred.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** area wave work only - regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. The partial plan still lists this report among the open items.
- **Still open:**
  - No yard exists as an entity, so there is no card, no containment state and no last-rain event to show.
  - The only live Night caller omits containment (`scheduler/index.ts:2236-2242`), so `contained` defaults to true (`automation.ts:323-324`) and `yardRunoffRouting` returns no routing on every real session (`tile-drainage.ts:695-697`).
  - Even when routed, the engine writes a notice only - no contamination event, no complaint, no standing hit linked to the yard (`automation.ts:384-400`).
  - The share is computed but discarded; nothing lands in the observation, so no desk can show "34% of yard runoff reaches the ditch".
  - The `YARD_RUNOFF_TO_DITCH` notice is invisible in the dashboard: notices are skipped from records (`records.ts:17-29`) and the code is missing from the enabling-tool map (`observe-alerts.ts:3800-3935`).
  - The setback distinction the prompt demands (yard runoff versus manure application) is never shown; only manure setbacks appear in records.
  - No season view of standing or of containment spend against avoided events.
  - **Core-blocked:** yard containment is not wired into the Night caller.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
