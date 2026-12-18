# Tile drainage installation - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-04-tile-drainage-installer.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, with no material movement since the previous audit: tiling is a real, priced contractor service that installs durable tile, the Water desk publishes per-field pore space, ponded depth, tile condition, effective drainage, retention, outlet state and trafficability, the field stand card carries tile/outlet facts, and the engine already raises a WFPS waterlogging alert pointing at `get_drainage_risk` and a blown-tile alert pointing at `repair_tile`. But there is still no "Fix drainage" verb, no drainage overlay on the farm map, no days-waterlogged or storm-outlook readout, no tile-specific deal preview (expected relief, crew-days, weather risk), no post-job waterlogging report, and no cancellation surface even though `cancel_contractor_booking` exists in the engine. New this run: the quote projection already carries a `nextAvailableWeek` that no frontend reads, and the tile pool's capacity is still flattened into a service-agnostic calendar maximum.

## What the prompt asks for

- A waterlogged field is legible on the field card: standing water, a yield-risk badge and "Drainage: poor", with a "Fix drainage" verb.
- A drainage panel shows soil moisture, days waterlogged, tiled or not, outlet condition and the storm outlook.
- The Contractor Board carries a tile crew card: tile-plow icon, one-line promise, price range, next available week and a capacity pill.
- The crew drawer shows base rate, peak-season scarcity, an 8-week quote strip, a 9-week capacity scan for the crew-days needed, "what this does / does not do", and the installer standing meter.
- A three-step wizard (Field -> Week -> Review) prefills the wet field, refuses frozen or already-tiled fields inline, adjusts acres, computes crew-days (one per 10 acres, minimum one) and the total.
- The preview shows crew-days, rate, total, expected drainage gain with a range, weather risk, an own-vs-rent comparison, and the exact 25% cancellation penalty.
- A higher offer can never create crew-days; standing changes access, never the price.
- A plan-queue contract card shows service, field, week, acres, crew-days, locked cost, lifecycle status and the next action.
- Completion produces a post-job report (waterlogging before -> after, yield protection, cost), moves moisture and the yield-risk badge, and reconciles the expense in the journal and inbox.
- A storm blowout or blocked outlet is an actionable alert that keeps the damaged segment visible and offers repair.
- Cancelling previews the 25% penalty and the standing change, then reflects both in a receipt.
- The installer profile shows standing, past jobs, honour/cancel history, and says plainly that standing buys crew-days, not a lower price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing-water alert and "Fix drainage" verb | partial | no | no | WFPS alert with `get_drainage_risk` `observe-alerts.ts:1237-1238`; blowout alert with `repair_tile` `:1241-1247`; alerts become tool-name suggestions only `suggestions.ts:412-429`; field risk soil-water chip `crop-plan.ts:135-150` |
| Per-field drainage panel | partial | partial | no | Water desk table: ponded mm, tile installed/condition, effective mm/day, retention, outlet, trafficability `water-desk.tsx:1816-1900`; stand card tile/outlet facts `field-stand-card.tsx:368-376`; the desk note admits no waterlogging band `:1902-1908`; no days waterlogged, no storm outlook |
| Tile crew entry with promise, price range, capacity pill | partial | no | no | "Tile drainage" row in the shared service list `contractor-desk.tsx:45-55`, rendered `:408-459`; Book button `:425-434`; `prefillFor` passes no service `:86-93`; no per-service price range or capacity pill |
| 8-week quote strip and 9-week capacity scan | partial | partial | no | eight weeks per service with cheapest/peak badges `contractor-desk.tsx:505-620`; wizard weeks for one service `contractor-booking-wizard.tsx:209-249`; no scan filtered by `ceil(acres/10)`; `nextAvailableWeek` projected `protocol.ts:1683` but unread |
| Wizard prefilled with the wet field; inline frozen/tiled refusal | partial | partial | no | the wizard lists every field with crop and acres only `contractor-booking-wizard.tsx:148-175`; already-tiled is refused by the engine `hire-contractor.ts:333-340`, frozen/tiled again at execution `:1170-1180` |
| Crew-days and total before booking | partial | partial | no | estimate rows acres, week, rate, capacity, crew cost `contractor-plan.ts:49-70`; crew-days computed server-side `hire-contractor.ts:501` and never shown |
| Expected drainage gain, weather risk, own/rent comparison | no | no | no | the preview carries the cost ticket plus generic notes `contractor-booking-wizard.tsx:114-146`; nothing derives relief or compares owning |
| Offer cannot add crew-days; standing changes access | partial | partial | no | standing panel states the 0.8-1.2x rule `contractor-desk.tsx:645-649`; the wizard has no offer field; engine floors the offer `hire-contractor.ts:584-597` and ignores over-market offers `:602-611` |
| Contract card with lifecycle and next action | partial | partial | no | bookings render as `status · cap · day/week` `contractor-desk.tsx:119-127`, `:461-503`; the projection hard-codes `status: 'locked'` `observe-views.ts:5477`; `nextEnablingTool` is filtered out of the visible hints `contractor-desk.tsx:30-31`, `:185-189` |
| Post-job report and field delta | partial | partial | partial | settlement posts the cost and tile relief `coop-system.ts:936`, `:1408`; the tool returns `tileWaterloggingRelief` `hire-contractor.ts:1306`; the notices tab shows the notice but no card shows waterlogging before/after or yield protection |
| Blowout and outlet repair path | partial | partial | partial | alert names the blowout and `repair_tile` `observe-alerts.ts:1241-1247`; Water desk badges blocked outlets `water-desk.tsx:1925-1929`; no field-card repair verb or segment view |
| Cancel with penalty/standing preview and receipt | no | no | no | `cancel_contractor_booking` exists in the engine `machinery.ts:1986`, `tool-codes.ts:97`, but has no entry in the Astro action catalog `action-catalog.ts`; no dialog renders the 25% preview |
| Installer profile and history | partial | no | no | only the farm-wide standing band, score and allocation factor `contractor-desk.tsx:622-657`; no job history or honour/cancel record |

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, gated or reconciled; no = nothing player-facing.

