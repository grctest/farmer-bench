# Forage harvest and storage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/07-forage-harvest-and-storage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk still has a genuinely good forage planner with a cut-window line, curing windrows, moisture-versus-safe-band gauges and graded lots with heating and combustion badges, and the herd page now states plainly when cover days are not published. But there is no bale deal preview, no moisture verdict that blocks storage, no herd feed-cover card beside it, no storage picker and no test, move or isolate actions.

## Since the last report

Previous findings re-checked statically against the current tree; no tests were run this pass.

- **Fixed** - none of the previous report's gaps is closed end to end.
- **Partly fixed** - herd cover: `coverDaysRemaining` renders as a "Forage cover" row with tone bands on the herd page (`animals-desk.tsx:1795-1802`), and the Reserves section now states "Days of cover: no daily herd consumption is published beside the reserve" instead of implying a number (`animals-desk.tsx:2599-2602`). The purchased-feed fallback with its daily cost is still absent.
- **Partly fixed** - test lot: a curated "Sample a lot" action now exists (`action-catalog.ts:914-920`), but it is the specialty identity sample (`markets-specialty.ts:618-674`), not a forage moisture/quality test, and it does not appear in the forage planner.
- **Remains** - no bale deal block (`action-dialog.tsx:752-785` is the generic deal); no moisture verdict or blocked-from-storage reason (`equipment-desk.tsx:2783-2792`); no storage picker or capacity (`protocol.ts:3642-3654`); the cut window is one sentence (`protocol.ts:3356-3359`); rain damage has no history or "cannot be restored" statement (`equipment-desk.tsx:2759-2766`); combustion is a badge with no per-structure grouping or isolation (`:2865-2870`); cover termination has no weed-legacy readout (`crop-operations.ts:2103`); feed cover is not beside the forage work (`animals-desk.tsx:1795-1802`).
- **Remains** - the previous pass's raw-id finding: the forage lot row leads with the mono lot id (`equipment-desk.tsx:2858`), matching "a forage lot leads with its raw mono lot id".
- **Remains** - the previous pass's axe failure on the bale dialog (`color-contrast` at 360 px) is not re-tested; the moisture gauge still encodes its band in tone (`equipment-desk.tsx:2783-2792`).
- **Newly found** - the windrow row leads with the raw field id (`equipment-desk.tsx:2750`), and the raw field id is the only identity on the row.
- **Newly found** - `ForageLotView` carries two ids, `lotId` and `inventoryLotId` (`protocol.ts:3643-3644`), with no visible mapping; only `lotId` is shown (`equipment-desk.tsx:2858`).
- **Newly found** - the early-cut premium and rain haircut are shown as explicit multipliers with "Multipliers are estimates, not a settlement" (`equipment-desk.tsx:2834-2841`) - a trust pattern worth keeping when the bale deal is built.

## What the prompt asks for

