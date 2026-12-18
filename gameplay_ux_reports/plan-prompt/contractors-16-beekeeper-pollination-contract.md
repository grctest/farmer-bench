# Beekeeper pollination contract - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-16-beekeeper-pollination-contract.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. The engine times pollination offers to crop bloom, caps hives at living unreserved colonies, enforces one accepted contract per year and settles a real fee, and the Apiary desk has a Pollination tab, a Bloom tab and bee-hazard chips, but the player never sees an offer board, hive-count stepper, accept preview, contract inspector or settlement card. The accept form remains the central hole: `manage_bees` renders only an `action` dropdown and an optional `colonyId` (`src/_astro/src/game/action-fields.ts:876-882`) while the handler requires `offerId`, `hiveCount`, `fieldId` and `cropId` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:346-356`), so a valid accept cannot be completed from the form - and the one colony field that does exist is ignored by the accept path, which picks colonies itself from the apiary. No previously reported gap is fixed this run. What is observable: the Neighbours Apiary channel lists per-colony pollination contracts with overlap days, delivery basis and settlement risk (`src/_astro/src/components/game/neighbours-desk.tsx:778-802`), the `manage_bees` description names "list, accept and cancel_contract seasonal pollination offers" (`src/farmbench/tools/livestock/apiary.ts:49-51`), and the Pollination tab still shows contracts only as raw id + label (`src/_astro/src/components/game/apiary-desk.tsx:719-726`).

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
| Bloom context for hives and fields | partial | partial | partial | Bloom tab with `DateWindow` (`src/_astro/src/components/game/apiary-desk.tsx:438-567`); bloom windows from hive calendars (`src/_astro/src/game/apiary-plan.ts:433-455`); field nectar rows and mown-forage blackout alert (`apiary-desk.tsx:449-477,513-546`). |
| Neighbour apiary identity, distance, standing | no | no | no | "Willow Creek Apiary" is a community catalog entry with 0.6 km west and standing 50 (`src/farmbench/catalog/data/community/neighbours.json:27-38`); the Apiary channel in the Neighbours desk shows hive/honey/price/contracts only (`src/_astro/src/components/game/neighbours-desk.tsx:743-806`), with no distance, standing meter or map marker. |
| Browse offers with window, hives and fee | no | partial | partial | Offers are generated with `requiredHives`, `maxHives`, fee per hive and settlement risk (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:59-208`) but no frontend renders them; `offers` is a dropdown entry only (`src/_astro/src/game/action-fields.ts:249-263`). |
| Recommended hives and coverage | no | no | no | `requiredHives` per offer (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:121-123,186-187`) and `requiredHivesPerAcre` (`src/farmbench/engine/bees.ts:641-649`) are never shown; no stepper or coverage bar exists. |
| Hive-count control bounded by living colonies | no | no | no | The form has only `action` and an optional `colonyId` (`src/_astro/src/game/action-fields.ts:876-882`); `hiveCount` is validated by the engine (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:347-350,414-427`). |
| Accept preview with total fee and deposit | no | partial | no | The engine posts a 25% booking deposit (`src/farmbench/engine/apiary-booking-fee.ts:4`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts:467-480,520-539`); the generic action dialog previews only what the tool returns, with no offer math. |
| One contract per field per year | partial | partial | no | Enforced as `DUPLICATE_YEAR` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:380-392,452-466,542-551`), but no pre-check and no player copy for the code. |
| Bloom-confidence label | no | no | no | Offers carry a `settlementRisk` string (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:124-129,203-205`); the only caveat in the UI is "edges are estimates" on the bloom calendar (`src/_astro/src/components/game/apiary-desk.tsx:499-502`). |
| On-farm contribution trade-off | no | no | no | Rented colonies are excluded from on-farm foraging (`src/farmbench/engine/bees.ts:740-815`), but the Apiary header shows only totals (`src/_astro/src/components/game/apiary-desk.tsx:862-888`) with no drop or why note. |
| Contract inspector and settlement card | no | partial | no | Contract records appear as raw `record.id` plus label in a mono list (`src/_astro/src/components/game/apiary-desk.tsx:719-726`); no field, colonies, window, fee, confidence or settlement line. |
| Spray bee-hazard warning before confirm | partial | partial | no | Pollinator notices and bloom alerts (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:64-71,328-333`); the field risk chip shows `bee hazard` (`src/_astro/src/game/crop-plan.ts:286-311`); neither is a pre-commit warning tied to rented hives. |
| Cancellation and lapse handling | no | partial | no | `cancel_contract` is in the dropdown (`src/_astro/src/game/action-fields.ts:262`) and refunds the deposit (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:287-344`); the fee outcome is never stated before confirming. |
| AI decision line on bloom confidence | no | no | partial | Generic trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:48-57`); `manage_bees` maps to no decision domain (`src/_astro/src/game/decision-trace.ts:5-21` and the prefix list that follows). |

## Gaps

- The Pollination tab is a status list, not a contract desk: overlap days per colony and up to twelve contract records by id (`src/_astro/src/components/game/apiary-desk.tsx:660-733`), with no offer cards, expiry chips, hives available or fee per hive.
- `accept_contract` is offered in the dropdown (`src/_astro/src/game/action-fields.ts:261`) but the form cannot supply `offerId`, `hiveCount`, `fieldId` or `cropId` (`action-fields.ts:876-882`), which are exactly what the handler reads (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:346-356`); the player cannot complete a valid accept without typing raw arguments.
- `inspect_contracts` is supported by the engine (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:219-225`) but omitted from the `beeAction` list (`src/_astro/src/game/action-fields.ts:249-263`), so an accepted contract is not inspectable from a control.
- No bloom-confidence string exists in the UI, so "Crop in bloom", "Projected bloom", "Calendar estimate" and "Nectar-season estimate" cannot be compared before accepting, and no line records what was earned at settlement.
- No preview of the booking deposit versus the balance at settlement, and no cash-after line; a student cannot tell what is charged now from what is charged later.
- The on-farm contribution drop is invisible and unexplained, so a rented colony leaving the farm's forage count reads as a bug rather than a trade-off.
- Capacity and duplicate failures are raw codes: `OVER_CAPACITY`, `DUPLICATE_YEAR`, `POLLINATION_WINDOW_ELAPSED` and `STALE_OFFER` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:369-427`) have no player copy.
- Spray protection is post-hoc: the sprayer card lists existing notices and the field chip flags bloom hazard, but the spray confirm has no bee-hazard step with a yield factor and a dusk choice.
- No settlement card reconciles the posted fee with fulfilled colonies, bloom overlap, delivery basis or settlement risk.
- The Apiary channel says "Preview only; accept contracts through the action desk" (`src/_astro/src/components/game/neighbours-desk.tsx:803-805`) while the action desk offers no usable accept path - the two screens point at each other.
- The only apiary suggestion is hive care (mites, water, splits) (`src/_astro/src/game/suggestions.ts:283-305`); a bloom opening or an expiring offer never prompts.
- The `manage_bees` description advertises accepting pollination offers (`src/farmbench/tools/livestock/apiary.ts:49-51`), but the form behind that button has no offer or hive inputs, so the promise and the control disagree.
- The Pollination tab reads contracts from generic `context.records` matched by a regex on kind/id (`src/_astro/src/components/game/apiary-desk.tsx:672-674`), so a contract whose record kind does not mention contract/pollinat/apiary silently disappears.
- (new) The `colonyId` field that does exist in the `manage_bees` form is ignored by `accept_contract`, which chooses colonies itself from the living queue (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:426-440` versus `src/_astro/src/game/action-fields.ts:876-882`), so the only hive input the player can set has no effect on the contract.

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
- Add `inspect_contracts` to the curated `beeAction` options and add `offerId`, `hiveCount`, `fieldId` and `cropId` inputs to the `manage_bees` form (`src/_astro/src/game/action-fields.ts:876-882`), with player copy for every contract error code.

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
- NPC apiary supply pressure is explicitly unmodelled (`src/_astro/src/game/apiary-plan.ts:554` labels the channel honestly), so no neighbour hive count can move prices until the arena models it.
