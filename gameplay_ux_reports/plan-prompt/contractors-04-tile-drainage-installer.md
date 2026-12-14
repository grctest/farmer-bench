# Tile drainage installation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-04-tile-drainage-installer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine can hire a `tiling` crew, install tile, repair a blowout and switch an outlet, and the field observation already publishes drainage state, but the dashboard shows none of it as a drainage experience - the tile crew is one row in a generic contractor desk with no quote strip, the field card has no drainage panel, and the post-job waterlogging delta never reaches the player.

## What the prompt asks for

- A waterlogged field raises a "Standing water" alert and a "Fix drainage" verb, with a drainage overlay on the farm map.
- The Contractor Board carries a tile crew card: tile-plow icon, one-line promise, price range, next available week and a capacity pill.
- The crew drawer shows base rate, peak-season scarcity, an 8-week quote strip, a 9-week capacity scan, "what this does / does not do" and the installer standing meter.
- A three-step wizard (Field -> Week -> Review) prefills the wet field, refuses frozen or already-tiled fields inline, adjusts acres, and computes crew-days (one per 10 acres, minimum one) and total.
- The preview shows crew-days, rate, total, expected drainage gain, weather risk, comparison with owning or renting, and the exact 25% cancellation penalty.
- Raising the offer can only match the quote; it never creates crew-days, while standing changes access.
- The contract sits in the plan queue with booked / in progress / complete / blown out / cancelled status and a next action.
- Completion produces a post-job report (waterlogging before -> after, yield protection, cost), moves the field's moisture and yield-risk badge, and reconciles the expense in the journal.
- A storm blowout or blocked outlet is an actionable alert that keeps the damaged segment visible and offers repair.
- Cancelling previews the penalty and the standing change, then reflects both.
- The installer profile explains that better standing means more crew-days, never cheaper ones.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing-water alert and fix verb | partial | no | no | Alerts render as one text line in `journal-panel.tsx:346-362`; `selected-entity.tsx:62-65` lists only actions with `targetEntity === 'field'`, and `install_tile` is a specialist action with no targets (`action-catalog.ts:1250-1263`). |
| Tile crew entry on the board | partial | partial | partial | `contractor-desk.tsx:48` names the row, but the single shared hire action is claimed by the first matching service (`contractor-desk.tsx:246-259`) and Book does not prefill the service (`contractor-desk.tsx:313`); `tiling` is a valid `hire_contractor` service (`hire-contractor.ts:222-232`). |
| 8-week tile quote strip | no | partial | no | The desk projects quotes only for spraying, combine harvest, till and drill (`observation.ts:572-575`, `protocol.ts:914-919`); the quote table iterates exactly those (`crew-plan.ts:8-13`). All-service quotes exist only inside the raw `get_contractor_market` result (`machinery.ts:1957-1987`). |
| Capacity scan / "find a week" | partial | partial | no | One shared 14-day strip uses the maximum remaining capacity across services (`crew-plan.ts:135-176`), rendered at `contractor-desk.tsx:477-514`; no per-service tile crew-days or acreage-aware scan. |
| Booking wizard Field -> Week -> Review | partial | partial | no | Three steps exist (`contractor-booking-wizard.tsx:89-104`), but services come only from desk quotes (`:37-40`), so tiling is absent; there is no offer field and no penalty row in the preview (`:106-134`). |
| Crew-days and total before booking | partial | partial | no | `contractor-plan.ts:48-69` computes acres x rate with a capacity row; crew-days are computed server-side (`hire-contractor.ts:493`) and never shown. |
| Field drainage panel | no | no | no | The field observation publishes `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked` and `outletControl` (`observe-views.ts:3007-3024`), but no component reads them; `water-desk.tsx:287-291` only prints whitelisted record fields. |
| Drainage overlay on the farm map | no | no | no | Field tiles carry id, label, crop, stage and acres only (`view-model.ts:32-38`); `farm-board.tsx:118-140` has no layer control. |
| Plan-queue contract card | partial | partial | partial | `plan-tray.tsx:35-118` shows generic chore entries held in memory (`plan.ts:13-21`); there is no persistent contract card with service, week, status or next action. |
| Post-job waterlogging report | no | no | partial | Journal lines keep only code, message and ignored args (`GameScreen.tsx:484-496`); `tileWaterloggingRelief` is returned by the tool (`hire-contractor.ts:1179-1181`) but `outcome-banner.tsx:213-236` renders no result details. |
| Installer standing meter | no | no | no | Band and score appear only as a wizard footnote (`contractor-booking-wizard.tsx:124-131`); the reputation exists in the engine (`hire-contractor.ts:1138-1153`). |
| Cancellation preview (25%, standing) | partial | partial | no | `cancellationPenaltyCents` is projected (`protocol.ts:908`) but never rendered; cancel is the raw `cancel_contractor_booking` tool in quick actions (`machinery.ts:1992-2055`). |
| Blowout and outlet repair path | partial | partial | partial | The alert names `repair_tile` (`observe-alerts.ts:1157-1164`) and tools exist (`infrastructure.ts:920-1046`; `water-operations.ts:281-339`), but they are reachable only through the tool index. |

