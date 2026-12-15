# Forage harvest and storage - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/07-forage-harvest-and-storage.md`. Focus: the Guided Farm experience of cutting, raking and baling feed in a short window - and of wet bales, rain damage and a herd that runs short.

## Player fantasy

You are feeding animals through the winter, and the field decides whether that is easy or hard. You want to feel the rhythm of a forage season - mow, rake, bale, store - and the real tension of a rain cloud on a window, a bale that is too wet to store, and a pile that heats in the barn. The reward is a full hay mow and a herd that never goes short; the lesson is that a missed cut window is paid for in purchased feed.

## Goals

- **See the baseline**: `baler_hay_equipment`, `forage_cutter`, `roller` and `mulcher` condition, hours, service, calibration, tractor pairing, field crop and moisture, cut window, forage lots and storage capacity, herd feed cover days.
- **Name the limit**: 75 hp for all four implements, 1.5 m baler, 4.6 m cutter at 5.5 ac/h, 6.1 m roller, 4.6 m mulcher at 8 ac/h, and the crop scopes `alfalfa` and `cover_mix`.
- **Feel the first effect**: a wet bale blocked from storage, a rain-damaged grade, a cover that was not terminated, a broken knotter.
- **Watch it compound**: wither, rain grade loss, heating and combustion loss, monthly storage rot, feed-quality decline, wear and fuel.
- **See the spread**: a failed cut window starves the herd, which forces purchased feed; a heated bale threatens the whole barn; failed cover termination escapes weeds into next season.
- **Find it after the year boundary**: lot moisture and grade, combustion and rot loss, cover and weed legacy, repair debt.
- **Act on the first warning**: cut window closing, moisture above the severe threshold, combustion risk, storage full, feed cover low, breakdown - cause, ids, deadline, action.
- **Recover at a real cost**: re-cut, re-rake, re-bale, dry or move to better storage, test the lot, supplement feed, repair, hire a replacement - once and bounded.
- **Face the buyer**: mouldy or heated forage is refused for feed and at market; a damaged implement sells low.
- **Reconcile**: lot kg, testing, fuel, repair, supplemental feed, cash and NAV once.

## Where it appears

- **Guided Farm:** the Equipment desk forage tiles, the forage planner (field, operation, implement), the cut-window strip, the bale moisture card, the forage lot list with grade and storage, the herd feed cover card, and the storage combustion risk card.
- **Manual:** the forage and machinery tool groups - implement picker, field picker, bale and lot pickers.
- **AI cockpit:** the job view with the forage call, lot kg and grade deltas, and any refused bale or scope with its code.

## Core loop

1. **Notice** the forage card: crop stage, moisture, window days left, rain forecast, implement readiness, storage space, feed cover days.
2. **Choose** the operation - mow, rake, bale, mulch, roll - and the field.
3. **Confirm** with acres, expected bales or kg, moisture estimate, storage destination and fuel.
4. **See** the lot appear with moisture and grade, the storage fill, the feed cover update and the journal line.
5. **Check the barn**: test a lot, move it, dry it, or supplement feed if the pile is heating.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Mow forage | Forage planner | Field, cutter | Opens the cut window and sets the windrow |
| Rake | Forage planner | Field, cutter | Prepares the windrow for baling |
| Bale | Forage planner | Field, baler | Creates bales with moisture and grade |
| Mulch | Forage planner | Field, mulcher | Handles residue or terminates cover |
| Roll | Forage planner | Field, roller | Firms seedbed; compaction if too wet |
| Store bales | Storage desk | Lot, storage kind | Fills capacity; refuses wrong kind or full storage |
| Test lot | Forage lot card | Lot | Reports moisture or quality; posts the fee and turnaround |
| Dry or move | Storage desk | Lot, destination | Lowers heating risk at a cost |
| Feed forage | Herd desk | Lot, herd | Uses feed; lowers cover days |
| Repair implement | Repair shop | Implement, parts | Posts downtime and cost |

