# Machinery auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/49-machinery-auction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the machinery auction exists end to end in the engine (`list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`) and the Auctions slice already publishes a hammer estimate beside the reserve, but the player-facing flow is still a generic tool form plus a generic readout: no estimate range or factor rows, no reserve guidance or default, no auction surface for settle or relist, a passed lot that disappears from the board, and no buyer or hammer reveal. The settlement receipt now keeps every money line, so the old receipt-truncation gap is closed; a new trust gap replaces it - the board's estimate is computed on a different basis from the settlement hammer, so it can disagree with the outcome.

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
| Auction board with lots, machine name and dates | partial | partial | partial | `slices.auctions.machines` keeps only `status === 'open'`, caps at `SALES_SLICE_LIMIT` and publishes `listingId`, `machineId`, `status`, `reserveCents`, `bookCents`, `grossEstimateCents` and `reserveMet` (`observe-views.ts:1492-1528`); the Market desk renders it as a generic `EngineSlice` (`market-desk.tsx:1329-1333`) whose card title falls back to the machine id (`market-depth.tsx:1112-1125`, `:1254-1281`); the listing state has no closing day (`foundation-seams.ts:526-536`) |
| Hammer estimate with factors and uncertainty | partial | partial | no | The engine derives book x condition x hours x age factor x seeded noise (`machinery.ts:1954-2010`); the slice exposes one `grossEstimateCents` and `reserveMet`, with no range, factor rows or noise band (`observe-views.ts:1507-1527`) |
| Reserve control with guidance, default and bound | partial | partial | no | `reservePriceCents: { min: 0, unit: 'cents' }` is the whole control (`action-fields.ts:926-929`; optional at `:427-430`); no maximum, step, default, band or pass-risk text |
| Fee preview before consigning | no | partial | no | Listing posts no fee (`machinery-auction.ts:105-125`); the flat 7,500¢ failed-sale fee is posted at settlement when the reserve fails (`:234-290`) and relisting is free (`:489-508`); `action-summary.ts` has no auction case, so no fee or estimate appears above the button (`action-summary.ts:445-485`) |
| Machine picker with hours, condition and bound state | partial | partial | no | Options are `name (machineId)` from generic records (`entity-options.ts:141-157`, `:183`); no hours, condition or work-order flag |
| Bound machine blocked or warned | partial | yes | no | The Equipment desk's "Auction check" names dependent orders/fields and other machines with the same capability (`equipment-desk.tsx:1990-2031` via `machine-dossier.ts:679-736`); the consign form carries no warning; the tool refuses with `MACHINE_IN_USE` and `enablingTool: cancel_work_order` (`machinery-auction.ts:57-63`) |
| Hammer reveal and settlement ticket | partial | partial | partial | The receipt keeps every settlement-shaped line (`settlement-preview.ts:37-50`, `action-dialog.tsx:984-1008`), so gross, commission, transport, proceeds, gain and loss now appear (`machinery-auction.ts:366-382`); there is no reveal surface and no buyer field. The generic Review dry-run already prints the hammer before confirming (`dry-run.ts:27-57`, `manager.ts:792-867`) |
| Passed lot with relist or withdraw | partial | partial | no | Settlement records `not_sold` with the hammer and paid fee (`machinery-auction.ts:234-290`); the board hides it (`observe-views.ts:1493`); relist is an uncurated specialist form (`action-catalog.ts:2694-2717`); no withdraw verb exists anywhere |
| Settle verb reachable | partial | yes | no | The board button opens `settle_machine_auction` with no prefill (`market-depth.tsx:1287-1295`, `market-desk.tsx:932-941`); settle and relist are uncurated specialist actions (`action-catalog.ts:2694-2717`); Manual lists every tool by raw name (`PlayScreen.tsx:794-820`) |
| Determinism explained | no | no | no | The hammer draws from seed + day + machine id (`machinery.ts:1992-1998`); no UI copy says a retry repeats only on the same day |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **The board estimate is not the settlement basis.** The slice prices the hammer from `machineBookValueCents(machine)` (`observe-views.ts:1507-1508`) - which prefers `purchaseCostCents` when present (`machinery.ts:1918-1933`) - and omits the acquisition date (`observe-views.ts:1509-1518`), so age falls back to the hours proxy. Settlement prices from `fullConditionValueCents(machine)` and passes the acquisition date (`machinery-auction.ts:213-233`). For a machine bought in-run or stamped with a date, the displayed estimate can differ from the hammer on the same day.
- **No estimate range or factor explanation.** Condition, hours/4000 h scale, 4%/year age and the +/-10% market-noise band are all engine values (`machinery.ts:1825-1837`, `:1985-2008`) but the board prints one number with no band and no "why".
- **No reserve guidance, default or bound.** The field is cents-only with `min: 0` (`action-fields.ts:926-929`); the midpoint default, guidance band and pass-risk sentence have no projection behind them.
- **No fee preview, and the fee story differs from the prompt.** There is no listing fee in the core; the 7,500¢ charge is a failed-sale fee posted at settlement (`machinery-auction.ts:234-290`), and relisting costs nothing (`:489-508`). A "Consign - $300 listing fee" button cannot be built honestly yet.
- **Settle and relist have no auction surface.** Both are reached only through the specialist fallback form (`action-catalog.ts:2694-2717`), with no lot card, estimate, hammer reveal or listing context prefilled; the player must type the listing id.
- **A passed - or relisted - lot vanishes from the board.** The slice filters `status === 'open'` (`observe-views.ts:1493`), so a `not_sold` listing (with money already spent), and a live `relisted` one that is still settleable, are invisible. There is no withdraw verb, and `list_machine_auction` refuses a machine that already has a `not_sold` listing (`machinery-auction.ts:64-77`), so the only ways out are relist or sell the machine directly (which closes the listing, `machinery.ts:1580-1584`).
- **Machine identity is an id and the verb is a raw tool name.** The card is titled by `machineId` (`market-depth.tsx:1203-1210`, `:1278-1295`) and the button reads "settle machine auction" from `sliceVerb` (`market-depth.tsx:1212-1214`).
- **No hammer reveal, and the preview spoils one.** The receipt is the only outcome surface, and the Review dry-run shows `grossCents` before the player confirms (`dry-run.ts:27-57`), which contradicts the "hold your breath" fantasy rather than supporting it.
- **No buyer and no top bid.** `settle_machine_auction` returns no buyer or competing-bid data (`machinery-auction.ts:366-382`); the PASSED path shows only the hammer against the reserve (`:271-290`).
- **The binding path is a refusal, not a resolution.** `MACHINE_IN_USE` points at `cancel_work_order` (`machinery-auction.ts:57-63`), which has no curated action; the Equipment desk's Auction check shows the dependents but offers no Finish, Reassign or Keep buttons (`equipment-desk.tsx:1990-2031`).
- **No "Consign another".** The receipt offers the generic "Do another" (`action-dialog.tsx:1127-1131`), not an auction loop that keeps the last hammer.
- **No empty state or entry point.** `EngineSlice` returns null when the slice is absent (`market-depth.tsx:1407-1413`) and the slice is only built when a listing exists (`observe-views.ts:1500-1552`), so with no auction the entire section disappears instead of offering a consign action.
- **The estimate drifts daily, silently.** Market noise is keyed to the day (`machinery.ts:1992-1998`), so the card's number changes each day with no "as of today" label.
- **The listing cap is hidden.** `AUCTION_LIMIT_EXCEEDED` only appears after submitting (`machinery-auction.ts:78-87`).