Legend: yes = a dedicated, reachable surface; partial = only through a generic form, raw tool result or text line; no = absent.

## Gaps

- `contractor-desk.tsx:246-259`: the service grid's Book button only works for the one service that happens to claim the shared `hire_contractor` action, and it opens the form without a service prefill - the tile row is dead.
- `contractor-booking-wizard.tsx:37-40`: the guided wizard cannot book tile at all because the desk projection drops the `tiling` quote; `contractorWeekChoices` (`contractor-plan.ts:16-40`) is therefore never fed.
- `contractor-booking-wizard.tsx:106-134`: the review ticket shows cost and capacity but not crew-days, the drainage gain, weather risk or the 25% penalty as its own line.
- `field-desk.tsx:80-96`: the agronomy hint groups cover moisture, nutrients and pests, but nothing surfaces `tileInstalled`, `outletBlocked`, `tileConditionPct` or `pondDepthMm`; a drowning field reads as a generic moisture number.
- `water-desk.tsx:1146-1166`: drainage assets render as a flat record list with no field diagram, wet patches, outlet marker or service history.
- `journal-panel.tsx:346-362`: the blowout alert is a text line; the "Repair drainage" action it names is not a button, and the Alerts tab caps at ten entries.
- `GameScreen.tsx:484-496`: the journal discards result details, so the tile installed, waterlogging relief and locked cost never appear as a report.
- `suggestions.ts:97-341`: no suggestion ever mentions a wet field, the tile crew or a filling peak week; only alert-derived "Handle repair_tile" jargon can appear (`:291-305`).
- `onboarding.ts:6-23` and `tutorial.ts:70-107`: neither mentions contractors or drainage; the first-week objectives stop at plant / tend / harvest / sell / day 7.

## Proposed UX

- **Field card drainage chip.** Under the field summary in `selected-entity.tsx`, add a compact drainage strip: tile installed yes/no, wet-spot meter, outlet state (free / controlled / blocked), and a `Fix drainage` verb when waterlogged. The verb opens the tile crew drawer with the field prefilled; a second verb opens `get_drainage_status` in a read-only panel.
- **Drainage panel.** A small field diagram with wet patches as a hatch pattern plus "wet 38%" label, drainage lines once tiled, an outlet marker with a text state, and rows for moisture (mm), waterlogging days, last storm, tile condition %, effective mm/day and last service. The storm outlook is a labelled estimate with a band, not a fake exact number.
- **Contractor Board tile card.** Replace the generic row with a real card: tile-plow glyph, "Tile drainage installation", "Drains wet fields with buried tile", "$120-$300/acre depending on demand", next available week and a crew-day pill. It opens a drawer, not the generic form.
- **Crew drawer.** Headline facts, the 8-week quote strip for `tiling` with rate, booked share and crew-days left, a 9-week capacity scan that highlights weeks with room for this field's crew-days, a two-column "What this does" / "What this does not do" (does not remove a no-till plan, does not fix a blocked outlet by itself), and the standing band with one plain sentence.
- **Booking wizard.** Step 1 field list prefilled and annotated with wet days and frozen/already-tiled refusals inline; step 2 quote strip with crew-days per week and a disabled week reason; step 3 review with acres, crew-days, rate, total, expected drainage gain range, weather risk and the penalty. Offer stays optional and is capped at `>= quote` with the note "a higher offer never adds crew-days".
- **Contract card.** A persistent card per booking in the plan tray: service, field, week, acres, crew-days, locked cost, status chip and the next action ("Wait for crew week", "Inspect outlet", "Repair blown segment"). Between booking and completion it says "Booked - field still wet".
- **Post-job report.** On completion, a card: "Tile crew completed 42 acres on Field 3. Waterlogging 6 -> 0 days. Expected yield protection: high. Cost $5,040." with the field's moisture delta and a link to the journal expense.
- **Installer profile.** Standing band, honour/cancel counts and the sentence "Better standing means more crew-days in a tight week, not a lower price."
- **Map overlay.** An optional drainage layer toggled from the field card, drawing a hatched wet area and outlet pin; off by default for performance, remembered per session.

