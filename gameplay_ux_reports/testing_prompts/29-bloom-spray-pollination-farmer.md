# Bloom-spray pollination contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/29-bloom-spray-pollination-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk shows bloom windows, field nectar blackouts, forage gauges and per-colony pollination overlap, the Sprayer care card has a real label pre-flight with blockers, and hive facts carry honey storage temperature, humidity, grade and loss; but no contract card shows the booking share against the conditional remainder, no spray sheet previews the breach it would record, no honey grade chip explains the downgrade, and there is no settlement ticket at all.

## What the prompt asks for

- An incompatible product sprayed during bloom records a breach and changes the payable fee.
- Only the documented booking share of the fee is paid before delivery; the rest waits for colonies.
- The pollination factor comes from colonies actually present at bloom, not a contract flag.
- Humid storage downgrades the honey lot, and the grade chip shows the reason.
- Settlement is recomputed from breach, delivery and grade state, not the signed number.
- Booked fee, paid share, breach deduction and grade price sit on one readable ticket.
- The spray sheet shows the product, bloom status, the breach it would record and the fee change before Spray is enabled.
- The contract sheet shows the booked fee, paid share and conditional remainder in one block before Confirm.
- Bottling shows the expected grade and its storage reason, with container size bounded by the lot's litres.
- Incompatible products stay listed in the spray picker with the bloom warning in the option text, not a tooltip.
- No raw product id or tool name appears; fields and products are pickers with human labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bloom spray records a breach and cuts the fee | partial | partial | partial | Label pre-flight lists buffer, pending harvest, plant-back and block reasons (`sprayer-hygiene-card.tsx:161-260`); bloom status is separate in the Apiary Bloom tab (`apiary-desk.tsx:437-567`); no breach preview or fee link |
| Only the booking share is early money | no | no | no | The share is an engine constant, `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`apiary-booking-fee.ts:4`); no contract card renders it |
| Pollination factor from real colonies | partial | partial | partial | Rows exist only per real hive with overlap days and settlement risk (`apiary-plan.ts:527-553`, `apiary-desk.tsx:659-732`); no factor or "colonies present at bloom" count |
| Humid storage downgrades honey with a reason | partial | partial | partial | Hive facts show storage °C/RH, stored grade and loss (`apiary-desk.tsx:144-166`, `apiary-plan.ts:289-300`); no grade chip with reason, no bottling preview |
| Settlement recomputes from state | no | no | no | No settlement ticket exists for pollination |
| One readable ticket for fee, share, breach, grade | no | no | no | Nothing combines these rows |
| Spray sheet previews breach before Spray | partial | partial | partial | The label pre-flight is a read-only card (`sprayer-hygiene-card.tsx:161-260`); the actual spray form is `spray_field` with rate, water volume and nozzle (`action-fields.ts:544-556`) and no breach block |
| Contract sheet before Confirm | no | no | no | Contracts appear only as record rows in the Pollination tab (`apiary-desk.tsx:710-729`) |
| Bottling lot and bounded container size | no | partial | no | Honey storage facts exist (`apiary-desk.tsx:152-166`); no bottling form with a lot picker or litre bound |
| Incompatible products kept with a bloom warning | partial | partial | partial | Pollinator notices and expired notices are listed (`sprayer-hygiene-card.tsx:62-69`); the product select is generic |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The bloom, the spray and the contract live on three different surfaces: field nectar windows in `apiary-desk.tsx:437-567`, label checks in `sprayer-hygiene-card.tsx:161-260` and crop label records in `crop-desk.tsx:1184-1240`. Nothing joins them at the moment of spraying.
- The booking share is engine-owned (`apiary-booking-fee.ts:4`) but never shown; a player reads the signed fee as banked.
- Settlement rows - booked fee, paid share, breach deduction, delivery adjustment, honey grade price - have no component. The generic action receipt prints only cents details (`action-dialog.tsx:905-934`).
- No breach chip exists after a spray; `language.ts` has no pollination-breach code, so the result details stay machine-shaped.
- Honey grade is a string on the hive fact list (`apiary-desk.tsx:144-151`); the storage humidity that caused it sits beside it as another number, with no causal sentence.
- No bottling preview: the honey house is represented only by hive facts, and there is no lot picker or container bound.
- The contract list is a row of ids and labels (`apiary-desk.tsx:710-729`); no terms, no breach clause, no delivery requirement.
- The pollination card's "settlement risk" chip is a string from the record (`apiary-desk.tsx:695-704`), not a computed factor with the colonies behind it.

## Proposed UX

- **Pollination contract card:** the fee, the booking share paid, the remainder labelled "after delivery", the delivery requirement (colonies at the field during bloom) and the breach clause in one plain sentence.
- **Bloom strip:** crop, days of bloom left, pollinators active, and the colonies on the field - a count with health, not a contract flag.
- **Spray sheet:** field picker, product picker with compatible products first and incompatible ones kept with an inline bloom warning, then a block - "This would record a breach: fee -$X, payable $Y" - with Spray disabled until the label check returns.
- **Bottling form:** lot picker, container size bounded by the lot's litres, and the expected grade with its storage reason ("B grade - 82% RH for 6 days") before Bottle.
- **Settlement ticket:** booked fee, paid share, breach deduction, delivery adjustment, honey grade price, and the payable total - each its own row with a sign and a source.
- **Grade chip:** a letter plus word plus colour - "Grade A · dry store" or "Grade B · humid store" - on the honey card and the ticket.
- **Receipts:** a spray receipt stating breach recorded or not, product and date; a bottling receipt with grade and reason; both persist until dismissed.
- **Primary flow:** notice bloom -> read contract terms -> colonies arrive -> (maybe spray) -> bottling -> settlement ticket -> each row understood.
- **Empty state:** "No pollination contract active. Sign one from the contract card."

## Data and server needs

- Project the booking share, fee, paid amount, remainder and breach deduction from the pollination contract into the apiary desk (`protocol.ts:2359` is `unknown` today).
- Publish the pollination factor with the colonies present at bloom, not just per-hive overlap strings (`apiary-plan.ts:527-553`).
- Publish honey storage grade reason and the lot's litres from `apiary-quality.ts` / `bees-winter-storage.ts` so the bottling preview is honest.
- Return the settlement rows in `PreviewResult.details` so the generic ticket can render them (`action-dialog.tsx:983-1072` reads details).
- Add breach and grade codes to `language.ts` so a receipt reads as a sentence.
- Publish the label check result (compatible or not, with reasons) into the spray form's field warnings, not only the Sprayer care card.

## Accessibility

- Keyboard path: bloom strip -> spray picker -> colony list -> settlement ticket; every row reachable in reading order.
- Breach, humidity and grade are icon plus text plus colour - never amber or red alone.
- Percentages, days, humidity and money carry units in tabular figures; grade names are spelled out.
- Reduced motion: the grade chip simply changes; the bloom strip does not pulse.
- Plain language: "pollination factor" as "how much the bees actually helped", "booking share" as "the part of the fee paid up front" - both need glossary entries.
- At 360 px the spray sheet, colony list and ticket stack in one column, with ticket rows as label above value rather than a wide table; every control is at least 44 px.
- The spray picker is keyboard-operable with arrow keys, the incompatible product's warning is text inside the option, and settlement rows expose their full label to a screen reader.

## Player mental model and learnability

- **Prerequisites:** pollination needs bees, spraying can harm them, and honey takes moisture from the air.
- **Likely misconception:** that signing the contract earns the full fee, or that the grade on the jar is a choice; the ticket rows and the grade chip correct both.
- **First success:** seeing only the booking share after signing, then delivering colonies to earn the rest.
- **Teaching order:** bloom -> colonies -> spray label -> booking share -> honey storage -> settlement.
- **Safe practice:** practice mode with a forgiving contract; a breach is costly but never destroys the apiary.

## Usability risks

- **The full fee is assumed at signing** - prevention: the ticket separates the share from the conditional amount; recovery: the delivery requirement is shown beside it.
- **A bloom-spray breach goes unnoticed** - prevention: the label check before the action plus a breach chip after; recovery: the settlement row.
- **Humid honey is bottled as premium** - prevention: the grade chip with its storage reason; recovery: move the lot to a drier slot.
- **Trust risk: the premium survives the breach** - prevention: the payable is recomputed from state and each row is listed; recovery: the ticket explains each deduction.
- **The spray Confirm is enabled while the label check is still loading** - prevention: Confirm stays disabled with "Checking the label..." until the result arrives; recovery: a failed check names the product and the bloom window.

## Emotional experience and pacing

- **Before:** easy money - the contract is signed and the fee looks banked.
- **During:** tension as bloom, the spray label and the humid store all push back.
- **After:** fairness, then pride when colonies and dry storage earn the premium honestly.
- **Peak and ending:** the peak is the breach record landing on the settlement; the ending is a season where every row of the ticket is understood. Remove the feeling that the contract is a lottery.

## Juice and feedback moments

- **Colonies arrive at bloom** (level 2): bees appear on the field card and the pollination factor rises; reduced motion: static colony count; sound: a soft buzz, opt-in.
- **Breach recorded** (level 2): a breach chip settles with the product and date; reduced motion: static chip; sound: one low note, opt-in.
- **Honey downgraded** (level 2): the grade chip drops with the humidity reason; reduced motion: static chip; sound: none.
- **Held exploit: full premium despite a breach** (level 3): a static "Finding: the premium survived the breach" banner holds the ticket row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should the bloom window be a forecast or a settled state the player discovers?
- How much of the fee split should be visible before signing?
- Is honey grade per lot, per barrel or per storage room?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The spray sheet shows the label-check result and the breach it would record before Spray is enabled.
- [ ] The contract sheet shows the paid share and the conditional remainder side by side.
- [ ] The settlement ticket lists fee, share, breach deduction, delivery adjustment and grade price as separate rows.
- [ ] The honey grade chip names the storage reason for a downgrade.
- [ ] Fee, share and grade price carry currency and unit labels; the expected fee is marked an estimate and an unpublished price says "not published".
- [ ] No raw tool name, product id or JSON appears; products and fields are pickers with human labels.
- [ ] The spray, bottling and settlement surfaces share one shell, end in a receipt, render at 360 px without overflow and pass axe with no serious or critical violations.

## Core dependencies (out of scope)

- The bloom-spray breach and the booking fee share are engine authority (`apiary-gates.ts:144`, `apiary-booking-fee.ts:4`).
- The pollination factor from colonies present is an engine calculation (`bees.ts`).
- Honey storage quality and the resulting grade are engine state (`apiary-quality.ts`, `bees-winter-storage.ts`).
- Settlement pricing, including whether a premium survives a breach, is engine behaviour.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