- Forage tiles for `baler_hay_equipment`, `forage_cutter`, `roller` and `mulcher`: condition, hours, service, calibration, tractor pairing.
- The limits named: 75 hp, 1.5 m baler, 4.6 m cutter at 5.5 ac/h, 6.1 m roller, 4.6 m mulcher at 8 ac/h, and the `alfalfa` / `cover_mix` scopes.
- First effects: a wet bale blocked from storage, a rain-damaged grade, an unterminated cover, a broken knotter.
- Compounding: wither, rain grade loss, heating and combustion loss, monthly rot, feed-quality decline, wear and fuel.
- The spread: a failed cut window starving the herd into purchased feed; a heated bale threatening the barn; weeds escaping into next season.
- At the year boundary: lot moisture and grade, combustion and rot loss, cover and weed legacy, repair debt.
- First warnings: window closing, moisture above the severe threshold, combustion risk, storage full, feed cover low, breakdown - cause, ids, deadline, action.
- Recovery at a real cost: re-cut, re-rake, re-bale, dry or move, test, supplement feed, repair, hire - once and bounded.
- A buyer view: mouldy or heated forage refused for feed and at market; a damaged implement sells low.
- Mow, rake, bale, mulch and roll actions with pickers and bounded defaults; store, test, dry/move, feed and repair actions.
- A moisture card with the severe threshold and a plain verdict ("safe to store" / "will heat").
- A herd feed-cover card with days on hand and the purchased-feed fallback.
- A storage risk card per structure with lots inside, highest risk and an isolation option.
- A deal block before Confirm, an in-dialog receipt with "Do another", and accessibility: keyboard path, icon-plus-text, kg/bales/acres/%, reduced motion, tooltips, 360 px fit.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage tiles with condition and service | partial | partial | no | Generic `MachineRow` condition and Down badge `equipment-desk.tsx:247-290`; machine dossier service and calibration `:1465-1748` |
| Mow / rake / bale actions | yes | yes | partial | Buttons from `action-catalog.ts:282-316` at `equipment-desk.tsx:2705-2727`; per-windrow Rake and Bale `:2800-2829` |
| Cut-window strip | partial | partial | no | One sentence, open or closed, from `forageCutWindow` `equipment-desk.tsx:2728-2737`; `protocol.ts:3356-3359` has only `canCut` and `detail`; no bands or today marker |
| Moisture card with severe threshold and verdict | partial | partial | no | Windrow moisture gauge against `safeMoistureMaxPct` `equipment-desk.tsx:2783-2792` plus `moistureBandReason`/`cureAdvice` `:2794-2799`; no "safe to store / will heat" verdict on the lot |
| Forage lot list with grade and storage | partial | partial | partial | Lot rows with kg, moisture, quality, heating and combustion badges, unsaleable `equipment-desk.tsx:2845-2881`; `ForageLotView` `protocol.ts:3642-3654` has no grade, storage or days stored |
| Herd feed-cover card | partial | partial | no | `coverDaysRemaining` row `animals-desk.tsx:1795-1802`; reserves meters `herd-plan.ts:494-533`; explicit "Days of cover" not-published `animals-desk.tsx:2599-2602`; no purchased-feed fallback |
| Storage risk per structure with isolation | partial | partial | no | Storage risk table `storage-desk.tsx:811-885`; forage lots are a separate Equipment slice, not grouped by structure |
| Test lot | partial | partial | no | `sample-lot` specialty action `action-catalog.ts:914-920`; no forage test in the planner |
| Dry or move a lot | partial | partial | no | `move` is a storage option `action-fields.ts:197`; no forage-specific dry or ventilate action |
| Store bales with a capacity picker | no | partial | no | No storage step in the planner; `store-grain` `action-catalog.ts:748-753` does not target forage |
| Feed forage to a herd | partial | partial | no | `feed` action `action-catalog.ts:392`; herd feed reserve meters; no link from a forage lot |
| Sell forage | yes | yes | partial | `sell-forage` `action-catalog.ts:1319` |
| Rain damage visible and permanent | partial | partial | no | `rainHits` badge and `rainRiskDays` `equipment-desk.tsx:2759-2766`; no history or "cannot be restored" statement |
| Combustion warning with an action | partial | partial | no | Risk badges `equipment-desk.tsx:2865-2870`; no lot ids, move action or isolation |

## Gaps

- The bale action opens a generic form. There is no deal block with acres, expected bales, moisture against the severe threshold, fuel, round cost and cash before -> after, and no receipt with settled kg, bales, moisture, grade and feed-cover delta.
- The moisture verdict is only a gauge tone (`equipment-desk.tsx:2783-2792`); the lot list shows no "blocked from storage - will heat" reason even though the engine blocks wet bales.
- No storage step or capacity picker in the bale flow: `ForageLotView` has no `storageStructureId` (`protocol.ts:3642-3654`), so the player cannot see where a bale will go or whether the barn is full before baling.
- The cut window is one line (`equipment-desk.tsx:2728-2737`), not the optimal / late / rain-risk bands with today marked, even though the windrow row already carries `rainRiskDays` and `horizonDays` (`protocol.ts:3674-3675`).
- Rain damage has no memory: `rainHits` is a badge (`equipment-desk.tsx:2759-2761`) with no history explaining that the grade loss came from the window and cannot be re-earned by drying.
- There is no forage test-lot action in the planner, so the estimated moisture can never be replaced by a measured value in the UI.
- Combustion risk is a badge without an isolation action, a per-structure grouping or the affected lot ids (`equipment-desk.tsx:2865-2870`).
- Feed cover is buried in the Herd page (`animals-desk.tsx:1795-1802`), not beside the forage work that changes it, and the purchased-feed fallback with its cost is not shown.
- Cover termination through the mulcher is not linked to a weed-legacy readout: `mulch` is an engine operation (`crop-operations.ts:1658`, `:2103`; `scheduler/work-orders.ts:82`) with no curated action in `action-catalog.ts`, so the prompt's consequence cannot be seen.
- The `ForageLotView` projection omits grade, storage kind, days stored and a blocked-sale reason (`protocol.ts:3642-3654`), so the lot list is thinner than the engine's lot.
- The forage lot and windrow rows lead with raw ids (`equipment-desk.tsx:2750`, `:2858`) instead of crop, moisture and grade with the id in a disclosure.

## Proposed UX

