# Bloom-spray pollination farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/29-bloom-spray-pollination-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the ingredients present but not joined at the moment of decision. The Apiary desk shows bloom windows and per-colony bloom overlap (`src/_astro/src/components/game/apiary-desk.tsx:35-41,190-192`), hive facts carry honey storage temperature, humidity, stored grade and loss (`src/_astro/src/components/game/apiary-desk.tsx:148-165`), and the Sprayer care card has a real label pre-flight with buffer, harvest, plant-back and reason rows (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-248`) plus pollinator notices and bloom alerts (`:64-71,298-347`). What is absent: no contract card shows the booking share against the conditional remainder, no spray sheet previews the breach it would record, no honey grade chip explains the downgrade, and there is no settlement ticket at all. The `spray_field` action is a generic form (`src/_astro/src/game/action-fields.ts:565`) and the apiary slice is typed `unknown` in the server projection (`src/_elysia/app/src/protocol.ts:2742`), so the fee split and grade state cannot be rendered from published fields.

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

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bloom spray records a breach and cuts the fee | partial | partial | partial | Label pre-flight lists reasons `src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-248`; bloom alerts `:64-71`; no breach preview or fee link |
| Only the booking share is early money | no | no | no | Share is engine-owned; no contract card; apiary slice `unknown` `src/_elysia/app/src/protocol.ts:2742` |
| Pollination factor from real colonies | partial | partial | partial | Per-hive bloom overlap `src/_astro/src/components/game/apiary-desk.tsx:190-192`; pollination rows `src/_astro/src/game/apiary-plan.ts:517`; no computed factor |
| Humid storage downgrades honey with a reason | partial | partial | partial | Stored grade, loss, humidity and temperature facts `src/_astro/src/components/game/apiary-desk.tsx:148-165`; no grade chip with a causal sentence |
| Settlement recomputes from state | no | no | no | No settlement ticket; generic receipt `src/_astro/src/components/game/outcome-banner.tsx:283-336` |
| One readable ticket for fee, share, breach, grade | no | no | no | Nothing combines these rows |
| Spray sheet previews breach before Spray | partial | partial | partial | Pre-flight is a read-only card `src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-248`; `spray_field` is a generic form `src/_astro/src/game/action-fields.ts:565` |
| Contract sheet before Confirm | no | no | no | No contract card; apiary tabs are Hives/Bloom/Forage/Pollination/Siting `src/_astro/src/components/game/apiary-desk.tsx:35-41` |
| Bottling lot and bounded container size | no | partial | no | Storage facts exist `src/_astro/src/components/game/apiary-desk.tsx:148-165`; no bottling form |
| Incompatible products kept with a bloom warning | partial | partial | partial | Pollinator notices listed as text `src/_astro/src/components/game/sprayer-hygiene-card.tsx:298-347`; product select is generic |
| No raw product id or tool name | partial | partial | no | Label pre-flight shows `productId` `src/_astro/src/components/game/sprayer-hygiene-card.tsx:173`; id not a human product name |

## Gaps

