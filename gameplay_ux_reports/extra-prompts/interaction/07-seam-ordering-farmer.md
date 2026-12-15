# What the day produces before it spends - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/07-seam-ordering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field environment board shows trafficability with its reason and units, and the Night recap names a fixed close order, but there is no per-value "as of" stamp, no tick timeline or Day order readout, no before/after chips and no replay stamp in the game.

## What the prompt asks for

- **Canonical order:** the farm's systems always run in one fixed order, producers ahead of consumers.
- **Same-tick freshness:** the scheduler decides on the field state produced in that same tick, not the previous one.
- **Visible cross-system state:** trafficability and readiness are shown before and after a tick.
- **Deterministic replay:** the same seed and choices reproduce the day, so a surprise can be explained.
- **Honest holds:** an order paused for trafficability says so, with the enabling action.
- **No silent drift:** a divergent system set stops the run loudly instead of producing an incomparable season.
- **Field conditions card:** per-field trafficability, moisture band, frost and readiness with an "as of" stamp.
- **Tick timeline:** systems in order, producers left of consumers, with a link when the scheduler read a value written this tick.
- **Hold explanation:** the gate, the enabling action and the system that last wrote the value.
- **Replay stamp:** seed, ruleset and a short fingerprint with "Same seed, same day" wording.
- **Day order readout:** a collapsed Manual list of the systems that ran and what each read and wrote.
- **Before/after chips:** the order outcome keeps the condition read, dispatched or held, and the before -> after chips.
- **Estimates vs settled:** a forecast for the next phase is never dressed as this tick's settled value.
- **Accessibility:** condition chips use text plus icon plus pattern, the timeline has a numbered-list form, values carry units and a fixed precision.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field conditions with trafficability | partial | partial | partial | `field-desk.tsx:1197-1319`; text badge at `1222-1230`, soil-water gauge in mm at `1232-1255`, reason at `1295-1299` |
| "As of" stamp per condition | no | no | no | No timestamp on any field value; only the context-wide `builtAt` freshness line in `farm-desk.tsx:180-193` from `protocol.ts:4170-4171` |
| Moisture band and frost | partial | partial | partial | Soil water against capacity/wilting point (`field-desk.tsx:1232-1255`); frost pocket is an offset in the microclimate line (`1284-1294`), not a frost state |
| Tick timeline in order | no | no | no | No ordered system strip anywhere; Night recap lists only four close steps (`day-recap-dialog.tsx:141-179`) |
| Producer -> consumer link | no | no | no | No read/write trace is projected; the scheduler gate reads `field.trafficable` (`scheduler/index.ts:628-633`) |
| Hold reason with enabling action | partial | partial | partial | Paused orders carry a reason (`scheduler/index.ts:1009-1017`; `day-recap-dialog.tsx:206-217`); no enabling action or last writer |
| Before/after chips | no | no | no | The board is a single snapshot (`field-desk.tsx:1197-1319`) |
| Replay stamp in the season summary | no | no | no | Replay is an evidence tab in `RunDetail.tsx:115, 307-350`; the game HUD never shows the seed (`protocol.ts:981-982` publishes it) |
| Day order readout | no | no | no | No component lists systems in order with read/write notes; `get_field_status` is a reader only (`action-catalog.ts:314-320`) |
| Order outcome receipt | partial | partial | partial | Night recap lists completed, failed, paused and due items with reasons (`day-recap-dialog.tsx:180-243`) |
| Estimates labelled | partial | partial | partial | Season rain says "estimate against a regional average, not a forecast" (`field-desk.tsx:1269-1283`); moisture and spray values carry no estimate/settled tag |
| Accessibility of conditions | partial | partial | partial | Text plus units, but no pattern encoding and no numbered-list alternative because no timeline exists |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- No per-value "as of" stamp: the board shows a condition without saying which tick or phase produced it (`field-desk.tsx:1217-1316`), while the engine updates trafficability in the agronomy pass (`agronomy.ts:1476, 1570`).
- No tick timeline or ordered system list for the sixteen systems (`tick.ts:33-50`); the Night recap's four close steps are a different, narrower list (`day-recap-dialog.tsx:33-69`).
- The Night recap shows raw tool names in code chips (`day-recap-dialog.tsx:167-171`) and a footer that describes the close as "labour, then performance, then finance" (`175-178`) - not the player's words for the day's systems.
- No before/after comparison across a phase, so a mid-day change is invisible.
- A hold names a reason but not the enabling action or the system that wrote the value; the field reason line is engine prose (`field-desk.tsx:1295-1299`).
- The field board silently slices to six fields (`field-desk.tsx:1199`) and renders nothing when empty (`1200`), so conditions disappear without explanation on larger farms.
- No replay identity in the game: the seed is in `SessionView` (`protocol.ts:981-982`) but only PlayScreen shows it, and only when the seed preference is on (`PlayScreen.tsx:458-460`).
- The canonical-order mismatch throws a `TypeError` in the engine (`tick.ts:137-140, 156-159`), but the dashboard only has the generic error state - no "this run stopped and cannot be compared" explanation.
- Trafficability appears in three shapes - field badge, crop chip (`crop-plan.ts:99-109`) and plan warning (`season-plan.ts:209-210`) - with no shared timestamp or source link, which is exactly the trust risk the prompt names.

