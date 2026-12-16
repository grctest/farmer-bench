# Yard-runoff ditch contamination - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - yard runoff exists only as a pure engine seam with no persisted yard, containment state or player input: the only live caller passes no containment, so the route can never fire, and no surface can honestly show a routed share, a ditch proximity or a "contain the yard" action until the engine consumes one; the neighbour standing and complaint record it would feed already exist.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 218 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The Yard card shows containment state, ditch proximity and the last rain before a… | gap holds | gap: there is no Yard card - containment state, ditch distance and the last rain event are nowhere on the desk; YRD-02: no yard entity or containment state is persisted, and YRD-01: the only live caller passes no containment, so the route can never fire [assertion: Error: expect(locator).toBeVisible() failed] |
| The routed share is labelled a model estimate with its inputs, and forecast rain is… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-78-y-a84b0-hown-as-a-band-not-a-point-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-78-y-a84b0-hown-as-a-band-not-a-point-/error-context.md) |
| A complaint, when it fires, names the yard, the rain and the share at the time, and… | gap holds | gap: the neighbours desk counts complaints but a complaint never names the yard, the rain and the routed share, and it links to no enabling action; YRD-03: the community complaint derives from eroding fields and manure-runoff violations only, never from yard contamination [assertion: Error: expect(locator).toBeVisible() failed] |
| The card distinguishes yard-runoff setbacks from manure-application setbacks | gap holds | gap: the manure desk checks manure-application setbacks only; no yard-runoff setback is named or distinguished; YRD-02: no yard geometry (distance to ditch) is persisted, so there is nothing to check a yard-runoff setback against [assertion: Error: expect(locator).toBeVisible() failed] |
| Where containment is fixed by the engine at the only live caller, the UI must not… | gap holds | gap: there is no Yard card at all, so the UI never states what a containment action can and cannot change about the Night routing; YRD-01: runNightAutomations is called with no containment input, so yardRunoffTowardDitch is always false and contained always true [assertion: Error: expect(locator).toBeVisible() failed] |
| Containment and stack moves end in a receipt with the state after, the cost posted, the… | gap holds | gap: no containment or stack-move action exists, so there is no receipt with cost, hours used or the share the next rain routes; YRD-02: no tool sets or repairs containment [assertion: Error: expect(locator).toBeVisible() failed] |
| The containment dialog shows cost, crew hours, the current share against the estimated… | gap holds | gap: no containment dialog exists with cost, crew hours, share before versus after as a range, or the standing at risk; YRD-01: the share can never change from containment today, so any before/after range would be fiction [assertion: Error: expect(locator).toBeVisible() failed] |
| Yard, stack and ditch are pickers with readable labels; no raw ditch id is typed and… | gap holds | gap: no yard, stack or ditch picker exists, and the ditch is never presented with its setback distance; YRD-02: the ditch is only an infrastructure asset record, with no draining-yards or setback readout [assertion: Error: expect(locator).toBeVisible() failed] |
| An unavailable containment action stays visible with its reason (crew hours or cash),… | gap holds | gap: there is no containment action to be unavailable, and no reason line naming the crew hours or cash gap; YRD-02: the containment order has no cost or crew-hours model to show a gap from [assertion: Error: expect(locator).toBeVisible() failed] |
| The yard page at 360 px has no horizontal overflow, the containment dialog is axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-78-y-29c6b--returned-to-the-Yard-card-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-78-y-29c6b--returned-to-the-Yard-card-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The routed share is labelled a model estimate with its inputs, and forecast rain is…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden.
- **New truth** - `The yard page at 360 px has no horizontal overflow, the containment dialog is axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- 1 test: `locator('[aria-label="Weather strip"]')` resolves to `<div class="pt-1 font-sans" aria-label="Weather strip">` but is hidden on all 43 polls, while the same snapshot's Home tab still prints the weather line `Weather Today plus a 7-day outlook derived from the run seed. ...`.
- 1 test: axe serious/critical violation in the open Farm office dialog at 360 px - `scrollable-region-focusable: Scrollable region must have keyboard access`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A Yard card: containment state, ditch proximity, last rain and the routed share as a labelled estimate.
- The conveyance share computed from rain and containment, shown as a readable percentage, not a hidden flag.
- A consequence that follows the share: a contamination event or neighbour complaint naming the yard, with a specific enabling action.
- Containment as the lever: a contained yard routes nothing, an uncontained one routes more with heavier rain, and the difference is visible.
- Standing as a resource: the complaint moves community standing, and the season compares a wet year for a contained versus an uncontained yard.
- A route sketch with a text caption, forecast rain as a band, and an honest distinction between yard-runoff and manure-application setbacks.
- Containment and stack-move receipts, a deal preview (cost, hours, share now versus after as a range), and pickers instead of raw ids.
- Accessibility: keyboard path, text plus icon plus colour, units, reduced motion, 360 px one column, axe-clean dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard card with containment, ditch distance, last rain, routed share | no | no | no | No yard entity and no containment state is persisted; containment is a caller argument (`automation.ts:276-280`) and the share is computed only inside the Night pass (`tile-drainage.ts:686-708`) |
| Containment action with cost, hours and estimated share | no | no | no | No containment action exists in the catalog; `DrainageContainmentInput` is passed by no tool (`automation.ts:276-291`) |
| Move a stack with a setback check | no | partial | no | The manure form hints the 30 m water/stream/ditch setback (`manure-plan.ts:401`); there is no stack destination picker or yard runoff setback |
| Complaint notice naming yard, rain and share | partial | partial | partial | Complaints post as `NOTICE-COMPLAINT-*` (`community.ts:1430-1460`) from `neighbour_runoff_complaint` (`community.ts:160-164`) and appear in the notices tab (`journal-panel.tsx:647-724`) and as a count on the Neighbours desk (`neighbours-desk.tsx:243-270`); no yard, rain or share is attached |
| Community standing tile | yes | partial | partial | Standing strip and standings table (`neighbours-desk.tsx:366-470`), reputation entries from `desks.community.reputation` (`:295-300`), typed `community` block (`protocol.ts:2393-2401`) |
| Ditch detail: share, sediment, yards draining to it | no | no | no | A ditch is only an infrastructure asset kind (`infrastructure-assets.ts:162`, `infrastructure-service.ts:181`) listed through the Water desk keyword filter (`water-desk.tsx:34-41`) |
| Route sketch with caption | no | no | no | No sketch exists; the nearest picture is the field map (`farm-board.tsx`) which carries no runoff path |
| Empty state | no | no | no | No yard surface to be empty; the manure desk says stockpile runoff is not modelled (`manure-desk.tsx:381`) |
| Season review of complaints, standing and containment spend | no | no | no | The season recap has no community or yard section (`season-recap.ts:355-413,534-545`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The routed share is never computed for the player: `yardRunoffRouting` runs only inside `advanceDrainageNight` during a Night pass (`tile-drainage.ts:686-708`, `automation.ts:287-404`), and nothing publishes its result.
- The only live caller omits containment entirely: `runNightAutomations(state, clock, seed)` is called without a fourth argument (`engine/index.ts:2372-2378`, `scheduler/index.ts:2371-2377`), so `yardRunoffTowardDitch` defaults false and `contained` defaults true (`automation.ts:323-324`) and `routedToDitch` is always false.
- Consequently the `YARD_RUNOFF_TO_DITCH` notice (`automation.ts:384-401`) can never fire in a real run; the code path is test-only as wired.
- No yard, stack-to-ditch distance or containment asset exists in state: the ditch is an infrastructure record (`infrastructure-assets.ts:162`) and the yard is not an entity at all.
- The complaint is causal but not attributable to the yard: it is driven by eroding fields above 25 kg/ha or `manure_runoff` violations (`community.ts:1075-1082`), and the notice names neither the rain nor a share.
- The Neighbours desk shows standing and complaint counts (`neighbours-desk.tsx:243-270,406-470`) but no complaint detail page linking an event to a cause and a remedy.
- The two setback rules are not distinguished anywhere: only the manure-application 30 m hint exists (`manure-plan.ts:401`), and no yard-runoff setback is published or explained.
- Forecast rain is shown as today's weather and a 7-day outlook (`weather-strip.tsx:37-64,165-169`) but is not connected to any yard decision.
- The manure desk is honest that stockpile runoff is not modelled (`manure-desk.tsx:381`), which currently contradicts what a player might expect a "yard" warning to mean.
- The recap never mentions complaints or standing movement, so the season's social consequence is invisible after it happens (`season-recap.ts:355-413`).

## Proposed UX

- Do not ship a Yard card that pretends to control the Night routing until the engine consumes a persisted containment state. Until then, ship an honest **Ditch watch** card on the Water desk built only from what exists.
- **Ditch watch (interim, frontend-only):** header `Ditch D-1 · drains 2 yards` where the asset record provides it, a rain line `Last rain 31 mm on day 88` from the settled weather, a complaint line `1 complaint on file · standing -6` from the neighbour record, and a caption: `Yard containment is not yet a farm decision: the Night drainage pass does not read your containment. Complaints follow field erosion and manure-runoff violations.` with links to the manure desk and the Neighbours desk.
- **Route sketch (interim):** a small top-down drawing of yard, slope arrow, ditch and stream with a caption that says `No water path is drawn: the engine does not route yard runoff from a player-controlled containment`. Static, with a text equivalent.
- **Yard card (once containment is real):** `North yard · 0.4 ha · 60 m to ditch · Uncontained` with a share line `About 34% of yard runoff reaches the ditch in a 20 mm rain (estimate, from rain and containment)` and a button `Contain the yard`.
- **Containment dialog:** method list (`Earth berm · $1,800 · 4 crew hours · share after 5-12%`), a forecast band `Next rain 8-24 mm`, the standing at risk, and a receipt with the state after, cash posted, hours used and the share the next rain will route.
- **Stack move:** destination picker with the setback distance computed beside each choice (`North stack · 42 m to ditch · outside the 10 m setback`) and the first legal spot selected by default.
- **Complaint card:** `A neighbour complained after Tuesday's rain. Yard runoff reached the ditch. Standing -6.` with `Contain the yard` and `Review the ditch` as buttons, and `Why this happened` expanding to the rain, the share and the containment state at the time.
- **Quiet rain outcome:** `No complaint was filed this rain: the routed share stayed below the trigger (12% < 25%)`, so the silence is explained.
- **Recap:** a Community row `Standing -6 · 1 complaint · $1,800 contained spend` and, when two yards exist, contained versus uncontained routed shares across the season's rains.