- **Bloom, spray and contract live on three surfaces.** Field/c colony bloom windows are in the Apiary desk (`src/_astro/src/components/game/apiary-desk.tsx:35-41,190-192`), label checks in the Sprayer card (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-248`), and the spray action is a generic form (`src/_astro/src/game/action-fields.ts:565`). Nothing joins them at spraying time.
- **The booking share is engine-owned but never shown.** The apiary slice is `unknown` (`src/_elysia/app/src/protocol.ts:2742`), so a player reads any signed fee as banked.
- **Settlement rows have no component.** Booked fee, paid share, breach deduction, delivery adjustment and honey grade price are not rendered; the generic outcome strip prints an outcome and money details (`src/_astro/src/components/game/outcome-banner.tsx:283-336`).
- **No breach chip exists** after a spray; `language.ts` has no pollination-breach code (candidate copy gap), so result details stay machine-shaped.
- **Honey grade is a bare fact.** `Stored grade` and `storageHumidityPct` sit as separate numbers in `hiveFacts` (`src/_astro/src/components/game/apiary-desk.tsx:148-165`) with no causal sentence ("B grade · 82% RH for 6 days").
- **No bottling preview.** The honey house is represented only by hive facts; there is no lot picker or litre-bound container control.
- **Contract list is id-led.** Apiary records render ids/labels with settlement risk as a string (`src/_astro/src/components/game/apiary-desk.tsx:195`), with no terms, breach clause or delivery requirement.
- **The label pre-flight shows `productId`.** `src/_astro/src/components/game/sprayer-hygiene-card.tsx:173` renders the engine product id rather than a human product name, conflicting with the no-id criterion.
- **Pollination note denies a modelled factor.** `src/_astro/src/game/apiary-plan.ts:559` says no neighbour hive or forage count moves pollination contracts, so the "factor from colonies present" needs a real published value, not an inference.

## Proposed UX

Reuse the **Apiary desk**, **Sprayer care card**, **action dialog**, **outcome-banner** receipt and **journal**; add a contract card, a spray sheet and a settlement ticket inside the same shell, not a new desk.

- **Pollination contract card:** fee, booking share paid, remainder labelled "after delivery", the delivery requirement (colonies at the field during bloom) and the breach clause in one plain sentence. Human grower and field names, not ids.
- **Bloom strip:** crop, days of bloom left, pollinators active, and the colonies on the field — a count with health, not a contract flag (`src/_astro/src/components/game/apiary-desk.tsx:190-192`).
- **Spray sheet:** field picker, product picker with compatible products first and incompatible ones kept with an inline bloom warning in the option label (text, not tooltip), then a block — "This would record a breach: fee -$X, payable $Y" — with Spray disabled until the label check returns. Reuse the pre-flight rows (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-248`) and show a human product name instead of `productId` (`:173`).
- **Bottling form:** lot picker, container size bounded by the lot's litres, and the expected grade with its storage reason ("B grade · 82% RH for 6 days") before Bottle (`src/_astro/src/components/game/apiary-desk.tsx:148-165`).
- **Settlement ticket:** booked fee, paid share, breach deduction, delivery adjustment, honey grade price and payable total — each its own row with a sign and a source.
- **Grade chip:** a letter plus word plus colour — "Grade A · dry store" or "Grade B · humid store" — on the honey card and the ticket, with the humidity that caused it in text.
- **Receipts:** a spray receipt stating breach recorded or not, product and date; a bottling receipt with grade and reason; both persist until dismissed.
- **Empty state:** "No pollination contract active. Sign one from the contract card."
- Primary flow: notice bloom → read contract terms → colonies arrive → (maybe spray) → bottling → settlement ticket → each row understood.

## Data and server needs

- Project the booking share, fee, paid amount, remainder and breach deduction from the pollination contract into the apiary desk (`src/_elysia/app/src/protocol.ts:2742` is `unknown` today).
- Publish a pollination factor with the colonies present at bloom, not just per-hive overlap strings (`src/_astro/src/game/apiary-plan.ts:517,559`).
- Publish honey storage grade reason and the lot's litres so the bottling preview is honest (`src/_astro/src/components/game/apiary-desk.tsx:148-165`).
- Return settlement rows in the action result details so the generic ticket can render them (`src/_astro/src/components/game/outcome-banner.tsx:283-336`).
- Add breach and grade codes to `language.ts` so a receipt reads as a sentence.
- Publish the label-check result (compatible or not, with reasons) into the spray form's field warnings, not only the Sprayer care card (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-248`).
- Redaction: product ids and contract ids may live in hover titles for disambiguation but must not be primary labels or form inputs.

## Accessibility

- Keyboard path: bloom strip → spray picker → colony list → settlement ticket; every row reachable in reading order.
- Breach, humidity and grade are icon plus text plus colour — never amber or red alone; the existing chip helpers on the apiary desk are the pattern (`src/_astro/src/components/game/apiary-desk.tsx:221-253`).
- Percentages, days, humidity and money carry units in tabular figures; grade names are spelled out.
- Reduced motion: the grade chip simply changes; the bloom strip does not pulse.
- Plain language: "pollination factor" as "how much the bees actually helped", "booking share" as "the part of the fee paid up front" — add glossary entries.
- At 360 px the spray sheet, colony list and ticket stack in one column, ticket rows as label above value rather than a wide table; every control at least 44 px.
- The spray picker is keyboard-operable with arrow keys, the incompatible product's warning is text inside the option, and settlement rows expose full labels to a screen reader; names match visible content ("Grade B · humid store", not a code).