## Proposed UX

- **Field conditions card** (Crops desk, per field, all fields with a "show more" instead of a silent six): chips for Trafficable / Marginal / Not trafficable, moisture band with mm, frost, and readiness, each with "as of afternoon, day 12". A chip opens a small detail: the reason, the enabling action ("wait for dry ground", "open the water outlet"), and the last writer in player words ("the soil pass updated this at afternoon").
- **Tick ribbon for the phase**, collapsed by default: ordered chips for the systems that ran (weather -> crew planning -> soil and crops -> ...), with a static line from a producer to the scheduler when the scheduler read a value written this tick, labelled "read this tick".
- **Hold explanation card:** "Held: field F-12 is not trafficable. It clears when soil moisture drops below 32 mm. The soil pass updated this at afternoon." with a weather link and a Refresh preview action.
- **Order outcome receipt** stays with the order: the condition read with its "as of" stamp, dispatched or held with the reason, and before -> after chips.
- **Replay stamp on the season summary:** seed when visible, ruleset, a short fingerprint and "Same seed, same day"; a compare action opens the existing replay panel.
- **Day order details in Manual:** a numbered list of the systems that ran, each with what it read and wrote in plain words, collapsed until the player asks "why did that happen?".
- **System-set mismatch:** a run-integrity banner - "This run stopped because its systems changed. The season cannot be compared." - with a report action instead of a bare error.
- **Empty state:** "No fields yet. Buy or lease land to see field conditions."

## Data and server needs

- `builtAt` already exists (`protocol.ts:4170-4171`), so an "as of" line per board is cheap; a per-value `asOfTick`/`asOfPhase` and `lastWrittenBy` need the engine to publish them (today only the value is projected from `agronomy.ts:1476, 1570`).
- A tick-system trace (system, order, keys read and written) is not in the observation; the engine has the canonical order (`tick.ts:33-50`) but publishes no trace - this is the expensive part.
- Hold enabling action: the scheduler pauses with a reason (`scheduler/index.ts:1009-1017`), but `WorkOrderView` carries no enabling tool for it; that needs a projection field.
- Replay identity: the run-detail manifest shows `catalogHash` and `stateHash`, but the game session view carries only `seed` and `rulesetId`; a short fingerprint needs one protocol field.
- A `get_day_order` reader (or an observation slice) would let Manual show the ordered list without inventing it client-side.
- The system-mismatch error should map to a named code in `language.ts` so the game can render the plain explanation.

## Accessibility

- Condition chips use text plus icon plus pattern, never colour alone; "not trafficable" stays a word beside the destructive tone (`field-desk.tsx:1222-1230` today relies on the word, which is the right start).
- The tick timeline is also a numbered list with the same information, and at 360 px the numbered list is the default with no horizontal overflow.
- Every value carries a unit (mm, %, days) and a fixed precision; estimates are tagged and settled values are not.
- Timeline entries are focusable, expand to the hold explanation, and closing it returns focus to the entry that opened it.
- Reduced motion: no sweeping arrow; the producer link is a static line.
- 44 px targets for chips and timeline entries; axe reports no serious or critical issues on the Crops desk and the Day order readout.