## Data and server needs

- `ContractorDeskView.quotes` (`protocol.ts:914-919`) should carry `tiling` (and the other services the engine already quotes at `observe-views.ts:4977-5013`), or a new `contractorMarket` projection should expose `contractorMarketView` rows (`machinery.ts:459-509`) with label, weeks, pool, booked, available crew-days and next week.
- A typed field-drainage slice on `TurnContext.fields`: the observation already has the values (`observe-views.ts:3007-3024`); the UI needs them documented rather than scavenged from `unknown`.
- `hire_contractor` dry-run details already include `bookingId`, `crewDays`, `quotedRatePerAcre`, `lockedCostCents`, `remainingCapacityPct`, `cancellationPct` and `cancellationPenaltyCents` (`hire-contractor.ts:672-698`); the ticket should read them instead of recomputing.
- The tile install result should include before/after waterlogging and ponding so the report can print a delta, not just `tileWaterloggingRelief` (`hire-contractor.ts:1179-1181`).
- Keep all quotes labelled as estimates; only `lockedCostCents` and the ledger line are settled. No new redaction is needed - crew pools are public.

## Accessibility

- Wet areas use a hatch pattern plus a percentage label, never colour alone; the outlet marker is an icon with a text state.
- The capacity strip (`game-ui.tsx:505-558`) currently renders marker state as a coloured dot only; add a visually hidden word per day and make the strip arrow-key navigable.
- The quote strip is a real table with captions, row headers and a text summary per row, like the existing desk table (`contractor-desk.tsx:395-460`).
- The booking dialog traps focus and returns it to the trigger; the confirm button announces total and penalty in a live region.
- Money is dollars with cents, rates "$120.00/acre", crew-days an integer, moisture in mm, standing a band word plus number.
- Reduced motion replaces water shimmer and count-ups with the final static values; the field diagram keeps the same information without animation.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card and understands that contractors have quotes and weeks; `Trafficable` and `Crew day` are already in the glossary (`glossary.ts:72-78`, `380-385`).
- **Likely misconception:** "booked means drained." The crew books capacity; tile is installed only when the work order completes, and the contract card must say "still wet" until then.
- **First success:** book one crew for one waterlogged field, then see the post-job report drop waterlogging from 6 days to 0 and soften the yield-risk badge.
- **Teaching order:** spot standing water, read the quote strip and capacity, book a week, then inspect the outlet and repair a blowout.
- **Safe practice:** the wizard previews total, expected gain and penalty, and nothing changes on the field until the crew completes - so a student can price the job without risking the farm.

## Usability risks

- **Booking a frozen or already-tiled field** - prevention: the wizard refuses inline at field selection with the engine's reason; recovery: the picker stays open and offers another field or season, never a paid dead end.
- **Raising the offer to conjure crew-days** - prevention: the offer field says a higher rate never adds capacity and the strip shows crew-days; recovery: the standing note explains that access comes from the relationship.
- **Losing the contract after a storm** - prevention: the contract card keeps a "blown out" status; recovery: the alert names the segment and offers `Repair drainage` with the engine cost.
- **Reading the expense as the benefit** - prevention: the report pairs cost with the waterlogging delta and yield protection; recovery: the field badge and journal link to the same record.
- **Trust risk: taking the quote as the final price** - prevention: the ticket labels rate and total as estimates and the ledger line as settled; recovery: the contract card shows the locked cost after booking.

## Emotional experience and pacing