## Gaps

- None of the previous report's seven gaps is fixed; the first is narrower than written, the rest are re-verified.
- The farm map has no drainage overlay, and the field card shows tile/outlet but no days-waterlogged or storm-outlook line; the Water desk publishes the raw numbers but explicitly no waterlogging band (`water-desk.tsx:1902-1908`).
- The guided booking wizard is service-agnostic: it neither preselects the service from the board nor knows that tiling refuses already-tiled or frozen fields, so the first feedback is a server refusal (`hire-contractor.ts:333-340`, `:1170-1180`; `contractor-booking-wizard.tsx:148-175`).
- Capacity is ambiguous: the shared calendar takes the maximum capacity across all nine services (`crew-plan.ts:185-195`), so a day can read "open" while the 12-crew-day tile pool is full (`contractor-capacity.ts:110-120`).
- Missing market values are coerced to zero in the projection (`observation.ts:1515-1516` uses `numberOr(...,0)`), and a zero-capacity week is quoted at `$0.00/acre` (`observe-views.ts:5532-5535`), so an unpublished crew-day count reads as a full week and an unpublished rate as free.
- Bookings are frozen at `status: 'locked'` (`observe-views.ts:5477`), and `recordedOnly`/`nextEnablingTool` never reach the card, so the player cannot tell a reservation from completed work.
- There is no cancellation surface despite a real engine tool (`machinery.ts:1986`).
- The tile relief the tool returns (`hire-contractor.ts:1306`) is never rendered as a before/after, so the durable benefit the player paid for is invisible.
- (new) The quote projection carries `nextAvailableWeek` (`protocol.ts:1683`; `observation.ts:1531-1545`) but no frontend reads it; only `nextWeekWithCapacity` is shown (`contractor-desk.tsx:610-617`), so the most useful "next week with room for my crew-days" fact is dropped.
- (new) The booking row's own projected fields - `crewDays`, `lockedCostCents`, `ratePerAcre`, `cancellationPenaltyCents`, `standStage`, `enablingTool`, `nextEnablingTool` (`protocol.ts:1689-1714`) - never appear because the list is built from generic `context.records` (`contractor-desk.tsx:331`).
- (new) A zero-capacity week is selectable in the wizard and `canNext` ignores capacity (`contractor-booking-wizard.tsx:67-72`, `:219-245`), so a full week is only refused after submit.

## Proposed UX