- **Control specificity:** field, implement and storage are pickers (the field shows crop stage and moisture, the implement its condition and tractor pairing, the storage its free capacity), and the operation is a select of what the field currently allows.
- **Bounds, units and defaults:** acres is bounded to the field and defaulted to its full size; the bale or kg output is a read-only derived figure with its unit; storage kind is preselected to the one with room, and a full structure is shown as such before the choice is made.

## Screens and panels

- **Forage tiles:** condition, hours, service, calibration chip, tractor pairing.
- **Cut-window strip:** optimal, late and rain-risk bands with today marked, and the crop stage.
- **Moisture card:** the bale moisture estimate, the severe threshold, and a plain verdict - "safe to store" or "will heat".
- **Forage lot list:** kg, moisture, grade, storage kind, days stored, combustion risk band, blocked-sale reason.
- **Herd feed cover card:** days of feed on hand against the herd, and the purchased-feed fallback with cost.
- **Storage risk card:** per structure, lots inside, highest risk, and the isolation option.
- **Empty state:** "No forage equipment yet. Buy a baler and a mower from the Shop; you will need a forage field and storage."

## Feedback and consequences

- **Before commitment:** acres, expected bales or kg, moisture estimate, fuel, storage space and the rain risk - estimates labelled.
- **After commitment:** settled lot kg, moisture, grade, storage delta, feed cover delta, journal line.
- **Warnings:** window closing, rain imminent, moisture above severe threshold, combustion risk, storage full, feed cover below a week, implement broken, cover not terminated.
- **Never hidden:** that a wet bale is blocked rather than merely risky, that rot continues in storage, or that grade was lost to rain and cannot be re-earned by drying.
- **Deal before commitment:** the bale dialog shows acres, expected bales, the moisture estimate against the severe threshold, fuel, the round cost and cash before → after in one block before Confirm; an unknown value says "not published", never 0.
- **In-dialog receipt:** the bale, store and test dialogs keep a receipt - settled kg, bales, moisture, grade, storage destination and the feed-cover delta - with "Do another" until dismissed.

## Progression and unlocks

- **New player:** mow, rake and bale one field; store dry; feed the herd.
- **Mid game:** rain damage, wet bales and combustion, testing, cover termination with the mulcher.
- **Later:** multi-season weed legacy, co-storage contagion, custom hire, auction.

## Failure and recovery

- "These bales are above 25% moisture. They are blocked from storage until dried." -> Dry or move to a ventilated spot.
- "Rain fell on the windrow. Grade dropped and cannot be restored."
- "The cover was not terminated. Weeds will carry into next season." -> Mulch or roll next season; the legacy stays.
- "Storage is full. Bales are in the field and open to the weather." -> Make space, sell, or use another structure.
- "A bale is heating in the barn. Fire risk is rising." -> Isolate, cool, or remove.
- "The herd has 3 days of forage left. Purchased feed costs X per day." -> Buy feed, cut more, or reduce the herd.
- "The baler's knotter broke. Repair needs a part in 7 days." -> Repair, or hire a replacement within the window.
- Every refusal keeps the lot and storage selected and names the next valid action.

## Workers and automation

- Crew bindings show who is on mowing, raking and baling; a tired operator is a visible risk.
- Custom baling or mowing is a dated booking with a rate, shown beside the owned implement option.
- The plan queue can stage: mow -> rake -> bale -> store -> test.

## Accessibility and comfort

- Keyboard path: forage card -> planner -> operation -> field -> confirm.
- Moisture, combustion and blocked states are icon plus text with numbers.
- kg, bales, acres, moisture in %, temperature in °C.
- Reduced motion: the bale counter settles instantly; no flicker on a combustion warning.
- Wither, severe moisture, combustion, co-storage and cover termination have plain-language tooltips.
- The forage planner and moisture card fit 360 px with no horizontal overflow; the operation picker and Confirm are 44 px targets; axe reports no serious or critical violations in the bale dialog.
- The moisture verdict's accessible name carries its words and numbers ("21 percent - will heat") rather than a red icon alone.

