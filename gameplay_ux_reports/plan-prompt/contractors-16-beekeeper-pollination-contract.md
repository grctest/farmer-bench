# Beekeeper pollination contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the engine already times pollination offers to crop bloom, caps hives at living unreserved colonies, enforces one accepted contract per year and settles a real fee, and the Apiary desk has a Pollination tab, a bloom calendar and bee-hazard chips, but the player never sees an offer board, hive-count stepper, accept preview, contract inspector or settlement card, and the accept form does not even carry the offer, hive count, field or crop the engine requires.

## What the prompt asks for

- Rent living colonies from a neighbour apiary for a bloom window and see pollination improve when the timing is right.
- Make the deal legible: per-hive fee, living-colony capacity, recommended hive count for the crop and acres, one contract per field per year.
- Be honest about timing: a late accept may pay but not pollinate, and the bloom-confidence label says which case you are in.
- Teach the trade-off: rented colonies stop contributing on-farm.
- Protect the bees: warn before spraying a blooming field near rented hives, with a dusk-spray or cancel choice.
- Settle the fee once and show it in cash and NAV; a cancel or lapse returns colonies with no phantom charge.
- Guided Farm: a Willow Creek Apiary neighbour marker with a relationship meter, an offers board, a bloom timeline on the field card, a hive stepper, a contract inspector, a settlement card and a spray bee-hazard warning.
- Manual: `manage_bees` actions `offers`, `accept_contract`, `inspect_contracts`, apiary holdings and colony lots, field bloom data, and the ledger contract fee.
- AI cockpit: a trace of reading offers, checking bloom and living colonies, accepting one contract, verifying placement and reconciling settlement, with a decision line recording the bloom-confidence string.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bloom context for hives and fields | partial | partial | partial | Bloom tab with `DateWindow` (`apiary-desk.tsx:437-566`); bloom windows from hive calendars (`apiary-plan.ts:444-480`); field nectar rows and mown-forage blackout alert (`apiary-desk.tsx:448-475,512-546`). |
| Neighbour apiary identity, distance, standing | no | no | no | "Willow Creek Apiary" is a community catalog entry (`catalog/data/community/neighbours.json:30`); the only readout is the Apiary channel in the Neighbours desk (`neighbours-desk.tsx:739-797`), with no distance, standing meter or map marker. |
| Browse offers with window, hives and fee | no | partial | partial | Offers are generated with `requiredHives` and `maxHives` (`registry-apiary-contracts.ts:121-122,161-183`) but no frontend renders them; the `offers` action is a dropdown entry only (`action-fields.ts:245-259`). |
| Recommended hives and coverage | no | no | no | `requiredHives` per offer (`registry-apiary-contracts.ts:187`) and `requiredHivesPerAcre` (`bees.ts`) are never shown; no stepper or coverage bar exists. |
| Hive-count control bounded by living colonies | no | no | no | The form has only `action` and an optional `colonyId` (`action-fields.ts:840-846`); `hiveCount` is a raw text input that the engine validates (`registry-apiary-contracts.ts:351-352,418-430`). |
| Accept preview with total fee and deposit | no | partial | no | The engine posts a 25% booking deposit (`apiary-booking-fee.ts:4`; `registry-apiary-contracts.ts:456-472`); the generic action dialog previews only what the tool returns, with no offer math. |
| One contract per field per year | partial | partial | no | Enforced as `DUPLICATE_YEAR` (`registry-apiary-contracts.ts:404-431`), but no pre-check and no `language.ts` copy for the code. |
| Bloom-confidence label | no | no | no | Offers carry window and settlement-risk fallbacks (`registry-apiary-contracts.ts:34-49,200-206`); the only caveat in the UI is "edges are estimates" on the bloom calendar (`apiary-desk.tsx:498-501`). |
| On-farm contribution trade-off | no | no | no | Rented colonies are excluded from on-farm foraging (`bees.ts` `activePollinationContractColonyIds`), but the Apiary header shows only totals (`apiary-desk.tsx:861-887`) with no drop or why note. |
| Contract inspector and settlement card | no | partial | no | Contract records appear as raw `record.id` plus label in a mono list (`apiary-desk.tsx:717-726`); no field, colonies, window, fee, confidence or settlement line. |
| Spray bee-hazard warning before confirm | partial | partial | no | Pollinator notices and bloom alerts (`sprayer-hygiene-card.tsx:62-69,270-310`); the field risk chip shows `bee hazard` (`crop-plan.ts:266-289`); neither is a pre-commit warning tied to rented hives. |
| Cancellation and lapse handling | no | partial | no | `cancel_contract` is in the dropdown (`action-fields.ts:258`) and refunds the deposit (`registry-apiary-contracts.ts:296-330`); the fee outcome is never stated before confirming. |
| AI decision line on bloom confidence | no | no | partial | Generic trace rows (`decision-trace-panel.tsx:44-60`); `manage_bees` maps to no decision domain (`decision-trace.ts:3-80`). |

