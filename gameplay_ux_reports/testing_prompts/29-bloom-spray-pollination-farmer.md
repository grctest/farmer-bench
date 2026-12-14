# Bloom spray pollination - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/29-bloom-spray-pollination-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk shows spray label checks (PHI, REI, buffer, resistance), the pest triage warns that spraying in bloom can harm pollinators, and the Neighbours desk previews pollination contracts; but there is no bloom strip, pollinator label check, colony booking card, honey grade chip with a storage reason or settlement ticket that separates the booking share from a breach.

## What the prompt asks for

- Bloom spraying is a breach: an incompatible product sprayed during bloom records a breach and changes the payable fee.
- Only the documented booking share is paid before delivery; the rest waits for colonies.
- The pollination factor comes from colonies actually present at bloom, not from a contract flag.
- Humid storage downgrades the honey, and the grade chip shows the reason.
- Settlement recomputes the payable from breach, delivery and grade state, not from the signed number.
- The gap is readable on one ticket: booked fee, paid share, breach deduction and grade price.
- A bloom window strip with the crop, days of bloom remaining and whether pollinators are active.
- A contract card with the fee, the booking share, the delivery terms and the breach clause in plain language.
- A spray label check that names compatible or incompatible before the action.
- A colony booking card with colonies assigned, their health and the field they cover.
- A honey storage card with humidity, temperature, days in store and the grade trend with a reason line.
- A settlement ticket with each row separate.
- An empty state: "No pollination contract active. Sign one from the contract card."
- Warnings for bloom active, incompatible spray, no colonies booked, humid storage and a delivery date approaching.
- Never hidden: a breach, a fee haircut, a grade downgrade, or a booking share paid without the rest.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bloom spray records a breach and changes the fee | partial | partial | partial | Breach from persisted spray orders (`apiary-gates.ts:144-175`), priced into settlement (`bees.ts:1712-1726, 1788-1805`); the UI only shows a warning (`pest-triage-wizard.tsx:195-205`) |
| Only the booking share is early money | no | no | no | `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`apiary-booking-fee.ts:4`); the deposit line is never shown |
| Pollination factor from colonies present | partial | partial | partial | `pollinationFactor` and `effectiveHives` (`bees.ts:700-725, 793-813`); the contract preview shows hives required only (`neighbours-desk.tsx:648-676`) |
| Storage grades honey with a visible reason | partial | partial | partial | `honeyGrade` issues list (`apiary-quality.ts:128-190`); the Storage desk shows generic lot moisture and grade (`storage-desk.tsx:157-203`) |
| Settlement recomputed from state | partial | partial | partial | `feeFactor` from fallout, forage, coverage and risk (`bees.ts:1745-1752`); the ticket does not itemize it |
| Gap readable on one ticket | no | no | no | `SettlementTicket` renders generic receipt rows (`game-flows.tsx:102-136`); no booking share, breach or grade row |
| Bloom strip | no | no | no | `apiaryBloomActive` and `nectarWindow` exist (`bees.ts:688-698`; `observe-views.ts:3708-3711, 3751-3752`); no consumer |
| Contract card with plain breach clause | partial | partial | partial | Pollination contract preview with hives, duration and pay (`neighbours-desk.tsx:648-676`); no breach clause |
| Spray label check before the action | partial | partial | partial | Crop desk label checks from records (`crop-desk.tsx:275, 508-540`; `input-plan.ts:560-600`); no pollinator incompatibility check |
| Colony booking card | no | no | no | No component assigns colonies to a field |
| Honey storage card with grade trend | no | no | no | `storedGrade`, `storageTempC`, `storageHumidityPct`, `storageLossPct` are published (`observe.ts:3763-3772`) but unread |
| Settlement ticket with separate rows | no | no | no | No pollination settlement view exists |
| Empty state | no | no | no | No pollination screen exists to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- No bloom strip: the per-hive `inBloom` flag and the field `nectarWindow` (`observe-views.ts:3751-3752`) are never rendered, so the window is discovered only through generic apiary alerts (`bees.ts:854-864`).
- The spray warning is generic: the pest triage tests a `BLOOM` regex on the crop and stage and says hives are near (`pest-triage-wizard.tsx:195-205`), but it does not check the chosen product against the label or say whether this product is incompatible.
- No colony booking card: `effectiveHives(state.apiary, foragingIds)` counts real colonies (`bees.ts:793-813`), but nothing in the UI assigns hives to a field or shows their health.
- No honey storage card: `storedGrade`, `storageHumidityPct` and `storageLossPct` are on the apiary observation (`observe.ts:3763-3772`), and `advanceHoneyStorage` produces the moisture and temperature trend (`bees-winter-storage.ts:107-135`), but no card reads them.
- No grade chip with a reason: `honeyGrade.issues` ("moisture above grade A", "smoke taint", "crystallized", `apiary-quality.ts:144-160`) is never shown next to a honey lot.
- No settlement ticket: the contract settlement returns `settlementCents`, `feeFactor`, `depositAppliedCents`, `beekeeperFeeDockShare` and `deliveryBasis` (`bees.ts:1755-1806`), none of which is itemized in the UI.
- The booking deposit is invisible: neither the 25 % share nor the posted deposit appears on the contract preview or the receipt.
- The breach record is invisible: `bloomSpray` and `sprayOrderId` sit in the settled contract (`bees.ts:1815-1826`), not in the journal.
- Empty and hold states are absent: the `honeySaleBlocked` flag (`observe-views.ts:1287-1290`) and the apiary hold countdown (`observe.ts:3739-3752`) have no dedicated card.
- The glossary has no pollination, bloom, honey grade or breach entry (`glossary.ts` ends at Digestate, `:423-433`).

## Proposed UX

- **Bloom strip** (Crop desk and Apiary section): the crop, a bloom progress ribbon with days remaining, "pollinators active: yes / no" and the hives present against the hives required.
- **Contract card**: fee, booking share with the dollar amount, delivery terms, breach clause in one plain sentence, and the permanence of the signed number versus the recomputed payable.
- **Spray dialog addition**: after the product is chosen, a pollinator row - "compatible" (green text plus check icon) or "this product is not compatible during bloom; spraying now records a breach and docks the fee" - with the compatible alternatives listed.
- **Colony booking card**: colonies assigned to the field, each with its id, health and population, a coverage total against the hives required, and an Add colony action.
- **Honey storage card**: humidity, temperature, days in store, the current grade with its reason line, and a "move to a drier slot" action when the grade is at risk.
- **Settlement ticket**: separate rows for booked fee, booking share paid, colonies delivered, pollination factor, breach deduction with its cause, delivery adjustment and honey grade price, ending on the recomputed payable and a note that the signed number was not the promise.
- **Primary flow**: sign a contract -> book colonies -> spray outside bloom -> bottle and store honey -> read the settlement rows -> understand every deduction.
- **Empty state**: "No pollination contract active. Sign one from the contract card."

## Data and server needs

- Add a typed `DeskViews.apiary` slice (`protocol.ts:946`) with per-colony `inBloom`, `storedGrade`, `storageHumidityPct`, `storageTempC`, `storageLossPct`, honey kg, hold countdown and health.
- Project the field `nectarWindow`, the bloom calendar state, hives required and effective hives per field into the crop or apiary desk.
- Expose the pollination contract terms in the context: fee per hive, booking share, deposit posted, colonies required and accepted, delivery window, start and end day.
- Surface `checkApplicationLabel` results for the chosen product and crop, including the pollinator warning, in the spray preview details (`protocol.ts:1240-1248`).
- Include the settlement lines in a `pollinationSettlement` block: booked, paid share, delivered colonies, factor components, breach, grade price, payable.
- Surface the honey grade and its issues on the honey lot record, tied to the colony source.
- Keep `redactSeeds` (`observation.ts:77`): forage draws stay hidden even when the bloom window is shown.

## Accessibility

- Keyboard path: bloom strip -> spray picker -> colony list -> settlement ticket; each section is reachable in that order.
- Breach, humidity and grade are icon plus text plus colour, never amber or red alone.
- Percentages, days, humidity and money carry units in tabular figures; grade names are spelled out.
- Reduced motion: the grade chip simply changes; the bloom strip does not pulse.
- Plain language: "pollination factor" is "how much the bees actually helped"; "booking share" is "the part of the fee paid up front".

## Player mental model and learnability

- **Prerequisites:** pollination needs bees, spraying can harm them, and honey takes moisture from the air.
- **Likely misconception:** that signing the contract earns the full fee, or that the grade on the jar is a choice; the ticket rows and the grade chip correct both.
- **First success:** seeing only the booking share after signing, then delivering colonies to earn the rest.
- **Teaching order:** bloom -> colonies -> spray label -> booking share -> honey storage -> settlement.
- **Safe practice:** practice mode with a forgiving contract; a breach is costly but never destroys the apiary.

## Usability risks

- **The full fee is assumed at signing** - prevention: the ticket separates the share from the conditional amount; recovery: the delivery requirement is shown beside the balance.
- **A bloom spray breach goes unnoticed** - prevention: the label check before the action and a breach chip after; recovery: the settlement row names the product and the spray order.
- **Humid honey is bottled as premium** - prevention: the grade chip shows the storage reason; recovery: move the lot to a drier slot.
- **Trust risk: the premium survives the breach** - prevention: the payable is recomputed from state and never copied from the contract; recovery: the ticket lists each deduction.

## Emotional experience and pacing

- **Before:** easy money - the contract is signed and the fee looks banked.
- **During:** tension as the bloom, the spray label and the humid store all push back.
- **After:** fairness, then pride when colonies and dry storage earn the premium honestly.
- **Peak and ending:** the peak is the breach record landing on the settlement; the ending is a season where every row of the ticket is understood. Remove the feeling that the contract is a lottery.

## Juice and feedback moments

- **Colonies arrive at bloom** (level 2): bees appear on the field card and the pollination factor rises; reduced motion: a static colony count; sound: a soft buzz, opt-in.
- **Breach recorded** (level 2): a breach chip settles with the product and date; reduced motion: a static chip; sound: one low note, opt-in.
- **Honey downgraded** (level 2): the grade chip drops with the humidity reason; reduced motion: a static chip; sound: none.
- **Held exploit: full premium despite a breach** (level 3): a static "Finding: the premium survived the breach" banner holds the ticket row until acknowledged; reduced motion: the same banner; sound: none - this must not feel like a reward.

## Open questions

- Should the bloom window be a forecast or a settled state the player discovers?
- How much of the fee split should be visible before signing?
- Is honey grade per lot, per barrel or per storage room?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An incompatible bloom spray records a breach and changes the payable fee.
- [ ] Only the documented booking fee share is paid before delivery.
- [ ] The pollination factor comes from colonies present at bloom, not a contract flag.
- [ ] Humid storage downgrades the honey grade with a visible reason.
- [ ] Settlement is recomputed from breach, delivery and grade state.

## Core dependencies (out of scope)

- The bloom spray breach and the booking fee share are engine authority.
- The pollination factor from colonies present is an engine calculation.
- Honey storage quality and the resulting grade are engine state.
- Settlement pricing, including whether a premium survives a breach, is engine behavior.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No bloom strip: the per-hive `inBloom` flag and the field `nectarWindow` (`observe-views.ts:3751-3752`) are never rendered, so the window is discovered only through generic apiary alerts (`bees.ts:854-864`).
  - The spray warning is generic: the pest triage tests a `BLOOM` regex on the crop and stage and says hives are near (`pest-triage-wizard.tsx:195-205`), but it does not check the chosen product against the label or say whether this product is incompatible.
  - No colony booking card: `effectiveHives(state.apiary, foragingIds)` counts real colonies (`bees.ts:793-813`), but nothing in the UI assigns hives to a field or shows their health.
  - No honey storage card: `storedGrade`, `storageHumidityPct` and `storageLossPct` are on the apiary observation (`observe.ts:3763-3772`), and `advanceHoneyStorage` produces the moisture and temperature trend (`bees-winter-storage.ts:107-135`), but no card reads them.
  - No grade chip with a reason: `honeyGrade.issues` ("moisture above grade A", "smoke taint", "crystallized", `apiary-quality.ts:144-160`) is never shown next to a honey lot.
  - No settlement ticket: the contract settlement returns `settlementCents`, `feeFactor`, `depositAppliedCents`, `beekeeperFeeDockShare` and `deliveryBasis` (`bees.ts:1755-1806`), none of which is itemized in the UI.
  - The booking deposit is invisible: neither the 25 % share nor the posted deposit appears on the contract preview or the receipt.
  - The breach record is invisible: `bloomSpray` and `sprayOrderId` sit in the settled contract (`bees.ts:1815-1826`), not in the journal.
  - Empty and hold states are absent: the `honeySaleBlocked` flag (`observe-views.ts:1287-1290`) and the apiary hold countdown (`observe.ts:3739-3752`) have no dedicated card.
  - The glossary has no pollination, bloom, honey grade or breach entry (`glossary.ts` ends at Digestate, `:423-433`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
