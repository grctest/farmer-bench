# Identity-preserved / malting-barley contract grower - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md`. Focus: the Guided Farm experience of a specialty-grain contract enterprise over a full season.

## Player fantasy

You grow grain to a spec, not just a grade. The maltster wants a variety, a protein band, a clean bin and a paper trail - and pays a premium for all four. You want to feel like a contract grower running a tight identity chain: approved seed, refuge, a clean sprayer, an isolated field, a sampled lot, and a settlement that either pays the premium or tells you exactly which gate failed.

## Goals

- **Read the programme**: terms, approved seed, premium, delivery schedule and required documents before signing anything.
- **Sign and file**: one specialty contract, and only documents that are actually published for it.
- **Start from identity**: order refuge-compliant seed with a real seed-lot identity, and relicense it when the saved-trait licence expires.
- **Produce to spec**: plant against the contract and seed lot, stage nitrogen for protein, follow malting guidance, and keep the sprayer clean.
- **Preserve identity**: record isolation, sample the lot, and file the cleanout, off-type and malting evidence.
- **Settle honestly**: the IP premium, the failed-lot discount or the feed fallback - on one readable ticket, with no outlet bypassing the gates.
- **Learn the margin**: the premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery.

## Where it appears

- **Guided Farm:** a Grain desk with a Specialty Contracts entry; a Contract screen with Programme, Seed, Production, Identity and Settlement tabs; a malting-nitrogen card; a sprayer hygiene card; a delivery calendar; journal lines and inbox notices.
- **Manual:** the markets, inputs and sprayer tool groups (`sign_specialty_contract`, `order_input`, `sample_lot`, `settle_specialty_contract`) with entity pickers - brief here.
- **AI cockpit:** a contract view showing calls, gate status and rejected-call codes - brief here.

## Core loop

1. **Notice** the contract card: programme, premium, next delivery date, the document checklist, and any gate that is red.
2. **Choose** the next move: sign, file a document, order seed, plant, apply nitrogen, clean the sprayer, record isolation, sample, harvest, settle.
3. **Confirm** after a preview of cost, the delivery obligation, and the effect on protein or identity.
4. **See** the result: a contract id, a delivery scheduled, a seed lot delivered, a gate ticked with its evidence, a settlement ticket.
5. **Plan** the delivery - or the next season's variety - from what the settlement actually paid.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Review the programme | Grain desk > Contracts | - | Shows terms, seed SKUs, premium, delivery dates and required documents |
| Sign a contract | Contracts > Sign | Programme, delivery slot | Creates the contract and its delivery schedule |
| File a document | Contract > Documents | Published document id | Attaches the evidence the programme asked for |
| Order seed | Seed tab | SKU, quantity, refuge acres | Checks the refuge gate and delivers the next morning |
| Relicense seed | Seed tab | Seed lot | Restores an expired saved-trait licence |
| Plant | Field > Plant | Contract, seed lot, machine, operator | Consumes the real seed lot into a planting work order |
| Apply nitrogen | Field > Fertilize | Rate, stage | Moves protein; malting guidance shows the band |
| Register or clean sprayer | Equipment > Sprayer | Sprayer, operation | Produces the cleanout evidence the programme checks |
| Record isolation | Identity tab | Field, buffer | Persists the isolation record |
| Sample the lot | Identity tab | Lot | Persists the measured identity evidence |
| Harvest | Field > Harvest | Field, date | Creates the lot the contract will settle |
| Settle | Settlement | Contract, lot, quantity | Posts the premium, discount or feed fallback and the cash or receivable |

- Contract, seed lot, sprayer and lot are pickers carrying their own identity inline (seed lot id with licence state, sprayer with hygiene state, lot with sample result); no id is typed.
- Refuge acres is a bounded number that shows the required acres as its minimum hint; nitrogen rate is bounded by the product's label maximum and carries lb N/ac; delivery quantity is capped by the contract's remaining obligation.

## Screens and panels

