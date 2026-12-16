# Forage harvest and storage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/07-forage-harvest-and-storage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already has a genuinely good forage planner with a cut-window line, curing windrows, moisture-versus-safe-band gauges and graded lots with heating and combustion badges, but there is no bale deal preview, no moisture verdict that blocks storage, no herd feed-cover card beside it, and no test, move or isolate actions.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/07-forage-harvest-and-storage.e2e.ts` · 10 expected · 3 unexpected · 0 flaky · 197 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A bale above the severe moisture threshold is blocked from storage with the reason and… | gap holds | gap: the moisture gauge only changes tone against the safe band - no "will heat / blocked from storage" verdict, no storage picker and no next action is shown on the windrow or the lot (report; V6 proves baling refuses severe moisture, and gate 6 emits FORAGE_BALE_BLOCKED with the next storage and enabling tool) [assertion: Error: expect(locator).toBeVisible() failed] |
| Rain damage is visible on the lot and cannot be restored | gap holds | gap: rain hits are a badge and a multiplier note with no history tab and no statement that the lost grade cannot be re-earned by drying (report; V5 proves rain during curing lowers quality, and gate 3 floors quality at 35) [assertion: Error: expect(locator).toBeVisible() failed] |
| Feed cover days and the purchased-feed fallback are visible before the herd runs short | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Forage cover\|Days of cover/).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-07--3bd0f-before-the-herd-runs-short-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-07--3bd0f-before-the-herd-runs-short-/error-context.md) |
| Combustion risk and co-storage spread are shown per structure with an isolation action | gap holds | gap: combustion is a RiskBadge on a flat lot list - no per-structure grouping, no lot ids in words, no isolation action to move a heating lot (report; V8 proves Night combustion removes kg and posts a loss, but P7-04 leaves the cleanup unreachable) [assertion: Error: expect(locator).toBeVisible() failed] |
| Failed cover termination is recorded and persists into the next season | gap holds | gap: cover termination is not recorded anywhere - the mulch verb opens a generic form - so its weed legacy cannot persist into the next season (report; gate 4 proves an unterminated intercrop persists on the field and raises the weed seedbank engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| Lot kg, testing, repair and feed reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-07--fa343-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-07--fa343-concile-once-in-the-ledger-/error-context.md) |
| No raw lot id, tool name or JSON appears on a player surface; a lot is named by crop,… | gap holds | gap: a forage lot leads with its raw mono lot id; crop, moisture and quality are secondary and the id is not confined to a disclosure [assertion: Error: expect(locator).toBeVisible() failed] |
| Acres, moisture and storage choices are bounded, unit-labelled and defaulted; a missing… | gap holds | gap: the forage planner is a row of verb buttons - no acres, moisture or storage input exists to bound, label or default (report; gate 3 bounds curing to 12..90% and the bale quality factor to 0.75..1) [assertion: Error: expect(locator).toBeVisible() failed] |
| The bale dialog shows the deal (expected bales, moisture against the threshold, fuel,… | gap holds | gap: the bale dialog has no moisture-versus-threshold block, no expected bale count and no in-dialog receipt with "Do another" - it is the generic action form (report; P7-01: settlement reads the tractor, so every bale takes the 6% calibration loss even when the baler is calibrated) [assertion: Error: expect(locator).toBeVisible() failed] |
| The bale dialog is 360 px overflow-free and axe serious/critical clean, and the… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-07--dbf8c-rdict-reads-without-colour-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-07--dbf8c-rdict-reads-without-colour-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Feed cover days and the purchased-feed fallback are visible before the herd runs short` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/Forage cover|Days of cover/).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Lot kg, testing, repair and feed reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `The bale dialog is 360 px overflow-free and axe serious/critical clean, and the…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- No forage cover / days-of-cover readout is shown before the fallback.
- Axe reports `color-contrast` violations on the bale dialog at 360 px.
- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
<!-- test-run-evidence:end -->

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
| Forage tiles with condition and service | partial | partial | no | Generic `MachineRow` condition and Down badge (`equipment-desk.tsx:239-282`); machine dossier service and calibration (`equipment-desk.tsx:1423-1563`) |
| Mow / rake / bale actions | yes | yes | partial | Buttons from `action-catalog.ts:279-312` at `equipment-desk.tsx:2540-2558`; per-windrow Rake and Bale (`:2631-2660`) |
| Cut-window strip | partial | partial | no | One sentence, open or closed, from `forageCutWindow` (`equipment-desk.tsx:2559-2568`; `protocol.ts:2881-2884`); no optimal/late/rain bands or today marker |
| Moisture card with severe threshold and verdict | partial | partial | no | Windrow moisture gauge against `safeMoistureMaxPct` (`equipment-desk.tsx:2614-2623`) plus `moistureBandReason` and `cureAdvice` (`:2625-2630`); no "safe to store / will heat" verdict on the lot |
| Forage lot list with grade and storage | yes | yes | partial | Lot rows with kg, moisture, quality, heating and combustion badges, unsaleable (`equipment-desk.tsx:2676-2712`); `ForageLotView` (`protocol.ts:3167-3181`) |
| Herd feed-cover card | partial | partial | no | `coverDaysRemaining` rendered on the herd page (`animals-desk.tsx:1687-1701`); reserve meters (`herd-plan.ts:497-533`); no purchased-feed fallback card |
| Storage risk per structure with isolation | partial | partial | no | Storage desk risk table (`storage-desk.tsx:814-885`); forage lots are a separate Equipment slice and are not grouped by structure |
| Test lot | no | no | no | No test action in `action-catalog.ts` or the forage planner |
| Dry or move a lot | partial | partial | no | `move` is a storage option (`action-fields.ts:192`); no forage-specific dry or ventilate action |
| Store bales with a capacity picker | no | partial | no | No storage step in the planner; `store_grain` (`action-catalog.ts:744-750`) does not target forage |
| Feed forage to a herd | partial | partial | no | `feed` action (`action-catalog.ts:388-397`) and herd feed reserve meters; no link from a forage lot |
| Sell forage | yes | yes | partial | `sell-forage` (`action-catalog.ts:1315-1320`) |
| Rain damage visible and permanent | partial | partial | no | `rainHits` badge and `rainRiskDays` (`equipment-desk.tsx:2590-2597`); no history or "cannot be restored" statement |
| Combustion warning with an action | partial | partial | no | Risk badges (`equipment-desk.tsx:2696-2704`); no lot ids, no move action, no isolation |
| Deal block and receipt | partial | partial | partial | Shared action dialog deal section (`action-dialog.tsx:694-730`) and receipt (`:883-981`); the bale dialog has no moisture-versus-threshold block |

## Gaps

- The bale action opens a generic form. There is no deal block with acres, expected bales, moisture against the severe threshold, fuel, round cost and cash before -> after, and no receipt with settled kg, bales, moisture, grade and feed-cover delta.
- The moisture verdict is only a gauge tone (`equipment-desk.tsx:2614-2623`); the lot list shows no "blocked from storage - will heat" reason even though wet bales are blocked by the engine (`registry-work-orders.ts:732-743`).
- No storage step or capacity picker in the bale flow: `ForageLotView` has no `storageStructureId`, so the player cannot see where a bale will go or whether the barn is full before baling.
- The cut window is one line (`equipment-desk.tsx:2559-2568`), not the optimal / late / rain-risk bands with today marked that the prompt asks for, even though the windrow row already has `rainRiskDays` and `horizonDays` (`protocol.ts:3202-3209`).
- Rain damage has no memory: `rainHits` is a badge (`equipment-desk.tsx:2590-2597`) with no history tab explaining that the grade loss came from the window and cannot be re-earned by drying.
- There is no test-lot action in the catalog or the planner, so the estimated moisture can never be replaced by a measured value in the UI.
- Combustion risk is a badge without an isolation action, a per-structure grouping or the affected lot ids.
- Feed cover is buried in the Herd page (`animals-desk.tsx:1687-1701`), not beside the forage work that changes it, and the purchased-feed fallback with its cost is not shown.
- Cover termination through the mulcher is not linked to a weed-legacy readout, even though `mulch` is a catalog verb (`action-catalog.ts` mow/terminate family) and the prompt makes the legacy a consequence.
- The `ForageLotView` projection omits grade, storage kind, days stored and a blocked-sale reason (`protocol.ts:3167-3181`), so the lot list is thinner than the engine's lot.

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

- Add `grade`, `storageStructureId`, `daysStored`, `blockedSaleReason` and `combustionBand` words to `ForageLotView` (`protocol.ts:3167-3181`).
- Expose the bale window bands (optimal/late/rain) and the severe moisture threshold as typed fields on the cut-window projection (`protocol.ts:2881-2884`); the windrow already carries `safeMoistureMaxPct` and `targetMoisturePct` (`protocol.ts:3192-3198`).
- Surface the storage structures' forage capacity in the bale flow, reusing `StorageStructureView` (`protocol.ts:1455-1472`).
- Add feed cover days and the purchased-feed fallback cost as a typed herd or forage slice; `coverDaysRemaining` exists on the herd row (`herd-plan.ts:61`).
- Add a test-lot engine action with fee and turnaround, or state "testing not published" instead of implying a measurement.
- Carry a bale receipt identity so the settled kg, bales, moisture and grade can post once (`registry-work-orders.ts:732-743`).
- Publish weed-legacy state after cover termination, or mark it "not published" on the mulch receipt.

## Accessibility

- Keyboard path: forage card -> planner -> operation -> field -> confirm -> receipt; per-windrow Rake and Bale are in the same tab order as the card.
- Moisture, combustion and blocked states are icon plus text with numbers ("21% - will heat", "combustion risk 12%").
- kg, bales, acres, moisture %, temperature °C and money with tabular figures.
- Reduced motion: the bale counter settles instantly; a combustion warning does not flicker (`juice.ts:14-22`).
- Tooltips for wither, severe moisture, combustion, co-storage and cover termination from `glossary.ts` where the terms exist; otherwise the card explains in one line.
- The forage planner and moisture card fit 360 px with no horizontal overflow; the operation picker and Confirm are 44 px targets.
- The moisture verdict's accessible name carries its words and numbers, never a red icon alone.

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

- Moisture, heating, combustion, rot, feed quality and cover termination are engine models; the UI displays them.
- Forage price factors, testing cost and turnaround, storage capacity and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