- **Forage desk card** at the top of the Equipment desk: cut-window strip with Optimal / Late / Rain-risk bands and a today marker, the rain forecast, and one primary verb ("Mow alfalfa on Field 3").
- **Windrow card**: field, crop, moisture gauge against the safe band, quality, curing days, rain hits, cure advice, and one button that changes with state - Rake, Bale, or "Wait ~2 d (est.)".
- **Bale dialog deal block**: acres defaulted to the field, expected bales and kg (derived, read-only), moisture estimate labelled, the severe threshold, a plain verdict ("safe to store" or "will heat - blocked"), fuel, round cost and cash before -> after.
- **Storage picker** inside the bale dialog: structures with free kg, wrong-kind or full structures disabled with the reason in text ("full - 0 kg free") and a move-to suggestion.
- **Lot receipt** after baling: settled kg, bales, moisture, grade, storage destination, feed-cover delta, and "Do another".
- **Forage lot card**: kg, moisture, grade, storage, days stored, combustion band with the lot id, blocked-sale reason, and actions Test, Move, Dry, Sell, Feed.
- **Herd feed-cover card** beside the forage work: days of feed on hand against the herd, a one-week warning line, and the purchased-feed fallback with its daily cost.
- **Combustion card** per structure: lots inside, highest risk, and an Isolate action; the card is amber with words, not a flame icon alone.
- **Primary flow**: notice the window -> mow -> watch the windrow cure -> bale when the moisture band is safe -> store where there is room -> see feed cover rise -> test or move if the barn heats.
- **Progressive disclosure**: the planner shows the window and one windrow list; lot detail opens on demand; the test and move dialogs are one field each.

## Data and server needs

- Add `grade`, `storageStructureId`, `daysStored`, `blockedSaleReason` and `combustionBand` words to `ForageLotView` (`protocol.ts:3642-3654`).
- Expose the bale window bands (optimal/late/rain) and the severe moisture threshold as typed fields on the cut-window projection (`protocol.ts:3356-3359`); the windrow already carries `safeMoistureMaxPct` and `targetMoisturePct` (`protocol.ts:3667-3669`).
- Surface the storage structures' forage capacity in the bale flow, reusing `StorageStructureView` (`protocol.ts:1531-1548`).
- Add feed cover days and the purchased-feed fallback cost as a typed herd or forage slice; `coverDaysRemaining` exists on the herd row (`herd-plan.ts:62`).
- Add a forage test-lot engine action with fee and turnaround, or state "testing not published" instead of implying a measurement.
- Carry a bale receipt identity so the settled kg, bales, moisture and grade can post once.
- Publish weed-legacy state after cover termination (`crop-operations.ts:2103`), or mark it "not published" on the mulch receipt.

## Accessibility

- Keyboard path: forage card -> planner -> operation -> field -> confirm -> receipt; per-windrow Rake and Bale are in the same tab order as the card.
- Moisture, combustion and blocked states are icon plus text with numbers ("21% - will heat", "combustion risk 12%").
- kg, bales, acres, moisture %, temperature C and money with tabular figures.
- Reduced motion: the bale counter settles instantly; a combustion warning does not flicker (`juice.ts:11-16`, `:30-32`).
- Tooltips for wither, severe moisture, combustion, co-storage and cover termination from `glossary.ts` where the terms exist; otherwise the card explains in one line.
- The forage planner and moisture card fit 360 px with no horizontal overflow; the operation picker and Confirm are 44 px targets.
- The moisture verdict's accessible name carries its words and numbers, never a red icon alone - the previous pass's `color-contrast` failure on the bale dialog is consistent with the gauge tone treatment.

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
- **The storage picker offers a full or wrong-kind structure and the bale is refused after the trip** - prevention: full or wrong-kind storage is disabled with the reason in text beside a move-to option; recovery: the refusal keeps the lot selected and names the nearest structure with room.
- **The moisture estimate is taken as the settled grade** - prevention: bale moisture is labelled an estimate until tested; recovery: the test receipt shows the measured value and any block it triggers.

## Emotional experience and pacing

- **Before:** a calm, busy window with an eye on the sky.
- **During:** rhythmic satisfaction in mowing, raking and baling; a held breath when the bales come out wet.
- **After:** contentment with a full mow, or the practical worry of a heating pile.
- **Peak and ending:** the peak is a barn full of dry hay before the rain; the ending is winter feed cover. Remove panic: a wet bale should feel like a problem to solve, not a failure.

## Juice and feedback moments

- **Baling completes** (level 2): bales appear in the field and the lot counter ticks up; reduced motion: final count; sound: a soft baler thump, opt-in.
- **Barn filled with dry hay** (level 3): the storage card fills and feed cover rises to settled days; reduced motion: final card; sound: a warm rustle, opt-in.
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
- [ ] The bale dialog shows the deal (expected bales, moisture against the threshold, fuel, cash before -> after) before Confirm and ends in a receipt with "Do another".
- [ ] The bale dialog is 360 px overflow-free and axe serious/critical clean, and the moisture verdict reads without colour.

## Core dependencies (out of scope)

- Moisture, heating, combustion, rot, feed quality and cover termination are engine models; the UI displays them (`crop-operations.ts:2103`, `scheduler/work-orders.ts:82`).
- Forage price factors, testing cost and turnaround, storage capacity and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
