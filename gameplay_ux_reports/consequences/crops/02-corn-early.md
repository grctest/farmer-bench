# Corn (early hybrid) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/02-corn-early.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a player experience. The dashboard publishes generic crop facts - catalog flags and pollination effect (`src/_astro/src/game/crop-plan.ts:566-606`), planting windows (`:642`), GDD and stage as table cells (`src/_astro/src/components/game/field-desk.tsx:225-233`, `:783-827`), and buyer standing/discounts (`src/_astro/src/game/lot-quality.ts:57-73`) - but there is no hybrid comparison card, no frost-escape meter, no 55% disease rating surface and no identity-preserved sale gate. The `plant` verb takes no hybrid choice (`src/_astro/src/game/action-catalog.ts:159-167`). A student cannot see what the premium bought, so the central trade-off of the prompt is invisible.

## What the prompt asks for

- Baseline: hybrid identity (95RM), 1,250 GDD, Sep 5-Oct 15 harvest window, 195 bu/ac ceiling, 55% disease rating, seed premium and frost-pocket exposure.
- Trigger: planted after May 5 so escape is spent, chill/frost before VT, unmanaged disease, no harvest by Oct 15 or a damp bin.
- Immediate damage: stand loss/chill stunt, infection pressure, compaction or a lot with corn's moisture profile.
- Delayed degradation: earlier-window yield loss, frost/crusting, heat/drought, the 55% disease loss, shatter/lodging and night spoilage under visible bounds.
- Spread: neighbouring full-season corn, shared combine, bin and the IP corn buyer.
- Persistence: stand failure, seedbank, pathogen pressure, wet lot and seed premium survive the year boundary.
- Observation: lost frost escape, chill risk, disease pressure, drydown forecast or wet bin with the action that still helps.
- Recovery: price replant, spray, drying and aeration once, keeping the lower ceiling and residual damage visible.
- Refusal: trace the lot at 460¢/bu through every outlet, including the IP buyer, with sample-grade and off-type refusals.
- Settlement: reconcile seed premium, inputs, fuel, drying, inventory, cash and NAV exactly once.
- Show GDD/ceiling/disease/price/window for both hybrids side by side; field values become read-only after choice.
- Keep the escape countdown and projected yield labelled estimates; a bin without moisture says "not measured".

## Current UX support

Legend: yes = dedicated player surface; partial = generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hybrid chooser: early vs full-season comparison | no | no | no | catalog crop flags `src/_astro/src/game/crop-plan.ts:566-606`; no chooser in `crop-desk.tsx` or `field-desk.tsx` |
| GDD / ceiling / disease rating / premium / window rows | partial | partial | no | `standGddAccrued` `src/_astro/src/components/game/field-desk.tsx:225-233`; `plantingWindows` `crop-plan.ts:642` |
| Frost-escape meter and "escape spent" in words | no | no | no | frost pocket offset `field-desk.tsx:1098`, `:1290`; no countdown surface |
| Plant date bounded with escape live | no | no | no | `plant` verb has no date input `src/_astro/src/game/action-catalog.ts:159-167` |
| Disease card with 55% rating and labelled spray window | no | no | no | pest pressure chip `src/_astro/src/components/game/field-stand-card.tsx:383-393`; `spray` `action-catalog.ts:235-243` |
| Stand failure / chill stunt / replant verdict | partial | partial | no | `StandCard` `field-stand-card.tsx:440-541`; crust and population gauge `:482-540` |
| Harvest window and drydown forecast | partial | partial | no | readiness moisture estimate `src/_astro/src/components/game/crop-desk.tsx:2086-2123` |
| Grain bin moisture / heat / spoilage | yes | partial | no | `storage-desk.tsx:251-313`, lot table `:847-869` |
| IP eligibility and identity gates on sale | partial | partial | no | `settle-specialty` `action-catalog.ts:779-784`; buyer standing `lot-quality.ts:66-73`; no IP gate row |
| Sample-grade / off-type refusal with release | partial | partial | no | sample-grade flag `lot-quality.ts:182-184`, `:547-548`; `SaleGateBanner` `sale-gate-banner.tsx:48-140` |
| Receipt with premium, deduction and identity checks | partial | partial | no | `Stage` `action-dialog.tsx:115`; receipt `:1043-1085` |
| History with seed premium and pathogen chain | partial | partial | no | journal `journal-panel.tsx:129`; no hybrid line in field history |
| Year-boundary carry-over of premium / ceiling / pathogen | no | no | partial | current-session History `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |
| Empty state naming the early seed | no | n/a | n/a | generic crop empty states in `crop-desk.tsx`; Shop seeds tab `shop-dialog.tsx:273` |

## Gaps

- No chooser exists. The prompt's two comparison cards have no counterpart: catalog crop flags are read in `crop-plan.ts:566-606`, but `FieldDesk` only prints a crop badge (`field-desk.tsx:462-464`) and `StandCard` a crop badge (`field-stand-card.tsx:462-464`).
- No escape meter. Frost pocket data exists (`field-desk.tsx:1098`, `:1290`) but is a microclimate row, not a countdown from plant date against the optimum.
- No disease rating surface. Pest pressure and threshold are shown (`field-stand-card.tsx:383-393`), but the 55% hybrid rating and the labelled spray window are not - so a wet July's penalty is unexplainable.
- The plant verb cannot carry a hybrid: `extraInputs` are `machine_id` and `operator` only (`action-catalog.ts:159-167`), and no field value is set read-only after a choice.
- IP is a settlement verb, not a visible gate: `settle-specialty` exists (`action-catalog.ts:779-784`) and buyer standing is modelled (`lot-quality.ts:66-73`), but the sale gate has no IP eligibility row and no off-type reason in words.
- The ceiling is not distinguished from an estimate: `readiness.moisture` is explicitly labelled estimate (`crop-desk.tsx:2089`), but there is no 195 bu/ac cap label anywhere.
- Year-boundary carry-over of premium and pathogen pressure is not surfaced; History is current-session only (`animals-desk.tsx:2130-2135`).
- Raw ids print as labels (`lot.lotId` `storage-desk.tsx:190`) and the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`); buttons are 28 px (`button.tsx:25`).