## Player mental model and learnability

- **Prerequisites:** forage must be dry enough to store; animals eat it through the winter; rain damages quality; some residue should be left or removed for the next crop.
- **Likely misconception:** "if it is baled, it is stored." The moisture card must show that a wet bale is blocked and dangerous, not just lower quality.
- **First success:** putting a dry, well-graded lot in the barn and watching feed cover days rise.
- **Teaching order:** mow and window -> moisture and baling -> storage and rot -> feed cover -> rain and grade -> cover termination -> combustion.
- **Safe practice:** practice mode; lots can be tested before feeding; storage moves are reversible before combustion.

## Usability risks

- **A wet bale is stored because the barn had space** - prevention: the moisture verdict blocks the store action and explains why; recovery: dry or ventilate.
- **Feed cover runs out with no early signal** - prevention: the herd card shows days of cover and the purchased-feed cost from day one; recovery: buy feed or cut more.
- **Rain damage is blamed on the bale rather than the window** - prevention: the lot card records the weather during the window; recovery: the history tab shows the cause.
- **A combustion warning is ignored as a colour** - prevention: the card says "heating - move this lot" with the action; recovery: isolate and cool.
- **The storage picker offers a full or wrong-kind structure and the bale is refused after the trip** - prevention: full or wrong-kind storage is disabled with the reason in text ("full - 0 kg free") beside a move-to option; recovery: the refusal keeps the lot selected and names the nearest structure with room.
- **The moisture estimate is taken as the settled grade** - prevention: the bale moisture is labelled an estimate until tested; recovery: the test receipt shows the measured value and any block it triggers.

## Emotional experience and pacing

- **Before:** a calm, busy window with an eye on the sky.
- **During:** rhythmic satisfaction in mowing, raking and baling; a held breath when the bales come out wet.
- **After:** contentment with a full mow, or the practical worry of a heating pile.
- **Peak and ending:** the peak is a barn full of dry hay before the rain; the ending is winter feed cover. Remove panic: a wet bale should feel like a problem to solve, not a failure.

## Juice and feedback moments

- **Baling completes** (level 2): bales appear in the field and the lot counter ticks up; reduced motion: final count; sound: a soft baler thump, opt-in.
- **Barn filled with dry hay** (level 3): the storage card fills and the feed cover rises to settled days; reduced motion: final card; sound: a warm rustle, opt-in.
- **Combustion warning** (level 3): the storage card holds amber with the lot ids and the move action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should bale moisture be visible at baling or only after a test?
- How much of the multi-season weed legacy should be shown before it shows up?
- Should the herd's feed cover be a hard gate or a soft warning with purchased feed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A bale above the severe moisture threshold is blocked from storage with the reason and the next action.
- [ ] Rain damage is visible on the lot and cannot be restored.
- [ ] Feed cover days and the purchased-feed fallback are visible before the herd runs short.
- [ ] Combustion risk and co-storage spread are shown per structure with an isolation action.
- [ ] Failed cover termination is recorded and persists into the next season.
- [ ] Lot kg, testing, repair and feed reconcile once in the ledger.
- [ ] No raw lot id, tool name or JSON appears on a player surface; a lot is named by crop, moisture and grade with its id only in a disclosure.
- [ ] Acres, moisture and storage choices are bounded, unit-labelled and defaulted; a missing figure reads "not published", not 0.
- [ ] The bale dialog shows the deal (expected bales, moisture against the threshold, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".
- [ ] The bale dialog is 360 px overflow-free and axe serious/critical clean, and the moisture verdict reads without colour.

## Core dependencies (out of scope)

- Moisture, heating, combustion, rot, feed quality and cover termination are engine models; the UI displays them.
- Forage price factors, testing cost and turnaround, storage capacity and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