## Gaps

- The Pollination tab is a status list, not a contract desk: overlap days per colony and up to twelve contract records by id (`apiary-desk.tsx:659-732`), with no offer cards, expiry chips, hives available or fee per hive.
- `accept_contract` is offered in the dropdown (`action-fields.ts:257`) but the form cannot supply `offerId`, `hiveCount`, `fieldId` or `cropId` (`action-fields.ts:840-846`), which are exactly what the handler reads (`registry-apiary-contracts.ts:346-352`); the player cannot complete a valid accept without typing raw arguments.
- `inspect_contracts` is supported by the engine (`registry-apiary-contracts.ts:219-224`) but omitted from the `beeAction` list (`action-fields.ts:245-259`), so an accepted contract is not inspectable from a control.
- No bloom-confidence string exists in the UI, so "Crop in bloom", "Projected bloom", "Calendar estimate" and "Nectar-season estimate" cannot be compared before accepting, and no line records what was earned at settlement.
- No preview of the booking deposit versus the balance at settlement, and no cash-after line; a student cannot tell what is charged now from what is charged later.
- The on-farm contribution drop is invisible and unexplained, so a rented colony leaving the farm's forage count reads as a bug rather than a trade-off.
- Capacity and duplicate failures are raw codes: `OVER_CAPACITY`, `DUPLICATE_YEAR`, `POLLINATION_WINDOW_ELAPSED` and `STALE_OFFER` (`registry-apiary-contracts.ts:396-430`) have no `language.ts` entries.
- Spray protection is post-hoc: the sprayer card lists existing notices and the field chip flags bloom hazard, but the spray confirm has no bee-hazard step with a yield factor and a dusk choice.
- No settlement card reconciles the posted fee with fulfilled colonies, bloom overlap, delivery basis or settlement risk.
- The Apiary channel says "Preview only; accept contracts through the action desk" (`neighbours-desk.tsx:795-797`) while the action desk offers no usable accept path - the two screens point at each other.
- The only apiary suggestion is hive care (mites, water, splits) (`suggestions.ts:285-307`); a bloom opening or an expiring offer never prompts.

## Proposed UX

