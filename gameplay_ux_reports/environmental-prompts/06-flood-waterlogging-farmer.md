# Flooded fields, blocked work and the replant decision - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/06-flood-waterlogging-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - pond depth, pore space, tile state, drainage rate, retention and trafficability are projected and tabled on the Water desk, and a flood incident with its playbook remainder is typed and shown on the Security desk; but there is no pond card with days underwater or a crop-tolerance band, no reopen estimate, no flood incident on the field or water surface, no blocked-order grouping under the pond, and no replant-versus-write-off comparison.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/06-flood-waterlogging-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Pond depth, days ponded and the trafficability reason are visible on a blocked field | gap holds | gap: the Field desk shows ponding depth and trafficability, but there is no days-ponded count (or "not tracked" state), no crop-tolerance band, and the trafficability reason only appears once the field is blocked; pond depth is not even an input to isTrafficable, so the reason can say trafficable beside visible water (FLO-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| Prolonged rain visibly pauses a work order, and drainage visibly reopens the field | gap holds | gap: no order-pause or field-reopen sequence is shown - the Field desk only reports the current ponding state and no reopen estimate is published; tile capacity is applied on every quarter-day tick at the full daily rate, up to 4x design drainage (FLO-01), and a blown-out tile can still reopen wet ground (FLO-03) [assertion: Error: expect(locator).toBeVisible() failed] |
| A flood incident exposes response options with their effects and costs | gap holds | gap: the incident lives on the Security desk as an id with a severity and a loss per day - no field or water surface shows it, and its playbook actions never expose their effects on ponding, crop and cost; the pump action is priced 3,000c but changes no state (FLO-04), and the calibrated major-flood band is not wired to natural floods (FLO-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| Replant and write-off are compared with cost, window and expected stand before… | gap holds | gap: there is no replant or write-off dialog, so the two paths are never compared with cost, window or expected stand; the only dedicated replant symbol, applyReplantFieldCompletion, has no production caller (FLO-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any pond or reopen value the engine does not publish shows an honest unavailable state | gap holds | gap: no reopen estimate exists at all, so the "reopen estimate unavailable" state the prompt requires cannot be shown; the pond-depth heuristic keeps at least 0.375 of the potential water even with a perfect tile (stage 2), so the model never fully clears a pond [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the Water tab or decision dialog; field,… | gap holds | gap: the Field desk lists the field as the raw engine id F-001, and there is no Water tab or decision dialog naming a machine and operator [assertion: Error: the tool name "get_grid_status" must not appear] |
| Pond depth is mm, costs are in the farm's currency, and the reopen day is marked "est."… | gap holds | gap: no reopen day is shown at all, so it carries neither "est." nor "unavailable", and no pond-related cost is shown in currency; tileReopensField and wetSpotPondingDays exist as engine helpers but nothing projects them [assertion: Error: expect(locator).toBeVisible() failed] |
| The replant vs write-off dialog shows both paths' cost, window and expected stand… | gap holds | gap: no replant vs write-off dialog and no receipt - neither path shows cost, window or expected stand; replant, terminate and the incident playbook are three separate actions with no consolidated decision readout (FLO-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled Replant explains itself, and Escape closes the dialog back to the pond card | gap holds | gap: there is no Replant control to disable with a reason and no pond card to return focus to; without a published reopen estimate the dialog cannot say "still ponded - reopen est. N days" [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: rain pauses an order, a drainage task reopens the field,… | UNEXPECTED FAIL | TimeoutError: locator.click: Timeout 20000ms exceeded. (artifact: ux_playwright/.campaign/artifacts/chunk-014/environmental-prompts-06-f-e9c85-p-keeps-the-write-off-loss-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-014/environmental-prompts-06-f-e9c85-p-keeps-the-write-off-loss-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A test names the behaviour: rain pauses an order, a drainage task reopens the field,…` fails before its gap marker: TimeoutError: locator.click: Timeout 20000ms exceeded..



### Notes

- This chunk ran before the `advanceDay` helper fix, so the click timed out on `/Next day/` while the Sleep dialog already says `Next morning`; requeue this spec to get real evidence.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Pond depth, tile capacity and trafficability per field, with the reason a field is blocked.
- Prolonged rain visibly closing fields and pausing work orders, with the wait shown on the queue.
- Drainage visibly lowering the water and reopening the field, with an expected reopen day labelled as an estimate.
- A flood incident card exposing real response options with their effects on ponding, crop and cost.
- Replant or write off with seed, labour, window and expected stand side by side.
- A recap comparing drainage cost, replant cost and write-off loss.
- Brief Manual field-status, drainage and emergency forms with field pickers and millimetres.
- AI cockpit field, drainage and incident calls with state changes and rejected codes.
- Never hide the write-off loss, the replant cost, or the window cost of waiting.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond depth and blocked reason | partial | partial | no | `pondDepthMm` is modelled from pore space even without drainage and `pondedMm` only exists when a drainage record does (`src/farmbench/engine/observe-views.ts:3549-3559`); the Field environment board prints `Modelled`/`Recorded ponding N mm` plus the trafficability reason (`components/game/field-desk.tsx:1257-1261,1295-1299`) and the Water desk tables ponded depth (`components/game/water-desk.tsx:1814,1857-1861`); no gauge, days underwater or tolerance band |
| Drainage card and reopen estimate | partial | partial | no | Tile installed, condition, blowout, effective mm/day, outlet and retention are projected (`observe-views.ts:3630-3649`) and tabled (`water-desk.tsx:1770-1907`); the stand card repeats a drainage row (`components/game/field-stand-card.tsx:366-380`); no reopen estimate is published |
| Queue drainage work | partial | partial | no | Water quick actions filter water tools (`water-desk.tsx:35,559-563,2216-2230`); `get_drainage_risk` returns ponding, tile, effective drainage, blowout probability and sediment loss (`tools/registry/observability.ts:2455-2515`) but is not curated |
| Flood incident card and playbook | partial | partial | partial | The engine opens a flood incident from the flood event (`src/farmbench/engine/events.ts:1106-1145`) with a three-action playbook (`emergency-response.ts:51-64`); `incidents` is typed in `DeskViews` with remaining action options and costs (`src/_elysia/app/src/protocol.ts:2369-2397`) and rendered on the Security desk (`components/game/security-desk.tsx:119-234`) and the Disaster response recap (`components/game/disaster-desk.tsx:158-223`); `respond_to_incident` and `protect_flood_assets` are curated (`action-catalog.ts:1527-1545`), but no field or water surface shows the incident |
| Replant vs write-off comparison | partial | partial | no | `Terminate a crop` is curated (`action-catalog.ts:269-277`), a prevented-planting claim exists (`action-catalog.ts:1350-1354`), and `get_replant_advice` exists (`observability.ts:2734-2816`); no dialog compares the paths |
| Blocked orders in one place | no | partial | no | The Work Orders desk shows `pausedReason` and a paused/overdue block with an auto-cancel countdown (`components/game/work-orders-desk.tsx:137-139,384-437`); `PlanTray` shows only chores, calls and rounds (`components/game/plan-tray.tsx:40-41`) |
| Recap flood panel | no | no | no | The recap has no flood or drainage section (`src/_astro/src/game/season-recap.ts:761-772`) |
| Empty state | no | n/a | n/a | No flood surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No Water tab on the Field desk.** The water workspace is a separate Office desk (`components/game/office-dialog.tsx:255-290`), while the field detail shows records, live scalars, hints and quick actions; the environment board is the only field-level water read.
- **Pond depth has two provenances, explained in only one place.** The Field board says `Modelled` or `Recorded`, but the Water desk table prints the same number without that distinction (`water-desk.tsx:1857-1861`).
- **No days underwater.** No ponded-day counter is persisted, so the drowning gate's depth and WFPS (`src/farmbench/engine/crop-kill-gates.ts:43-45,219-226`) cannot be shown as exposure over time.
- **No reopen estimate.** `tileReopensField` is a boolean in the engine (`tile-drainage.ts:387-407`) and `wetSpotPondingDays` a helper (`tile-drainage.ts:332-365`); no surface shows a day estimate with `est.`.
- **The incident is in another room.** A flood opens an incident, but the pond card never links to it, and the playbook previews live on the Security desk as raw action costs.
- **The wait has no price.** Blocked work is split between machine status, alerts and the Work Orders desk; the queue the player staged shows nothing.
- **No recovery comparison.** Terminate, replant and prevented planting are separate actions with no shared cost, window and expected-stand view.
- **Nothing teaches afterwards.** No recap panel compares drainage spend, replant cost and write-off loss.
- **Naming collision.** `desks.ponds` are fish ponds (`protocol.ts:2416`; Animals desk), so flood copy must say `standing water` or `ponding`, never just `pond`.

## Proposed UX

- **Water tab in the Field desk detail**, the field list as its picker, one card with three sections:
  - **Pond header:** a filled water gauge in `mm` over a small field outline, `Days ponded 4` (or `not tracked`), crop stage, and a tolerance chip `Drowning risk rising` with icon and word. Depth is tagged `settled` or `estimated` according to its provenance.
  - **Drainage row:** `Tiles 6 mm/day · condition 78% · outlet free`, the pond trend arrow, and `Expected trafficable in about 3 days (est.)` only when the engine publishes a basis; otherwise `Reopen estimate unavailable - drainage rate 6 mm/day`. `Not tiled` replaces a zero.
  - **Trafficability strip:** one sentence `Not trafficable: 34 mm standing water` plus the machine and operator waiting.
- **Blocked queue grouping:** the Plan tray groups weather-blocked entries under `Waiting on water` with the field and pond depth, so the cost of waiting is in one place.
- **Flood incident card** on the same tab when an incident is open: kind, severity, affected fields and assets, deadline, loss per day, and the remaining playbook actions as rows with their preview (pond change, crop effect, hands, hours, cost). Each row opens its normal form; the card never recommends one.
- **Replant or write off dialog** with two columns - replant (seed, labour, fuel, new window, expected stand) and write off (insurance or not, loss, freed field) - a comparison sentence below, and no button styled as the answer. Write-off can be undone before confirmation.
- **Recap flood panel:** ponded field-days, drainage spend, replant outcomes and write-off loss in one compact table.
- **Empty state:** `No flooding this season. Low fields without drainage are the first to watch.` with a link to the drainage view.
- **Primary flow:** a wet run closes the field -> the border on the field card reads not trafficable -> open the Water tab -> read depth, drainage and reopen estimate -> open the incident card or queue drainage -> confirm a path -> the field reopens or the stand is written off -> the journal and the recap keep the cost.

## Data and server needs

- Type and project the incident slice into the field/water view path; it is already typed in `DeskViews` (`protocol.ts:2369-2397`) and rendered elsewhere (`security-desk.tsx:119-234`), so this is routing and copy, not a new engine read.
- Add a per-field `water` projection: pond depth with provenance, a pond band, days ponded (needs a persisted counter or bounded history), tile state, drained mm/day, reopen estimate with its basis, and a stage tolerance band. Most values exist (`observe-views.ts:3549-3559,3630-3649`); days and reopen do not.
- Add `replantQuote` (seed, labour, fuel, window, expected stand) and a write-off quote (loss, freed acres, insurance) as engine or preview outputs; the dialog must compare engine numbers, not client arithmetic.
- Add `waitingOn` to plan entries by joining a submitted work order's status and block code (`protocol.ts:4072-4121`).
- Land incident, drainage and replant results in `InboxEntryView` (`protocol.ts:3223-3242`), not only the localStorage journal.
- Keep `redactSeeds` unchanged; pond and drainage values are not seeds.

## Accessibility

- Keyboard path: Field desk -> Water tab -> pond card -> incident -> decision dialog -> confirm, with focus trapped in the dialog and restored on close.
- Water depth uses a filled gauge plus the `mm` number; `ponded` and `trafficable` carry text and icon, never colour alone.
- Costs in the farm's currency with tabular figures; expected reopen days marked `est.` or `unavailable`; depth in `mm` consistently.
- Reduced motion: the water animation is replaced by a static gauge and the incident card never flashes.
- Plain copy: "trafficability" is "can a machine safely cross the field", "tile drainage" is "underground pipes that carry water away", and "ponding" is "water standing on the field".
- Reopen and incident outcomes are announced once in an `aria-live="polite"` region.
- At 360 px the replant and write-off columns stack under the comparison summary, with a sticky footer of 44 px actions.

## Player mental model and learnability

- **Prerequisites:** water pools in low ground, drains move it, and crops can drown.
- **Likely misconception:** a pond disappears when the rain stops. The pond card keeps the depth after the sun returns and shows the tile rate, so drainage is visibly the reason it falls.
- **First success:** watching a ponded field reopen after a drainage task and seeing a blocked order resume.
- **Teaching order:** pond depth -> trafficability -> drainage rate -> incident playbook -> replant or write off -> recap.
- **Safe practice:** Practice mode; the first flood is small, replant is previewed, and the write-off can be undone before confirmation.

## Usability risks

- **Replant is chosen reflexively** - prevention: the dialog shows both columns with expected stand and cost; recovery: the recap compares the paths after the season.
- **The reopen estimate is read as a promise** - prevention: it is labelled `est.` with a range when available; recovery: the drainage card shows the actual reopen day.
- **The write-off loss is buried** - prevention: the write-off column shows the loss and what is freed; recovery: the journal keeps the record.
- **A disabled Replant has an invisible reason** - prevention: while ponded the button stays visible with `still ponded - reopen est. 3 days`; recovery: the dialog offers the drainage work order instead.
- **A missing reopen estimate is read as "today"** - prevention: `reopen estimate unavailable` is stated, never a blank that implies now; recovery: the drained rate stays visible.
- **Trust risk:** pond depth can look exact while drainage is a model - prevention: tag depth settled or estimated and state an unavailable estimate in words; recovery: the drainage table keeps the published rate.

## Emotional experience and pacing

- **Before:** dread at standing water, mixed with the calm of having a plan.
- **During:** focus while comparing drainage, replant and write-off.
- **After:** relief when the field reopens, or resolve when the write-off is the honest call.
- **Peak and ending:** the reopen day is the peak; the recap's flood panel is the ending. Remove panic: no flashing water, no automatic replant.

## Juice and feedback moments

- **Field reopens** (level 2): the pond gauge drains to zero over one eased animation and the blocked order chip flips to queued; reduced motion: final gauge and chip; sound: a soft drain gurgle, opt-in.
- **Replant completes** (level 3, milestone): the stand meter fills and the field thumbnail greens; reduced motion: final meter; sound: one engine pass, opt-in.
- **Incident resolves** (level 2): the incident card folds into a resolved stamp with the final loss; reduced motion: static stamp; sound: one low note, opt-in.

## Open questions

- Should the reopen estimate be a day count, a range, or a traffic-light band?
- Does the write-off path need an insurance mechanic, or is the seed loss enough for the lesson?
- How many playbook actions are useful before the flood card becomes a menu of synonyms?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Pond depth, days ponded (or `not tracked`) and the trafficability reason are visible on a blocked field.
- [ ] Prolonged rain visibly pauses a work order, and drainage visibly reopens the field.
- [ ] A flood incident exposes response options with their effects and costs.
- [ ] Replant and write-off are compared with cost, window and expected stand before confirming.
- [ ] Any pond or reopen value the engine does not publish shows an honest unavailable state.
- [ ] No raw tool name, JSON or field id appears on the Water tab or decision dialog; field, machine and operator are named.
- [ ] Pond depth is `mm`, costs are in the farm's currency, and the reopen day is marked `est.` or `unavailable`.
- [ ] A disabled Replant explains itself, and Escape closes the dialog back to the pond card.
- [ ] A test names the behaviour: rain pauses an order, a drainage task reopens the field, and the recap keeps the write-off loss.

## Core dependencies (out of scope)

- Ponding, tile drainage, waterlogging damage, trafficability and incident magnitudes are engine systems (`observe-views.ts:3549-3559,3630-3649`); the UI reads their values.
- A persisted ponded-day counter and a published reopen estimate basis are engine-side additions (`tile-drainage.ts:332-365,387-407` has helpers, not a projection).
- The flood playbook definitions and their effects are engine authority (`emergency-response.ts:40-155`).
- Replant completion, write-off valuation and abandonment settlement remain engine authority.
- Crop drowning tolerance and yield settlement remain engine authority (`crop-kill-gates.ts:43-45,219-226`).