## Data and server needs

- Thread a persisted containment state (yard id, containment level, last maintenance day) into the Night pass, so `runNightAutomations` receives a real `DrainageContainmentInput` instead of the defaults at `automation.ts:323-324`; this is engine work, not UI.
- Publish a yard readout - id, acres, ditch distance, containment state, last rain mm, routed share with its inputs - in the infrastructure or community desk projection; nothing today carries it (`protocol.ts:2207-2208`).
- Attribute the complaint: the notice at `community.ts:1430-1460` should carry the event id, rain, share and yard so the UI can link cause to remedy.
- Publish the ditch's draining yards and a sediment figure from the infrastructure record (`infrastructure-service.ts:181`) or mark them unavailable.
- Forecast rain band already exists (`observe-views.ts:2334-2350`, `observation.ts:4745-4812`); reuse it rather than deriving a point forecast.
- Standing is already in `desks.community` (`protocol.ts:2393-2401`) and the Neighbours desk (`neighbours-desk.tsx:406-470`); the complaint detail needs a bounded list rather than a new route.
- If containment is never wired, keep the interim copy and do not add a share field - an unpublished value gets an honest unavailable state.

## Accessibility

- Keyboard path: Ditch watch -> complaint -> Neighbours record -> back, with focus restored; the Yard card path adds Contain -> method -> preview -> receipt.
- Containment state, share and standing are text plus icon plus colour; every sketch has a text caption that states what it does and does not draw.
- Units are explicit: metres for distance, mm for rain, % for the share, standing as a number with its band word.
- Reduced motion: the sketch is static and the share snaps to its value; no path animation.
- "Conveyance", "setback" and "standing" are explained once inline and in the glossary, not assumed.
- The card reflows to one column at 360 px with 44 px chips, and the dialog is axe serious/critical clean with Escape closing to the card.