- **Willow Creek Apiary card (Neighbours + map):** name, "Beekeeper", "0.6 km west", a relationship meter starting at 50, living colonies and a plain note that the apiary is a neighbour and the contract is the service. A `Browse pollination offers` verb opens the Apiary desk's Pollination tab.
- **Pollination board:** offer cards, one per field-crop window, with the bloom window as dates, `X days left`, `N of 30 hives available`, `$Y/hive`, the recommended count and an `Offer expires` chip; filter by field and crop.
- **Bloom timeline:** a horizontal strip on the field card and in the accept wizard showing green-up, bloom start and end, and the contract window, with a text confidence label and no colour-only bands.
- **Hive stepper:** a bounded spin button (whole hives, min 1, max living unreserved colonies) defaulted to the recommended count, announcing "12 of 30 hives, recommended 14", with a coverage bar ("0.5 hives/acre recommended for canola") and the note that more hives raise coverage, not the per-hive fee.
- **Accept preview:** field and crop, per-hive fee x hives = total, `Deposit now` versus `Balance at settlement`, cash before -> after, colonies left, the one-contract-per-field check, the on-farm contribution before -> after, the bloom-confidence label and the cancellation terms - all before the confirm button.
- **Accept receipt (in-dialog):** colonies reserved, hives placed, total fee, deposit posted, confidence recorded, on-farm colonies before -> after, with `Do another` and `Done`.
- **Contract inspector:** short contract id, field, crop, colonies assigned, placement status, window, fee posted, the settlement-risk label actually recorded, and `Cancel contract` with the fee outcome stated before confirming.
- **Settlement card:** fee line posted once, fulfilled colonies, bloom overlap days, delivery basis, pollination result and a NAV note; a missed bloom shows an honest "no flowering overlap" line with the confidence string.
- **On-farm contribution note:** the Holdings apiary card drops by the rented colonies while the contract runs, with "N colonies are working the neighbour's fields until the contract settles".
- **Spray bee-hazard step:** inside the spray confirm for a blooming field with hives nearby, show the hive proximity, the expected yield factor and `Spray at dusk` versus `Cancel`, and repeat the warning in the confirm summary.
- Primary flow: notice low pollination -> open the board -> compare offers -> set hives -> read the preview -> accept -> see colonies placed -> protect from spray -> read the settlement and the confidence earned.

## Data and server needs

- Add a `pollination` projection to `TurnContext`: offers (offerId, fieldId, cropId, startDay, endDay, feeCentsPerHive, maxHives, requiredHives, acres, settlementRisk, observationOnly) and contracts (id, status, colonyIds, fieldId, feeCentsPerHive, feeCentsPosted, depositCents, bloomOverlapDays, deliveryBasis, settlementRisk, settlementCents, confidenceEarned), sourced from `state.apiaryContracts` and `pollinationOffers` rather than rebuilt in the browser.
- Publish the bloom-confidence string per field from the phenology stage so the UI never invents a probability or a date.
- Project the neighbour apiary entry (name, distance, bearing, standing) into the map and the Neighbours desk, and add a standing band only if the relationship is meant to price terms.
- Surface the pollination factor and the rented-colony contribution from the field observation on the field card and in the apiary header.
- Add a settled-contract receipt view keyed by contract id so the journal can link to it.
- Add `inspect_contracts` to the curated `beeAction` options, and map every contract error code to player copy with the next action in `language.ts`.

## Accessibility

- The bloom strip carries text dates and the confidence label; colour bands are decoration only.
- The hive stepper is a real spin button with min, max, step and an announced recommended value; the coverage bar has a text equivalent.
- Money per hive and total in dollars with grouped digits; acres and hives are integers; the deposit is labelled as paid now and the balance as settled later.
- The bee-hazard warning is announced and repeated in the confirm summary; the dusk-spray choice is a labelled radio group, not a colour.
- Reduced motion replaces flying-bee animation and settling hive icons with a static icon and a count.
- Contract cards expose every number as text for screen readers, and the accept dialog is labelled with focus on the field picker, arrow-key adjustment on the stepper, Escape with a discard guard, and focus return to the offer card.
- At 360 px the offer card, bloom timeline and stepper stack in one column with no horizontal overflow, and every tap target (stepper +/-, offer card, `Spray at dusk`) is at least 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has a pollination-sensitive crop approaching bloom and either owns hives or can see an apiary on the map.
- **Likely misconception:** "paying for colonies guarantees pollination." The confidence label and the settlement risk are shown before acceptance, and the settlement card repeats what was actually earned.
- **First success:** accept one contract for one field at the recommended hive count, see colonies placed, and read the settlement.
- **Teaching order:** bloom timing, hive capacity and per-hive fee, the on-farm contribution trade-off, then spray protection.
- **Safe practice:** the accept preview shows the fee, the colonies placed and the foraging drop before anything is reserved; cancelling before the window states the refund policy.

