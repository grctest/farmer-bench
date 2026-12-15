# Machinery auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/49-machinery-auction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the machinery auction exists end to end in the engine (`list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`) and the Auctions slice already publishes a hammer estimate beside the reserve, but the player-facing flow is a generic tool form plus a generic readout: no estimate range or factor rows, no reserve guidance or fee preview, settle and relist with no auction surface, a passed lot that disappears, and a receipt that truncates before proceeds and gain.

## What the prompt asks for

- An auction board of upcoming equipment auctions with lot cards (machine, hours, condition, estimate range) and dates.
- A consignment dialog: machine summary, hammer estimate with factor rows (book, condition, hours, age, market noise as an uncertainty band), a reserve slider with guidance and pass risk, listing and relist fees.
- A reserve control in whole hundreds, bounded by the listing cap, defaulted to the estimate midpoint, with the guidance band shaded and the pass-risk sentence updating live.
- A machine picker by name with hours and condition; a machine bound to a work order stays listed, disabled, with the reason written under it.
- The fee on the primary button ("Consign - $300 listing fee"), not only in a footnote.
- A hammer reveal (sold price and buyer, or PASSED with a one-line cause) and a settlement ticket (hammer, commission, net, machine removed).
- A passed-lot card with reserve, top bid, relist cost and next auction date, offering Relist or Withdraw.
- In-dialog receipts that keep the outcome, with "Consign another", and a deal block above the button (estimate, reserve, fees, cash after).
- Warnings for a reserve above the estimate range and for a machine bound to a work order.
- Determinism taught as fairness: same world seed and same choices produce the same hammer, so a retry is a lesson.
- Keyboard completeness, a text estimate range, a factor table, skippable reveal, reduced motion, "sold"/"passed" in words, tabular prices, and 360 px stacking with 44 px slider and step targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Auction board with lots and dates | partial | partial | partial | `Auctions` EngineSlice renders machine listings but the slice filters only `open` and carries no date or machine name (`observe-views.ts:1479-1516`, `market-desk.tsx:1039-1043`) |
| Hammer estimate with factors and uncertainty | partial | partial | no | The engine computes book × condition × hours × age × seeded noise and the reserve gate (`machinery.ts:2041-2100`, `:2120-2140`); the slice exposes one `grossEstimateCents`, no range or factor rows (`observe-views.ts:1512`) |
| Reserve control with guidance band and default | partial | partial | no | `reservePriceCents` is a raw cents field, min 0, no max, no default, no band (`action-fields.ts:890-893`; `action-catalog.ts:1221-1228`) |
| Fee on the button / fee before consigning | no | partial | no | The listing itself posts no fee; the 7,500¢ relist fee is returned only after a call (`machinery-auction.ts:359-518`, `quote.ts:106`), and the form summary has no auction case (`action-summary.ts:476-488`) |
| Machine picker with hours and condition | partial | partial | no | Options are `name (machineId)` from `context.machines` (`entity-options.ts:176`); no hours, condition or bound status in the option |
| Bound machine blocked or warned | partial | yes | no | The Auction check warns with dependent orders and fields (`equipment-desk.tsx:1805-1846`, `machine-dossier.ts:691-748`); the form itself does not warn, and the tool refuses with `MACHINE_IN_USE` (`machinery-auction.ts:56-62`) |
| Hammer reveal and settlement ticket | partial | partial | partial | Receipt stage exists but keeps only four cents lines (`action-dialog.tsx:905-910`), so proceeds, gain and loss from `machinery-auction.ts:335-351` are cut |
| Passed lot with relist or withdraw | partial | partial | no | The engine records `not_sold` with the realised price (`machinery-auction.ts:233-259`); the slice drops it (`observe-views.ts:1479-1482`); relist is only the generic specialist fallback (`action-catalog.ts:2655-2680`) |
| Settle verb reachable | partial | yes | no | The slice offers `settle_machine_auction` (`observe-views.ts:1514`) and `openTool` opens the specialist fallback action with no lot context (`market-desk.tsx:693-702`, `action-catalog.ts:2655-2680`); Manual's tool browser lists all tools (`PlayScreen.tsx:223-235`) |
| Determinism explained | no | no | no | The seeded stream is engine truth (`machinery.ts:2075-2100`); no copy in the UI says a retry repeats the result |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **No estimate range or factor explanation.** The hammer factors (condition, hours/4000 h scale, 4%/year age, ±10% market noise) are all computed in `auctionRealisedGrossCents` (`machinery.ts:2041-2100`) but the board prints one number with no band and no "why".
- **No reserve guidance, default or bound.** The field is cents-only with `min: 0` (`action-fields.ts:890-893`); the midpoint default and guidance band the prompt asks for have no projection behind them.
- **No fee preview.** Listing posts nothing and the relist fee (7,500¢) is only echoed after a call (`machinery-auction.ts:371-372`, `quote.ts:106`); the player cannot see "Consign - $0 today, $75 to relist" before committing.
- **Settle and relist have no auction surface.** Both tools are reachable only through the specialist fallback: a generic schema form labelled "settle machine auction" (`action-catalog.ts:2655-2680`), with no lot card, estimate, hammer reveal or listing context prefilled.
- **A passed lot vanishes from the board.** The board filters `status === 'open'` (`observe-views.ts:1479-1482`), so a `not_sold` listing - and the money already spent relisting - is invisible; relist is only findable by searching the specialist actions.
- **Machine identity is an id.** The board shows `machineId` (`observe-views.ts:1508`) and the picker appends the id (`entity-options.ts:176`); no condition or hours help the choice.
- **No buyer, no hammer reveal.** `settle_machine_auction` returns `sold`, `reserveMet`, the hammer and net lines (`machinery-auction.ts:335-351`) but no buyer, and the UI has no reveal surface - the receipt is the only outcome.
- **Receipt truncation.** The four-cents-line cap (`action-dialog.tsx:905-910`) drops `proceedsCents`, `gainCents` and `lossCents` in exactly the order they are returned (`machinery-auction.ts:340-348`).
- **The binding path is a refusal, not a resolution.** `MACHINE_IN_USE` points at `cancel_work_order` (`machinery-auction.ts:56-62`), which has no Guided Farm catalog entry; the booking board lists the orders but offers no Finish or Reassign.
- **No "Consign another".** The receipt stage offers a generic "Do another" (`action-dialog.tsx:974-977`), not an auction-specific loop with the last hammer kept.