## Player mental model and learnability

- **Prerequisites:** the student knows rain runs downhill and that animal waste can pollute water.
- **Likely misconception:** that a neighbour complaint is random, or that containment is a one-time build - the interim card must say plainly which levers the engine actually reads today.
- **First success:** reading a complaint and finding the yard and the ditch it came from, then seeing standing recover after the fix.
- **Teaching order:** ditch -> rain -> complaint -> standing -> containment, added only when containment changes the share.
- **Safe practice:** Practice mode with a light rain and a tolerant neighbour where a complaint teaches without a lasting penalty.

## Usability risks

- **The player believes containment changes the Night routing when it does not** - prevention: the interim card states the engine does not read containment, and no Contain button appears until it does; recovery: the card links to what does move the complaint (erosion, manure runoff).
- **The complaint looks random** - prevention: the card shows the rain, the cause category and the yard when the engine names them; recovery: the season view lines rains, signals and complaints up.
- **Trust risk: a share is read as measured** - prevention: label it a model estimate with its inputs; recovery: the ditch detail shows the sediment that is actually recorded.
- **Setback rules are confused** - prevention: label each distance as yard-runoff or manure-application and link both rules; recovery: the stack preview checks the right one.
- **A missing routed share is read as 0%** - prevention: `not yet routed - no rain recorded` renders distinctly from a settled 0%; recovery: the last rain event stays on the card.
- **A disabled Contain button with no visible reason** - prevention: if it exists, it stays visible with the gap on its face (`needs 4 crew hours, 2 available today`); recovery: the queue shows the waiting order.