## Usability risks

- **Renting more hives than exist** - prevention: the stepper caps at living, unreserved colonies and shows the cap; recovery: "There are only N colonies available. Reduce the hive count or wait for a new offer."
- **Accepting late and paying for no pollination** - prevention: the preview warns "The bloom may be over; colonies may not pollinate" and needs a deliberate confirm; recovery: the inspector records the confidence actually earned.
- **Forgetting the one-contract-per-field rule** - prevention: the preview checks the year's existing contract; recovery: the duplicate message links to the existing contract.
- **Spraying a blooming field near rented hives** - prevention: the warning appears before confirmation with the yield factor; recovery: the dusk-spray or cancel choice.
- **A stepper stuck at zero with no explanation** - prevention: when all colonies are reserved, the max reads 0 with the reason and Accept is disabled in view; recovery: the card links to the next offer or the apiary card.
- **Trust risk - the deposit read as the full fee** - prevention: `Deposit now` and `Balance at settlement` are separate labelled lines; recovery: the settlement card reconciles both against the ledger.

## Emotional experience and pacing

- **Before:** hope - the pumpkins are flowering and the bees are not enough.
- **During:** a careful negotiation over timing, hive count and what the farm gives up.
- **After:** satisfaction when fruit set improves at settlement, or an honest lesson when the bloom was missed.
- **Peak and ending:** colonies appearing on the field is the peak; the settlement card with the earned confidence string is the ending. Remove any feeling that a paid contract is guaranteed pollination.

## Juice and feedback moments

- **Colonies placed** (level 2): hive icons settle onto the field card and "Rented colonies: N" updates; reduced motion: static count; sound: soft buzz, opt-in.
- **Settlement** (level 3, milestone): the fee line posts once and the pollination result appears with the confidence string; reduced motion: final values; sound: none.
- **Spray bee-hazard warning** (level 1): the warning line appears before confirm with the yield factor; reduced motion: same; sound: none.
- **On-farm contribution drop** (level 1): the apiary card shows the lower colony count with a why note; reduced motion: same; sound: none.

## Open questions

- Do students understand that rented colonies stop working their own farm, or does it feel like a bug until explained?
- Is the bloom-confidence label enough to communicate risk, or does it need an explicit probability range?
- Should the recommended hives per acre be adjustable, and does the coverage bar carry that lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can rent hives for a blooming field and see colonies placed without reading an offer id format.
- [ ] The per-hive fee, hive count and total are shown before accepting, with the deposit distinguished from the balance.
- [ ] Capacity reflects living colonies and cannot be exceeded.
- [ ] One contract per field per year is enforced with a helpful message.
- [ ] The bloom-confidence label is visible before acceptance and recorded at settlement.
- [ ] On-farm hive contribution visibly drops while colonies are rented.
- [ ] Spraying a blooming field with hives nearby warns before confirmation.
- [ ] The fee posts once, is inspectable in the contract and the journal, and counts in NAV.
- [ ] A cancelled contract returns colonies and leaves no phantom charge.
- [ ] No raw tool name, offer id or JSON appears on the pollination board; ids live only in hover titles or the inspector disclosure.
- [ ] The accept wizard is keyboard-complete, works at 360 px, and its preview shows fee, cash after, colonies left and the on-farm contribution given up before confirm.

## Core dependencies (out of scope)

- Pollination yield math, colony health, apiary seams and bloom estimation from GDD are engine-owned; the UX makes their state legible.
- The live per-hive fee calibration and hive asset value come from calibrated livestock data; the UI must not hardcode a different price.
- Whether standing with the apiary should change contract terms is a core rule; the UX only reports the relationship honestly.
- NPC apiary supply pressure is explicitly unmodelled (`apiary-plan.ts:565-570`), so no neighbour hive count can move prices until the arena models it.