- **Programme card:** programme name, premium, delivery dates, and a document checklist with each item's status and due day - shown here even when the inbox deadline feed does not carry specialty deliveries.
- **Seed card:** SKU, seed lot id, refuge acres entered against required, refuge gate status and licence status.
- **Production panel:** nitrogen stages applied, current protein estimate against the malting band, guidance for the next stage, and sprayer hygiene status.
- **Identity panel:** isolation map, sample result, and the cleanout, off-type and malting rows - each with a pass or fail and the evidence source.
- **Settlement ticket:** delivered quantity, IP premium, failed-lot discount, feed fallback, fees and net.
- **Delivery calendar:** every slot with its day and state (upcoming, delivered, missed).
- **Empty state:** "No contract signed. The programme lists its seed, premium and delivery terms before you commit."

## Feedback and consequences

- **Before commitment:** premium terms, the delivery obligation, seed cost, the refuge requirement, nitrogen cost, and cleanout cost.
- **After commitment:** a contract id, a scheduled delivery, a delivered seed lot, a sampled lot, and a settlement with its ticket.
- **Warnings:** a delivery approaching, a missing document, a refuge shortfall, protein outside the band, a sprayer not cleaned, an expired licence.
- **Never hide:** that an identity gate reads the record rather than a typed attestation, the failed-lot discount, or whether a premium figure is an estimate rather than a settled payment.
- **In-dialog receipt:** settling ends on a receipt inside the dialog - delivered quantity, premium, discount or feed fallback, fees, net and the cash or receivable line - staying until dismissed, with "Settle another lot"; signing a contract gets the same receipt with the delivery schedule.
- **Deal visible before commitment:** the Sign and Settle forms show the premium terms, delivery obligation, and cash before -> after beside the confirm button, with any premium marked estimate until settlement.

## Progression and unlocks

- **New player:** one programme, one field - "Sign the contract" -> "Order approved seed" -> "Deliver a conforming lot".
- **Mid game:** protein management, sprayer hygiene, and the identity documents.
- **Later:** a second programme, the feed-fallback decision, and a season comparison of premium against cost.

## Failure and recovery

- "This seed order needs 2.0 refuge acres and you entered 0." -> the refuge field stays open with the requirement.
- "The saved-trait licence for this seed lot has expired." -> relicense from the Seed tab.
- "The sprayer has not been cleaned since the last product. Cleanout evidence is required." -> clean and register.
- "Protein is 13.8%, above the malting band of 11.5-13.0%." -> the nitrogen guidance shows the next stage.
- "This delivery was missed on day 210." -> the contract card shows the miss and the next valid action.
- "This document id is not valid for this programme." -> the published list is shown.
- "This lot failed identity: off-type above tolerance." -> the failed-lot price and feed fallback are shown before you choose.
- "This outlet cannot take an identity-preserved lot without its documents." -> settle through the contract, or file the missing evidence.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Planting, spraying and hauling are work orders: the player picks machine and crew, and the queue shows when they run.
- Sprayer hygiene is an equipment operation with a status card - cleanout is never assumed.
- Delivery is a scheduled event: the calendar shows the slot, the haul crew and whether the load arrived.

## Accessibility and comfort

- Full keyboard path: Grain desk -> Contract -> tabs -> dialog -> confirm, with focus trapped and restored.
- No color-only gate: pass, fail, pending and due each carry an icon and a word.
- Units always: % protein, bu, $/bu, acres, days; tabular figures for money.
- The document checklist reads as a list and as a table; every gate states its evidence source.
- Reduced motion removes the seal and ticket animations; the final values remain.
- 8th-grade copy; "identity preserved", "refuge", "off-type" and "cleanout" are explained on first use.
- At 360 px the Contract screen stacks each checklist row with its status and due day under the document name, and the settlement ticket lines wrap one per row; no horizontal overflow, and every gate fix button is at least 44 px tall.
- Axe is clean on the Contract screen and with the settlement dialog open; each gate's accessible name includes its evidence source, matching the visible "from record" text.