- **Field card water line:** add "Water: ponded 12 mm · WFPS 78% · tile none" with a "Fix drainage" button and a yield-risk badge. It is one line, one verb, and it opens the drainage panel instead of the generic action dialog.
- **Drainage panel (sheet, one field):** a small field diagram (wet patches as hatched shapes, tile runs once installed, an outlet marker by the creek), then stats: soil water vs capacity, ponded mm, days waterlogged, tile installed/condition, outlet state, retention, storm blowout probability. Footer verbs: "Book tile crew", "Repair tile", "Inspect outlet"; each disabled with a visible reason.
- **Tile crew card on the board:** tile-plow glyph, "Tile drainage installation", "Drains wet fields with buried tile", "$120-$300/acre depending on demand" (base $120, ceiling 2.5x from `contractor-capacity.ts:84`), next available week (`nextAvailableWeek`) and a capacity pill "9 crew-days".
- **Tile crew drawer:** base rate, peak week 38 badge ("late-season scarcity", `contractor-capacity.ts:98`), the 8-week strip with rate, booked share, crew-days left and a rain icon, a 9-week scan that dims weeks below `ceil(acres/10)` crew-days, "What this does" (installs tile, reopens wet ground) vs "What this does not do" (does not fix a blocked outlet, does not remove a no-till plan), and the standing meter.
- **Three-step wizard:** Field (prefilled, shows tile/outlet/trafficability, inline refusal for frozen/already tiled with "Pick another field" or "Inspect outlet"), Week (strip plus crew-days), Review (signed lines: acres x rate = total, crew-days, cash after, 25% penalty; expected relief as a labelled estimate with a range; weather risk; own/rent line). Offer defaults to the quote, floors there, and the field says "a higher offer never adds crew-days".
- **Confirm receipt:** stays in the dialog with week, acres, crew-days, rate, total, restated penalty, "the field is unchanged until the crew finishes", and "Book another week" / "Done".
- **Plan-queue contract card:** service, field, week, acres, crew-days, locked cost, status (booked / in progress / complete / blown out / cancelled) and a next action chip; a Cancel button opens the penalty dialog "Cancel this booking? You pay 25% ($X) and lose 3 standing. The crew-days return to Week N." with a receipt after.
- **Post-job report:** "Tile crew completed 42 acres on Field 3. Waterlogging 6 days -> 0. Expected yield protection: high. Cost: $5,040." with the field delta card and a link back to the drainage panel.
- **Blowout alert:** names the segment, the throttled drainage ("15%"), the repair cost and a "Repair drainage" verb; the history keeps the lost benefit and the repair.
- **Installer profile:** standing band, jobs honoured, cancellations, and the plain sentence "Better standing means more crew-days, not cheaper ones."

## Data and server needs

- Surface the existing `ContractorBookingView` fields - `service`, `fieldId`, `weekIndex`, `crewDays`, `lockedCostCents`, `ratePerAcre`, `status`, `cancellationPenaltyCents`, `enablingTool`, `nextEnablingTool`, `recordedOnly` (`protocol.ts:1689-1714`) - on the booking list, and stop hard-coding `status: 'locked'` (`observe-views.ts:5477`).
- Keep missing quote fields absent instead of defaulting `remainingCapacityPct` to 0 and `quotedRateCents` to 0 (`observation.ts:1515-1516`; `observe-views.ts:5532-5535`), so the UI can say "capacity not published".
- Project the drainage facts the Water desk already reads - tile, condition, effective mm/day, blowout state, outlet, retention (`water-desk.tsx:1816-1900`) - onto the field card view; add waterlogging days and a storm outlook if the engine can derive them.
- Expose `contractorTileWaterloggingRelief` (`tile-drainage.ts:255`) as an expected-relief estimate with a range, labelled estimate until the job settles.
- Expose `cancel_contractor_booking` (`machinery.ts:1986`) through the action catalog with a preview of penalty and standing, and return a structured cancellation receipt.
- Carry the tile-install result (`tileInstalled`, `tileWaterloggingRelief`, cost) from `hire-contractor.ts:1306` into the journal notice and the post-job card.
- Render `nextAvailableWeek` (`protocol.ts:1683`).

## Accessibility

- Wet areas use a hatch pattern plus a "wet" label, never colour alone; the tile-line overlay is described in a text summary.
- The capacity calendar is a keyboard grid with a text alternative per cell ("Week 38: 6 of 12 crew-days left"); week cells keep 44 px targets at 360 px.
- Every gauge has a number and unit: crew-days, mm/day, mm ponded, percent retention, "$120.00/acre" for rates, dollars and cents for totals.
- The booking dialog traps focus, returns it to the trigger, and announces total and penalty in a polite live region on confirm.
- Reduced motion replaces the water shimmer and tile-draw animation with a static diagram and the final numbers.
- The quote strip stacks into full-width week rows at 360 px with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card and knows contractors quote by week and acre.
- **Likely misconception:** "booked means drained" - and its cousin "paying more buys crew-days". The contract card must say the field is unchanged until the crew finishes, and the standing meter must repeat the access-not-price rule.
- **First success:** spot a ponded field, book one crew, and see the post-job report take waterlogging from 6 days to 0.
- **Teaching order:** spot standing water, read the quote strip and capacity, book a week, then outlet inspection and storm repair.
- **Safe practice:** the preview shows total, expected relief and penalty, and the field only changes after the till work order completes.