## Proposed UX

- **Auction board card** in the Market desk: one card per listing in any live state (`open`, `relisted`, `not_sold`), titled by machine name with a small machine glyph, a status chip, the hammer estimate as a labelled range ("estimated hammer $20,000-$25,000, most likely $22,500, before 3% commission and $150 transport"), the reserve, and a closing date once a calendar exists. A passed lot leads with "No sale", the top bid and the fee already paid.
- **Consign sheet** opened from the machine dossier or the board: machine summary (name, year, engine hours, condition word+bar+%), then read-only factor rows (book value, condition factor, hours factor, age years, market-noise band), then the reserve control.
- **Reserve control** in whole hundreds with a stepper, bounded by the listing cap, defaulted to the estimate midpoint; the guidance band is shaded and one sentence updates live: "At this reserve, similar machines sold about 7 of 10 times" or "Your reserve is above the whole estimate range - the lot will probably pass".
- **Deal block above the primary button:** estimate range, reserve, cash after a sale, and the fee facts as they actually are - "No fee to list; $75 failed-sale fee if it passes; relisting is free" - with the button naming the action, not the tool.
- **Hammer reveal** on settle: the lot card flips to "SOLD $23,000" or "PASSED" with "Reserve $24,000 was above the top bid $22,500"; a Skip control jumps to the receipt. The Review preview should show the estimate and the reserve, not the drawn hammer, if the reveal is to mean anything.
- **Settlement ticket** inside the dialog: hammer, commission, transport, net cash, book value and the signed gain or loss, then "Consign another" and "Done".
- **Passed-lot card** with reserve, top bid, fee paid, next sale day and three buttons: "Relist (free)", "Withdraw" and "Sell direct"; the machine stays in the shed until the player chooses.
- **Binding warning** in the consign sheet when the machine has open work: "This baler is on 2 work orders (fields F-3, F-7)"; buttons "Finish the job", "Reassign" (picker of eligible machines) and "Keep it".
- **Primary flow:** shed -> machine -> Consign -> read estimate and factors -> set reserve -> resolve binding -> review the deal block -> Consign -> settle -> hammer reveal -> receipt -> relist or done.
- Keep the board to three layers: board card -> consign sheet -> receipt. The factor table is one disclosure inside the sheet, never a second page.