## Proposed UX

- **Auction board card** in the Market desk: one card per open listing, titled by machine name with a small machine glyph, a status chip (`open`, `passed`, `sold`), the hammer estimate as a labelled range ("estimated hammer $20,000-$25,000, most likely $22,500"), the reserve, and a closing date; a passed lot stays on the board with "No sale" first, the top bid and the relist cost.
- **Consign sheet** opened from the machine dossier or the board: machine summary (name, year, engine hours, condition word+bar+%), then read-only factor rows (book value, condition factor, hours factor, age, market noise band), then the reserve slider.
- **Reserve slider** in whole hundreds with a stepper, bounded by a listing cap, defaulted to the midpoint of the estimate range; the guidance band is shaded, and one sentence updates live: "At this reserve, similar machines sold about 7 of 10 times" or "Your reserve is above the whole estimate range - the lot will probably pass".
- **Deal block above the primary button:** estimate range, reserve, listing fee, relist fee and cash after consignment on one panel; the button reads "Consign - no listing fee, $75 to relist if passed" (or the actual catalog figures once a listing fee exists).
- **Hammer reveal** on settle: the lot card flips to "SOLD $23,000" with the buyer, or "PASSED" with "Reserve $24,000 was above the top bid $22,500"; a Skip control jumps straight to the receipt.
- **Settlement ticket** inside the dialog: hammer, commission, transport, net cash, book value and the signed gain or loss, then "Consign another" and "Done".
- **Passed-lot card** with reserve, top bid, relist fee, next sale day and two buttons: "Relist at $22,000" and "Withdraw"; both keep the machine in the shed until the player chooses.
- **Binding warning** in the consign sheet when the machine has open work: "This baler is on 2 work orders (fields F-3, F-7). Listing it now stops the work." with "Finish the job", "Reassign" (picker of eligible machines with days left) and "Keep it".
- **Primary flow:** shed -> machine -> Consign -> read estimate and factors -> set reserve -> resolve binding -> review the deal block -> Consign -> settle -> hammer reveal -> receipt -> relist or done.
- Keep the board to three layers: board card -> consign sheet -> receipt. The factor table is one disclosure inside the sheet, never a second page.