## Player mental model and learnability

- **Prerequisites:** the player knows weather and soil affect field work, and that orders can wait.
- **Likely misconception:** the farm decides once at the start of the day and never updates. The before/after chips and the "updated at afternoon" note must show intra-day change.
- **First success:** a held order becomes dispatchable after a dry afternoon in the same day.
- **Teaching order:** field conditions -> hold reason -> tick timeline -> replay.
- **Safe practice:** Practice mode on a small field where a hold costs time, not money.

## Usability risks

- **Stale state looks fresh** - prevention: an "as of" stamp on every condition and a fresh/stale word; recovery: a refresh action.
- **The hold message blames the weather when the cause is soil** - prevention: name the gate and the system that wrote the value; recovery: the Day order readout.
- **Replay is trusted blindly** - prevention: the stamp shows the seed and a fingerprint; recovery: a diff card when it differs.
- **Trust risk: two screens show different trafficability for the same moment** - prevention: one engine value with its timestamp everywhere; recovery: a link that shows both come from the same source.
- **A missing moisture reading is read as dry** - prevention: "not reported" blocks trafficability claims instead of defaulting to passable; recovery: refresh and the weather link.
- **A next-phase forecast is read as this tick's value** - prevention: an estimate tag on forecasts; recovery: the settled value after the tick.

## Emotional experience and pacing

- **Before:** planning calm with a little weather uncertainty.
- **During:** the satisfaction of watching the farm's reasoning line up with reality.
- **After:** confidence - "the game knew, and it told me".
- **Peak and ending:** the peak is a wet morning that turns into a working afternoon with the reason visible; the ending is a replay that matches exactly. Remove the feeling that the farm acts on stale information.

## Juice and feedback moments

- **Producer-to-consumer link** (level 1): one static line from the soil pass to the crew-planning entry with "read this tick"; reduced motion: same static line; sound: none.
- **Hold clears** (level 2): the field chip flips from not trafficable to trafficable and the queued order advances; reduced motion: instant flip with an outline; sound: soft click, opt-in.
- **Replay matches** (level 3): the replay stamp settles with "identical" beside the recorded fingerprint; reduced motion: static stamp; sound: quiet confirmation, opt-in.

## Open questions

- How much of the system order should a student ever see - names, or just "the farm updates the ground before it plans the crew"?
- Is trafficability the best teaching case, or would a simpler same-tick dependency (daylight before dispatch) be clearer first?
- Should replay comparison be a guided lesson or an expert tool?

## Acceptance criteria

- [ ] A student can explain a held order without reading JSON or a tool name.
- [ ] Field conditions shown to the player are the same values the scheduler reads in that tick, and both carry the same "as of" stamp.
- [ ] A held order states its gate, the enabling action and the system that last wrote the value.
- [ ] Replaying the same seed and choices produces an identical day summary, and a mismatch is reported as a finding.
- [ ] The player can see, without jargon, that the ground is updated before the crew is planned.
- [ ] The order outcome is a receipt: condition read with its stamp, before -> after chips, and dispatched or held with the reason.
- [ ] Every condition value is unit-labelled, marked estimate or settled, and an unreported value says so instead of reading as dry.
- [ ] All fields with conditions are reachable (no silent six-field cut) and the empty state teaches the next step.
- [ ] The tick timeline is available as a numbered list at 360 px with no horizontal overflow; entries are 44 px and axe is clean for serious/critical issues.
- [ ] A test names the seam: with a mid-tick moisture update the scheduler reads the value written in the same tick, and a stale read fails the test.

## Core dependencies (out of scope)

- The canonical system order and its validation are engine-owned (`tick.ts:33-50, 127-162`); the UI displays the order and never reorders systems.
- Trafficability and field readiness are engine state (`agronomy.ts:1476, 1570`); the UI shows them with the tick they belong to.
- Determinism and replay identity are engine guarantees; the UI only presents the stamp and diff.
- A per-system read/write trace and a per-value writer are not published today; until they are, the timeline stays an honest "not published" instead of a UI guess.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