## Data and server needs

- Extend the `auctions.machines` slice (`observe-views.ts:1503-1528`) to price on the settlement basis (`fullConditionValueCents` plus acquisition date) and publish `machineName`, `estimateLowCents`, `estimateMidCents`, `estimateHighCents`, `noisePct`, `factorRows` (book, condition, hours, age, noise), `feeIfPassedCents`, `closesDay` if a calendar is added, and `realisedPriceCents`/`status` for closed lots instead of filtering them out.
- Add catalog actions or explicit lot-aware prefill for `settle_machine_auction`, `relist_machine_auction` and a new withdraw path; today both are specialist forms (`action-catalog.ts:2694-2717`).
- `list_machine_auction` already returns `listing` and `dealerQuote` (`machinery-auction.ts:113-125`); publish the estimate and fee fields in `action-summary.ts` before the call.
- `action-fields.ts`: reserve as a dollar input with `min`, `max`, `step` (hundreds) and a midpoint `defaultValue`; machine options carry hours, condition and bound state (`entity-options.ts:183`).
- Receipt: already whole (`settlement-preview.ts:37-50`); add the buyer or state "buyer: auction house" honestly, and add condition/status words beside the numbers.
- Add an empty-state slice or a static consign card so the auction section exists before the first listing.

## Accessibility

- Keyboard: machine list -> Consign -> factor disclosure -> reserve slider (arrow keys, Home/End) -> step buttons -> review -> receipt; Escape closes with a discard guard when the reserve changed and returns focus to the machine row.
- The estimate is text: "$20,000-$25,000, most likely $22,500"; the factors are a real `<table>` with row headers; the noise band is a word ("market noise +/-10%"), not a shaded gradient only.
- The hammer reveal is skippable and `aria-live="polite"`; reduced motion swaps the card instantly; results say "sold" or "passed" in words.
- Prices use `tabular-nums` with `$` units; the reserve is announced in dollars even though the tool speaks cents.
- Card titles and gauge labels must use machine names, not `machineId`; the settle button must read a player verb instead of the underscored tool name.
- At 360 px the factor table stacks into labelled rows, the slider thumb and step buttons keep 44 px, and the deal block stays above the button with no horizontal overflow.
- Do not use colour alone for the guidance band: pair it with the sentence and a boundary label.

## Player mental model and learnability