## Data and server needs

- Extend the `auctions` machine slice (`observe-views.ts:1490-1516`) with `machineName`, `equipmentId`, `closesDay`, `estimateLowCents`, `estimateMidCents`, `estimateHighCents`, `factorRows` (book, condition, hours, age, noisePct), `listingFeeCents`, `relistFeeCents`, and `realisedPriceCents`/`sold` for closed lots instead of filtering them out.
- Add catalog actions for `settle_machine_auction` and `relist_machine_auction` (or remove the `enablingTool` from the slice), with `listingId` prefilled from the selected lot.
- `list_machine_auction` already returns `listing` and `dealerQuote` (`machinery-auction.ts:112-124`); publish the estimate and fee fields before the call as a typed preview in `action-summary.ts`.
- `action-fields.ts`: reserve as a dollar input with `min`, `max` and `step` (hundreds) plus a `defaultValue` from the midpoint; machine options carry hours/condition/bound state (`entity-options.ts:176`).
- Receipt: rank money lines by the auction's own keys or raise the four-line cap (`action-dialog.tsx:905-910`) so proceeds, gain and loss are never the dropped lines.
- Buyers: either add a buyer field to the settlement data or state "buyer: auction house" honestly; do not invent a name.

## Accessibility

- Keyboard: machine list -> Consign -> factor disclosure -> reserve slider (arrow keys, Home/End) -> step buttons -> review -> receipt; Escape closes with a discard guard when the reserve changed and returns focus to the machine row.
- The estimate is text: "$20,000-$25,000, most likely $22,500"; the factors are a real `<table>` with row headers; the noise band is a word ("market noise ±10%"), not a shaded gradient only.
- The hammer reveal is skippable and `aria-live="polite"`; reduced motion swaps the card instantly; results say "sold" or "passed" in words.
- Prices use `tabular-nums` with `$` units; the reserve is announced in dollars even though the tool speaks cents.
- At 360 px the factor table stacks into labelled rows, the slider thumb and step buttons keep 44 px, and the deal block stays above the button with no horizontal overflow.
- Do not use colour alone for the guidance band: pair it with the sentence and a boundary label.

## Player mental model and learnability

- **Prerequisites:** the student has seen engine hours and condition on a machine card and knows the shed offers direct sales.
- **Likely misconception:** the reserve is the price the player will get. It is a floor; the hammer can land above it or the lot can pass, so the slider must read "reserve = minimum, not estimate" and the reveal must show the top bid.
- **First success:** consign one baler in a guided single-lot auction with a suggested reserve and a guaranteed sale, then see the hammer clear the reserve and the ticket reconcile.
- **Teaching order:** read the estimate and factor rows, set a reserve, see the fee lines, settle, read the reveal, then decide on a passed lot.
- **Safe practice:** the guided first auction has one lot and a sale, so the reserve and fee loop is learned before a real pass costs a relist fee.

## Usability risks