## Player mental model and learnability

- **Prerequisites:** a contract is a promise with a spec; identity means keeping the lot separate; nitrogen affects protein; cleanout is evidence, not an opinion.
- **Likely misconception:** "The premium is automatic once the contract is signed." The programme card must show every gate and its evidence, so the premium feels earned rather than assumed.
- **First success:** signing the contract and seeing the delivery schedule appear.
- **Teaching order:** programme, seed and refuge, production and protein, identity documents, settlement.
- **Safe practice:** practice mode; the terms are readable before signing; the settlement is previewed before it posts.

## Usability risks

- **A missing document is discovered at delivery** - prevention: the checklist with due days lives on the contract card, not only in the inbox; recovery: file it before the slot.
- **Protein drifts out of the band** - prevention: staged nitrogen with the band and guidance visible; recovery: the lot may go feed, and the ticket explains it.
- **A typed attestation is trusted instead of a record** - prevention: gates display "from record" evidence and never a typed pass; recovery: record isolation or sample the lot.
- **Trust risk: a specialty delivery deadline is absent from the deadline feed** - prevention: the contract card always carries its own delivery dates; recovery: the calendar and contract detail.
- **A gate's fix button is disabled with an invisible reason** - prevention: a gate that cannot be fixed today (no sprayer free, licence pending) says why on the row; recovery: the row links to the sprayer list or the licence action.
- **A provisional premium is read as the settlement** - prevention: any premium before settlement is marked "(estimate)" and the settled figure appears only on the ticket; recovery: the settlement receipt.

## Emotional experience and pacing

- **Before:** ambition - the premium is real money for care.
- **During:** meticulous attention to a chain of small evidence.
- **After:** pride when the premium settles; resolve when a lot fails.
- **Peak and ending:** the settlement ticket is the peak; the season margin is the ending. Remove ambiguity about why a lot failed.

## Juice and feedback moments

- **Contract signed** (level 2): the contract seals and the delivery calendar appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Identity gate passes** (level 1): the checklist row ticks with its evidence link; reduced motion: static tick; sound: none.
- **Settlement** (level 3): the ticket lines settle in order and the net counts to its value; reduced motion: final numbers; sound: a coin settle, opt-in.
- **Failed lot** (level 2): a calm amber card naming the failing gate; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the premium be shown as a range before delivery, or only at settlement?
- Which document checklist items should be mandatory versus advisory?
- Is protein best taught with a gauge, or with a stage-by-stage nitrogen plan?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The programme card lists required documents, seed SKUs and delivery dates before signing.
- [ ] A specialty delivery date is visible on the contract card even if the inbox deadline feed does not include it.
- [ ] The refuge requirement blocks a short seed order with the exact acres needed.
- [ ] The seed lot identity, not a typed attestation, is used at planting.
- [ ] Sprayer cleanout evidence is required when hygiene applies.
- [ ] Identity gates show their evidence source and never accept a typed pass.
- [ ] The settlement ticket separates premium, failed-lot discount and feed fallback.
- [ ] Every other outlet enforces the same identity gates.
- [ ] The season view reconciles premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery.
- [ ] No raw document id, seed lot id or tool name is shown as a label; ids live only in the checklist disclosure.
- [ ] Refuge acres, nitrogen rate and delivery quantity are bounded, unit-labelled and defaulted from the contract or lot.
- [ ] The Sign and Settle dialogs show the obligation and cash before -> after, and end on an in-dialog receipt with a repeat action.
- [ ] The Contract screen is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the gate row.
- [ ] A test names the behaviour: an identity gate never renders a pass from a typed value - only from a recorded one.

## Core dependencies (out of scope)

- Identity gates, premium and failed-lot pricing are engine authority.
- Refuge checks, seed delivery and saved-trait licensing are engine rules.
- Protein from nitrogen and malting quality are engine models.
- Delivery window misses are engine events.
- Specialty delivery deadlines may not appear in the shared deadline feed; the contract card must carry them itself.