- **Prerequisites:** the student has seen engine hours and condition on a machine card and knows the shed offers direct sales.
- **Likely misconception:** the reserve is the price the player will get. It is a floor; the hammer can land above it or the lot can pass, so the slider must read "reserve = minimum, not estimate" and the reveal must show the top bid.
- **First success:** consign one baler in a guided single-lot auction with a suggested reserve and a guaranteed sale, then see the hammer clear the reserve and the ticket reconcile.
- **Teaching order:** read the estimate and factor rows -> set a reserve -> read the fee facts -> settle -> read the reveal -> decide on a passed lot.
- **Safe practice:** the guided first auction has one lot and a sale, so the reserve and fee loop is learned before a real pass costs the failed-sale fee.

## Usability risks

- **Setting the reserve above the estimate band by accident** - prevention: the band is shaded and the slider warns in words; recovery: the pass risk and suggested reserve stay visible before any commitment.
- **Forgetting that a passed lot costs money** - prevention: the failed-sale fee is stated in the deal block and on the passed-lot card; recovery: Relist (free), Withdraw or Sell direct keeps the machine and the numbers visible until chosen.
- **Consigning a machine bound to a work order** - prevention: the picker disables bound machines with "in use on a work order"; recovery: Finish, Reassign or Keep from the warning.
- **Trust risk - the board estimate read as the hammer** - prevention: the label says "estimated hammer", shows a range and the noise row, and prices on the settlement basis; recovery: the ticket lines hammer, commission and transport against the estimate so a miss is explained.
- **Trust risk - the gross estimate read as the cheque** - prevention: the estimate says "before commission and transport" and the deal block shows net; recovery: the settlement ticket reconciles gross minus commission minus transport to net.
- **Settling from a generic form with no lot context** - prevention: open settle/relist from the lot card with the listing id and estimate prefilled; recovery: the receipt names the listing and the hammer so a mistyped id is caught.

## Emotional experience and pacing

- **Before:** nervous optimism while studying the estimate and choosing a reserve.
- **During:** held breath at the hammer reveal, with the top bid visible as it lands - unless the Review preview has already shown the hammer, which removes the tension.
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
- Should the Review preview withhold the drawn hammer to protect the reveal, or is a preview the fairer choice for a benchmark?
- Should a passed lot charge its fee immediately, or only when the player chooses to relist?

## Acceptance criteria

- [ ] A student can consign a machine, set a reserve and read the outcome without JSON or a raw tool name.
- [ ] The board's estimate is computed on the same basis as the settlement hammer, and the two agree when nothing changed.
- [ ] The hammer estimate is a labelled range with factor rows and an uncertainty band.
- [ ] A reserve-met lot settles to cash, removes the machine and shows a reconciling ticket.
- [ ] A passed lot stays visible, states the fee already paid, and can be relisted, withdrawn or sold direct without losing the machine's numbers.
- [ ] The same seed and the same choices on the same day produce the same hammer, and the UI says so.
- [ ] The settlement ticket reconciles hammer minus commission minus transport to net.
- [ ] A bound machine is blocked or warned before consignment, with a visible way to finish or reassign the work.
- [ ] No raw machine id appears on the board or in the picker; the machine is named and chosen from a list with hours and condition.
- [ ] The reserve is dollar-labelled, bounded, defaulted to the midpoint, and the guidance band is visible while it is set.
- [ ] The fee facts (no listing fee, failed-sale fee, free relist) are in the deal block before Consign and match the engine.
- [ ] The receipt stays in the dialog with hammer, commission, transport, net and gain or loss, plus "Consign another".
- [ ] The board's settle verb opens an auction-aware form with the lot's listing id and estimate, not a bare schema form.
- [ ] The consign flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Hammer formation from book, condition, hours, age and seeded noise, and the reserve comparison, are engine logic (`machinery.ts:1954-2050`); the UI only shows the range and factors.
- Commission (3%) and transport ($150) are engine constants (`machinery.ts:1819-1823`); a listing fee does not exist, and the failed-sale fee is engine logic (`machinery-auction.ts:234-290`).
- Work-order binding comes from the machinery scheduler (`machinery-auction.ts:57-63`).
- There is no auction calendar or closing day in the listing state (`foundation-seams.ts:526-536`); dates need core work.
- There is no buyer identity in the settlement data today; adding one is core work, not a UI invention.