## Proposed UX

**Mode presentation.** Guided Farm treats the hybrid chooser as a level-1 decision surface - two calm comparison cards, no motion behind the numbers - and reserves level 3 for a frost that spares the hybrid and the IP ticket; the escape meter is level 2 with a text label. Manual exposes hybrid, plant, spray and IP-settlement forms at level 1 (`src/_astro/src/game/action-catalog.ts:159`, `:235`, `:779`), with the premium and ceiling visible as settled values and no celebratory feedback. The AI cockpit shows hybrid choice, calls and rejected codes as status and log lines (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1 and with no implication that one hybrid is "better" for the model. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and chooser:** Crops desk → "Choose a hybrid" opens two comparison cards, early vs full-season, each with GDD, ceiling, disease rating, seed price and harvest window. Two cards stack at 360 px while keeping labels; each accessible name matches its visible numbers. Choosing one opens the field page with those values read-only and a receipt showing the premium paid and the escape at the chosen date.
- **Frost-escape card (new):** days of escape left computed from plant date, with "escape spent" in words before commit, and a nightly update that shows whether the hybrid still beats full-season corn to frost. Keep it an estimate with a text label (`crop-desk.tsx:2089` pattern).
- **Field page (reuse `StandCard`, `FieldDesk`):** stage, GDD to 1,250, stand, disease pressure, moisture and the Oct 15 harvest deadline; chill at V5 names the cause and the remaining action.
- **Disease card (reuse `spray` verb):** 55% rating, current pressure and the labelled spray window; disabled spray rows keep the reason under the control (`action-inputs.tsx:221-223`).
- **Harvest and bin (reuse `readiness.moisture`, `StorageDesk`):** harvest inside the window creates a lot capped at the ceiling; the bin shows moisture, heat, mycotoxin risk and days held; Dry/Aerate receipts show points removed and shrink.
- **IP sale gate (reuse `SaleGateBanner`, `buyerComparison`, `settle-specialty`):** an "IP eligible" row with identity gates named on disabled rows; refusal receipt names the failed gate; fallback to spot stays selectable. The preview shows IP vs spot price and cash after.
- **Records and plan queue:** stage choose → plant → scout → harvest → dry; a skipped aeration duty appears in `WorkOrdersDesk`; History keeps the premium and pathogen lines. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs hybrid identity, GDD target, ceiling, disease rating, premium, harvest window, plant date and frost-escape days, plus chill/frost events and IP gate results.
- Publish a hybrid-picker input on the `plant` verb and a comparison projection for both hybrids under the same weather seed; the UI cannot derive GDD or a disease rating.
- Publish IP eligibility and the failed gate on the sale response so the receipt can name it rather than show a code.
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: Crops desk → hybrid chooser → field → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Escape meter, disease rating and IP status are icon + text; the meter carries days as text, not only an amber bar.
- Numbers in bu/ac, GDD, %, ¢/bu and dollars in tabular figures; estimate style differs from settled values (`crop-desk.tsx:2089`).
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); plant and sell need 44 px.
- At 360 px the two hybrid cards stack with comparison labels intact; no horizontal overflow.
- Reduced motion: escape countdown stops; no flashing on frost; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with hybrid chooser and sale dialogs open; each card's accessible name matches visible GDD, ceiling and rating.