## Player mental model and learnability

- **Prerequisites:** pollination needs bees, spraying can harm them, and honey takes moisture from the air.
- **Likely misconception:** that signing the contract earns the full fee, or that the grade on the jar is a choice.
- **First success:** seeing only the booking share after signing, then delivering colonies to earn the rest.
- **Teaching order:** bloom → colonies → spray label → booking share → honey storage → settlement.
- **Safe practice:** practice mode with a forgiving contract; a breach is costly but never destroys the apiary.

## Usability risks

- **The full fee is assumed at signing** - prevention: the ticket separates the share from the conditional amount; recovery: the delivery requirement is shown beside it.
- **A bloom-spray breach goes unnoticed** - prevention: the label check before the action plus a breach chip after; recovery: the settlement row.
- **Humid honey is bottled as premium** - prevention: the grade chip shows the storage reason; recovery: move the lot to a drier slot.
- **Trust risk: the premium survives the breach** - prevention: payable is recomputed from state and each row is listed; recovery: the ticket explains each deduction.
- **The spray Confirm is enabled while the label check is loading** - prevention: Confirm stays disabled with "Checking the label..." until the result arrives; recovery: a failed check names the product and the bloom window.
- **A raw product id is the primary label** - prevention: use a human product name in the picker (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:173` shows the id today); recovery: the id lives only in a hover title.

## Emotional experience and pacing

- **Before:** easy money — the contract is signed and the fee looks banked.
- **During:** tension as bloom, the spray label and the humid store all push back.
- **After:** fairness, then pride when colonies and dry storage earn the premium honestly.
- **Peak and ending:** the peak is the breach record landing on the settlement; the ending is a season where every row of the ticket is understood. Remove the feeling that the contract is a lottery.

## Juice and feedback moments

- **Colonies arrive at bloom** (level 2): bees appear on the field card and the pollination factor rises; reduced motion: static colony count; sound: a soft buzz, opt-in.
- **Breach recorded** (level 2): a breach chip settles with the product and date; reduced motion: static chip; sound: one low note, opt-in.
- **Honey downgraded** (level 2): the grade chip drops with the humidity reason; reduced motion: static chip; sound: none.
- **Held exploit: full premium despite a breach** (level 3): a static "Finding: the premium survived the breach" banner holds the ticket row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should the bloom window be a forecast or a settled state the player discovers?
- How much of the fee split should be visible before signing?
- Is honey grade per lot, per barrel or per storage room?
- Can the engine publish a pollination factor, fee split and grade reason without exposing more apiary state than the current `unknown` slice (`src/_elysia/app/src/protocol.ts:2742`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An incompatible bloom spray records a breach and changes the payable fee.
- [ ] Only the documented booking fee share is paid before delivery.
- [ ] The pollination factor comes from colonies present at bloom, not a contract flag.
- [ ] Humid storage downgrades the honey grade with a visible reason.
- [ ] Settlement is recomputed from breach, delivery and grade state.
- [ ] No raw tool name, product id or JSON appears; products and fields are pickers with human labels.
- [ ] The spray sheet shows the label-check result and the breach it would record before Spray is enabled; the contract sheet shows the paid share and conditional remainder.
- [ ] Fee, share and grade price carry currency and unit labels; the expected fee is marked an estimate and an unpublished price says "not published".
- [ ] The spray, bottling and settlement surfaces share one shell, end in a receipt, render at 360 px without overflow and pass axe with no serious or critical violations.

## Core dependencies (out of scope)

- The bloom-spray breach and the booking fee share are engine authority; the UI can only display them once projected.
- The pollination factor from colonies present is an engine calculation (`src/_astro/src/game/apiary-plan.ts:517,559` notes the current limits).
- Honey storage quality and the resulting grade are engine state.
- Settlement pricing, including whether a premium survives a breach, is engine behavior.
- Publishing a contract, fee split, grade reason and settlement rows are server projection changes (`src/_elysia/app/src/protocol.ts:2742`); any unpublished value shows an honest unavailable state instead of a UI estimate.