- **Before:** worry - the field is drowning after spring storms and the crop is at risk.
- **During:** purposeful investigation, weighing weeks, weather risk and owning versus hiring, with the wet field diagram keeping the stakes visible.
- **After:** relief when the water table falls and the report shows the delta; a small sting when the outlet clogs - but with a clear repair path.
- **Peak and ending:** the crew finishing and the wet patches receding is the peak; the reconciled journal expense is the ending. Remove the feeling that money vanished without a field change.

## Juice and feedback moments

- **Week scanned** (Guided Farm 1 / Manual 1 / AI 0): the highlighted week shows rate, booked share and crew-days as text; reduced motion: same; sound: none.
- **Booking confirmed** (Guided Farm 2 / Manual 1 / AI 0): the contract card appears with the crew week and "still wet" note; reduced motion: static card; sound: calendar stamp, opt-in.
- **Job complete** (Guided Farm 3 at the first successful tile job / Manual 1 / AI 0): wet patches recede on the diagram and the report counts waterlogging from 6 to 0; reduced motion: final diagram with a highlight; sound: soft drain, opt-in.
- **Storm blowout alert** (Guided Farm 2 / Manual 1 / AI 0): the damaged segment is amber with a repair button and cost; reduced motion: static alert; sound: none.

## Open questions

- Should the drainage overlay be on by default for a waterlogged field, or only after the field is selected?
- Does the standing meter alone teach "standing buys crew-days, not a lower price", or does it need a side-by-side example?
- How likely should the first storm blowout be - early enough to teach repair, or late enough not to feel punitive?

## Acceptance criteria

- [ ] A student can complete the core task - get from a waterlogged field to a booked tile crew - without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 8-week tile quote strip and remaining crew-days are visible before booking.
- [ ] Confirmation shows field, acres, week, crew-days, total cost and the 25% cancellation penalty.
- [ ] After completion the field's drainage state visibly changes and the expense appears in the journal and inbox.
- [ ] A storm blowout or blocked outlet produces an actionable alert, not a silent loss.
- [ ] Paying more never increases available crew-days; standing changes capacity only.
- [ ] A full week explains itself and offers the next week with capacity.
- [ ] Cancelling previews the penalty and standing change, then reflects both.

## Core dependencies (out of scope)

- Water-table and drainage simulation fidelity, storm blowout probabilities, outlet maintenance intervals and crew-pool seeding are engine-owned (`tile-drainage.ts`, `contractor-capacity.ts`); this prompt assumes they exist and only asks that their outcomes be visible and honest.
- Tile spacing, depth and engineering choices would need core design work; the player buys a service, not a drainage design tool.
- Whether a booked crew completes automatically or through a scheduled work order is a scheduler decision, not a UI one.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `contractor-desk.tsx:246-259`: the service grid's Book button only works for the one service that happens to claim the shared `hire_contractor` action, and it opens the form without a service prefill - the tile row is dead. - still open
  - `contractor-booking-wizard.tsx:37-40`: the guided wizard cannot book tile at all because the desk projection drops the `tiling` quote; `contractorWeekChoices` (`contractor-plan.ts:16-40`) is therefore never fed. - still open
  - `contractor-booking-wizard.tsx:106-134`: the review ticket shows cost and capacity but not crew-days, the drainage gain, weather risk or the 25% penalty as its own line. - still open
  - `field-desk.tsx:80-96`: the agronomy hint groups cover moisture, nutrients and pests, but nothing surfaces `tileInstalled`, `outletBlocked`, `tileConditionPct` or `pondDepthMm`; a drowning field reads as a generic moisture number. - still open
  - `water-desk.tsx:1146-1166`: drainage assets render as a flat record list with no field diagram, wet patches, outlet marker or service history. - still open
  - `journal-panel.tsx:346-362`: the blowout alert is a text line; the "Repair drainage" action it names is not a button, and the Alerts tab caps at ten entries. - still open
  - `GameScreen.tsx:484-496`: the journal discards result details, so the tile installed, waterlogging relief and locked cost never appear as a report. - still open
  - `suggestions.ts:97-341`: no suggestion ever mentions a wet field, the tile crew or a filling peak week; only alert-derived "Handle repair_tile" jargon can appear (`:291-305`). - still open
  - `onboarding.ts:6-23` and `tutorial.ts:70-107`: neither mentions contractors or drainage; the first-week objectives stop at plant / tend / harvest / sell / day 7. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