## Player mental model and learnability

- **Prerequisites:** shorter-season crops escape frost but yield less; a lower ceiling and weaker disease rating are real trade-offs.
- **Likely misconception:** "early hybrid means planting date is optional." The escape meter must show that a late planting gives the advantage away.
- **First success:** harvesting before first frost while full-season corn is still green.
- **Teaching order:** hybrid choice → date/escape → chill and frost → disease → harvest window → IP sale → year-boundary pressure.
- **Safe practice:** Practice mode with both hybrids side by side under one weather seed.

## Usability risks

- **The hybrid is treated as strictly better than corn** - prevention: chooser shows lower ceiling, 55% rating and premium; recovery: comparison stays reachable from the field page.
- **The escape is spent without a warning** - prevention: meter turns amber and says "escape spent" before optimum closes; recovery: field card names remaining options.
- **The IP refusal looks arbitrary** - prevention: sale gate lists identity gates and release action; recovery: lot history shows cause.
- **The 195 ceiling is read as a forecast** - prevention: label it a cap, not an estimate; recovery: settled harvest replaces it.
- **Trust risk: premium and ceiling are settled facts while yield is an estimate** - prevention: distinct labels; recovery: receipt separates premium and deductions.
- **Disabled IP outlet with invisible reason** - prevention: keep row listed with the failed gate in text (`action-inputs.tsx:221-223`); recovery: spot fallback selectable.

## Emotional experience and pacing

- **Before:** a gambler's confidence - the premium should pay for itself.
- **During:** attention to the escape meter and disease card; decision surfaces at juice level 1.
- **After:** vindication or the specific ache of a bet that did not pay.
- **Peak and ending:** the frost that spares the hybrid is the peak; the year-boundary pathogen review is the ending. Remove smugness, keep the lesson.

## Juice and feedback moments

- **Escape meter closes** (level 2): meter slides to amber with days counting down; reduced motion: static amber meter; sound: none.
- **Frost passes over** (level 3): field card shows neighbour frosted, hybrid standing; reduced motion: static comparison; sound: soft wind, opt-in.
- **IP lot settles** (level 3): ticket shows premium and deductions separately; reduced motion: final ticket; sound: one chime, opt-in.

## Open questions

- Should the hybrid comparison be a permanent card or only a planting-time dialog?
- How harsh should the 55% disease rating feel before students stop choosing the hybrid?
- Does the IP premium teach identity preservation better than the refusal does?
- Can the escape meter be honest when frost timing is a forecast?

## Acceptance criteria

- [ ] A student can compare hybrids, plant both and harvest one without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Chooser shows ceiling, disease rating and premium beside full-season corn.
- [ ] Escape meter shows when the advantage is spent.
- [ ] Chill/disease events name the cause and remaining action.
- [ ] IP refusal consumes the same identity truth at every outlet.
- [ ] Premium and lower ceiling survive the year boundary.
- [ ] Field values are read-only after the hybrid choice.
- [ ] Plant preview shows escape left (or "escape spent") before commit; date bounded.
- [ ] IP sale preview shows IP and spot prices and gates; refusal names failed gate.
- [ ] Chooser at 360 px has no horizontal overflow and 44 px targets.

## Core dependencies (out of scope)

- Hybrid GDD, disease rating, ceiling, alias targets, planting window and frost model are catalog/engine truth; the UI displays them.
- IP settlement, contract fallback and off-type gates are engine settlement; the UI cannot relabel a lot.
- Year-boundary carry-over of premium and pathogen pressure depends on engine persistence; unpublishable values stay unavailable.
- A hybrid picker and comparison projection must be published through the tools endpoint; a client-only chooser would invent values.