## Usability risks

- **Booking a frozen or already-tiled field** - prevention: the field step shows tile/frozen state and refuses inline; recovery: the picker stays open with another field or the outlet action.
- **Raising the offer to get crew-days** - prevention: the offer field states a higher rate never creates crew-days; recovery: the standing meter points to the relationship instead.
- **Losing the booked contract after a storm** - prevention: the contract keeps a "blown out" status; recovery: the alert names the segment and offers repair with a cost.
- **Reading the expense as the benefit** - prevention: the post-job report pairs cost with the waterlogging delta and yield protection; recovery: the field badge updates from the same record.
- **An unpublished crew-day count read as a full week** - prevention: "capacity not published", never 0; recovery: the scan offers the next week with a published figure.
- **The expected drainage gain read as a promise** - prevention: labelled "expected" with a range and tied to weather risk; recovery: the report shows the actual delta beside it.

## Emotional experience and pacing

- **Before:** worry - the field is drowning after spring storms and the tile crew is scarce late in the season.
- **During:** purposeful investigation - week strip, weather risk, crew-days, owning versus renting.
- **After:** relief when the water table falls and the report shows the delta; annoyance when the outlet clogs, but with a clear repair path.
- **Peak and ending:** the crew finishing and the wet patches clearing is the peak; the reconciled journal expense is the ending. Remove the feeling that money vanished without a field change.

## Juice and feedback moments

- **Week scanned** (level 1): the strip highlights rate, booked share and crew-days left as text; reduced motion: same; sound: none.
- **Booking confirmed** (level 2): the contract card appears in the plan queue and the field card gains the crew week; reduced motion: static card; sound: calendar stamp, opt-in.
- **Job complete** (level 3): wet patches recede on the field diagram and the report counts waterlogging days 6 -> 0; reduced motion: final diagram with a highlight; sound: soft water drain, opt-in.
- **Storm blowout alert** (level 2): the damaged segment is shown in amber with a repair action; reduced motion: static alert; sound: none.

## Open questions

- Should the drainage overlay be on by default for a waterlogged field, or only while that field is selected?
- Do students understand "standing buys crew-days, not a lower price" from the meter alone?
- How likely should the first storm blowout be - early enough to teach repair, or late enough not to feel punitive?

## Acceptance criteria

- [ ] A student can get from a waterlogged field to a booked tile crew in two clicks plus the wizard.
- [ ] The 8-week quote strip and remaining crew-days are visible before booking.
- [ ] Confirmation shows field, acres, week, crew-days, total cost and the 25% cancellation penalty.
- [ ] After completion the field's drainage state visibly changes and the expense appears in the journal and inbox.
- [ ] A storm blowout or blocked outlet produces an actionable alert, not a silent loss.
- [ ] Paying more never increases available crew-days; standing changes capacity only.
- [ ] A full week explains itself and offers the next week with capacity.
- [ ] Cancelling previews the penalty and standing change, then reflects both afterwards.
- [ ] The Review step shows acres x rate = total, crew-days, cash after and the penalty before Confirm, and confirming ends in an in-dialog receipt that stays until dismissed.
- [ ] Acres are prefilled to the whole field and bounded to it; the offer defaults to the quote and a higher offer never adds crew-days.
- [ ] A week with no published capacity reads "capacity not published", never 0, and the expected drainage gain is a labelled estimate with a range.
- [ ] At 360 px there is no horizontal overflow, week cells meet 44 px, and the wizard is keyboard-complete with Escape and focus return.
- [ ] An axe scan is clean for serious/critical and every control is named by its visible label.

## Core dependencies (out of scope)

- Water-table and drainage simulation fidelity, storm blowout probabilities, outlet maintenance intervals and crew-pool seeding are engine-owned; this prompt asks only that their outcomes be visible and honest.
- Tile spacing, depth and engineering choices need core design work; the player buys a service, not a drainage design tool.
- Whether a booked crew completes automatically or through a scheduled work order is a scheduler decision.