- **Setting the reserve above the estimate band by accident** - prevention: the band is shaded and the slider warns in words; recovery: the pass risk and the suggested reserve stay visible before any commitment.
- **Forgetting that a passed lot still costs money** - prevention: the relist fee is in the deal block and on the passed-lot card; recovery: Relist or Withdraw keeps the machine and the numbers on the card until chosen.
- **Consigning a machine bound to a work order** - prevention: the picker disables bound machines with "in use on a work order"; recovery: Finish, Reassign or Keep from the warning.
- **Trust risk - the estimate read as a guaranteed hammer** - prevention: the label says "estimated hammer" with a range and a noise row; recovery: the ticket lines hammer, commission and net against the range so a miss is explained.
- **Settling from a generic form with no lot context** - prevention: open settle/relist from the lot card with the listing id and estimate prefilled; recovery: the receipt names the listing and the hammer so a mistyped id is caught.

## Emotional experience and pacing

- **Before:** nervous optimism while studying the estimate and choosing a reserve.
- **During:** held breath at the hammer reveal, with the top bid visible as it lands.
- **After:** vindication when it sells above reserve; a sting, not a shrug, when it passes - kept in the receipt, not a toast.
- **Peak and ending:** the hammer is the peak; the settlement ticket with net cash and gain or loss is the ending. Remove any feeling that the result was random by naming the seed-stable factors.

## Juice and feedback moments

- **Hammer reveal** (level 3): the lot card flips and the price ticks to the final hammer with a SOLD stamp; reduced motion: instant card swap with the result text; sound: one gavel knock, opt-in.
- **Reserve slider** (level 1): the guidance band shades and the pass-risk sentence updates live; reduced motion: same; sound: none.
- **Passed lot** (level 2): the card settles to PASSED with reserve and top bid side by side; reduced motion: static card; sound: none.
- **Settlement ticket** (level 2): the net line counts down from the hammer as commission and transport are subtracted; reduced motion: final net with the deductions highlighted; sound: register chime, opt-in.

## Open questions

- Is a guaranteed first auction better for learning, or does it teach a false pass rate?
- Should reserve guidance be a number band, a "7 of 10 sold" sentence, or both?
- Do students understand commission and relist fees better from the ticket or from a pre-consignment fee total?

## Acceptance criteria

- [ ] A student can consign a machine, set a reserve and read the outcome without JSON or a raw tool name.
- [ ] The hammer estimate is a labelled range with factor rows and an uncertainty band.
- [ ] A reserve-met lot settles to cash, removes the machine and shows a reconciling ticket.
- [ ] A passed lot stays visible, charges the relist fee only on Relist, and keeps the machine.
- [ ] The same seed and the same choices produce the same hammer on retry, and the UI says so.
- [ ] The settlement ticket reconciles hammer minus commission minus transport to net.
- [ ] A bound machine is blocked or warned before consignment, with a way to finish or reassign.
- [ ] No raw machine id appears on the board or in the picker; the machine is named and chosen from a list with hours and condition.
- [ ] The reserve is dollar-labelled, bounded, defaulted to the midpoint, and the guidance band is visible while it is set.
- [ ] The listing and relist fees are in the deal block before Consign, and the button names what it charges.
- [ ] The receipt stays in the dialog with hammer, commission, net and gain or loss, plus "Consign another".
- [ ] The board's settle verb opens an auction-aware form with the lot's listing id and estimate, not a bare schema form.
- [ ] The consign flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Hammer formation from book, condition, hours, age and seeded noise, and the reserve comparison, are engine logic (`machinery.ts:2041-2140`); the UI only shows the range and factors.
- Commission (3%), transport ($150) and the 7,500¢ relist fee are engine/catalog values (`machinery.ts:1908-1922`); a listing fee does not exist in the core today.
- Work-order binding comes from the machinery scheduler (`boundMachineIds`, `machinery-auction.ts:56-62`).
- Auction scheduling and buyer demand come from the market calendar; there is no buyer identity in the settlement data today.