## Emotional experience and pacing

- **Before:** mild worry as the sky darkens over an unfinished yard.
- **During:** purposeful effort - deciding where the stack goes and whether the berm is worth it - but only once those choices are real.
- **After:** the quiet pride of a clean ditch after rain, or the social sting of a complaint; both should feel earned, not random.
- **Peak and ending:** the peak is a heavy rain with a contained yard and no complaint; the ending is the standing row in the recap. Remove shame spirals and random-feeling blame.

## Juice and feedback moments

- **Complaint posted** (level 2): a calm amber inbox card with the yard, rain and standing change; reduced motion: static card; sound: one low note, opt-in.
- **Standing recovers** (level 2): the standing number steps up once and the band word changes; reduced motion: final value; sound: none.
- **Containment completes** (level 2, only once real): the sketch redraws with the berm and the path caption changes; reduced motion: static sketch; sound: a short gravel scrape, opt-in.
- **Heavy rain on the ditch watch** (level 1): the rain line updates with the mm and the days ago; reduced motion: same; sound: rain bed, opt-in.

## Open questions

- Is the routed share best taught with the sketch, the number, or both?
- How should standing recover after a complaint - time, apology, or fixing the yard?
- When a yard is partially contained, what is the honest way to show the remaining risk?
- Should the interim Ditch watch live on the Water desk or beside the Neighbours standing, where the consequence lands?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Ditch watch shows ditch identity, last rain and complaint standing before any containment decision exists.
- [ ] Where containment is fixed at the only live caller, the UI does not promise that containment changes the Night routing, and says what the player can actually change.
- [ ] The routed share, when shown, is labelled a model estimate with its inputs, and forecast rain is a band, not a point.
- [ ] A complaint names the yard, the rain and the share at the time, and links to the enabling action.
- [ ] The setback label distinguishes yard-runoff from manure-application rules.
- [ ] Containment and stack moves end in a receipt with the state after, cost posted, hours used and the share the next rain routes; "Do another" keeps the yard selected.
- [ ] The containment dialog shows cost, crew hours, current share against the estimated share after as a range, and the standing at risk before the order can be placed.
- [ ] Yard, stack and ditch are pickers with readable labels; no raw ditch id is typed and the setback distance sits beside each destination.
- [ ] An unavailable containment action stays visible with its reason, never a disabled button with an invisible cause.
- [ ] The page at 360 px has no horizontal overflow, the dialog is axe serious/critical clean, and Escape closes it with focus returned to the Yard card.

## Core dependencies (out of scope)

- The conveyance share, sediment loss and contamination trigger are engine calibration (`tile-drainage.ts:686-708`); the UI displays them.
- The Night drainage pass and whether yard containment is an input or hardcoded at the caller are engine behaviour (`automation.ts:287-404`, `engine/index.ts:2372-2378`); the UI can only show what the engine actually consumes.
- A persisted yard and containment state, plus the crew-hours and cash cost of a containment order, are engine and catalog work.
- Manure setbacks, complaint posting and community standing are engine authority (`community.ts:650-678,1075-1082`); where a derived value is not published, the UI keeps an honest unavailable state.
