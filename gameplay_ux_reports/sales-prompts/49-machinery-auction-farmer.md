# Machinery auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/49-machinery-auction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The full auction loop exists in the engine - list with a reserve, settle against a seeded hammer, pass on a failed reserve and relist for a flat fee - and the Equipment desk already shows a dependency check before listing; but there is no auction board, no hammer estimate with factors, no reserve guidance, no hammer reveal, no passed-lot card and no settlement ticket, so the auction is only a generic form plus a count.

## What the prompt asks for

- An equipment auction that feels like an event with uncertainty, not a fixed-price sale.
- A hammer estimate with the factors explained: book value, condition, engine hours, age and market noise.
- A reserve the player sets with guidance, and the relist cost of being too greedy made clear.
- Determinism stated: the same seed and choices give the same hammer, so a retry is a lesson, not a slot machine.
- The hammer settled to cash and the machine removed from the shed.
- An "Equipment auction" card on the Market board when a sale is scheduled, a consign action, the hammer reveal and inbox settlement.
- An auction board of upcoming equipment auctions with lot cards (machine, hours, condition, estimate range).
- A consignment dialog: machine summary, estimate with factor rows, reserve slider with a guidance note ("7 of 10 similar machines sold"), listing fee and relist fee.
- A hammer reveal that flips to sold price or `PASSED` with a one-line cause.
- A settlement ticket: hammer, commission, net, machine removed.
- A passed-lot card: reserve, top bid, relist cost and the next auction date.
- An empty state: "No equipment auction scheduled. Direct sales are available in the shed."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| List a machine with a reserve | partial | partial | no | `list_machine_auction` (`machinery-auction.ts:30-124`); generic dialog from `action-catalog.ts:822-830` |
| Hammer estimate with factors | no | partial | no | `get_auction_quote` returns gross + settlement (`quotes.ts:532-615`); no client plan reads it |
| Reserve guidance and pass risk | no | no | no | Reserve is a plain optional number (`machinery-auction.ts:92-112`); no band in the UI |
| Listing and relist fees stated | no | no | no | Reist fee is engine-side (`machinery-auction.ts:357-498`, `machinery.ts:1907`); no fee copy on the form |
| Hammer reveal | no | partial | no | Settle returns sold/passed data (`machinery-auction.ts:225-350`); shown as a generic outcome banner (`outcome-banner.tsx:207-237`) |
| Passed-lot card with top bid | no | no | no | `not_sold` data has gross, reserve and relist cost (`machinery-auction.ts:240-270`); rendered as a code only |
| Settlement ticket (hammer, commission, net) | no | no | no | Data has commission, transport, proceeds, gain/loss (`machinery-auction.ts:330-345`); no ticket |
| Auction board / lot cards | no | no | no | `slices.auctions.machines` has estimate and `reserveMet` (`observe-views.ts:1067-1094`) but renders as a count (`market-desk.tsx:724`) |
| Dependency check before listing | partial | partial | no | Auction check panel (`equipment-desk.tsx:1281-1322`, `machine-dossier.ts:639-696`) |
| Determinism explained | no | no | no | Seeded `machinery.auction` stream (`machinery.ts:2060-2080`); no player-facing copy |
| Empty state | no | no | no | No auction board exists |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The estimate never reaches the player: `get_auction_quote` computes the realised gross, the settlement fees and ignored caller args (`quotes.ts:532-615`), but no `*-plan.ts` or desk calls it, and the auctions engine slice with `grossEstimateCents`/`reserveMet` (`observe-views.ts:1084-1093`) is collapsed to a count by `sliceFacts` (`market-depth.tsx:594-611`).
- Reserve risk is invisible: the reserve is compared against the gross hammer, not the net (`machinery-auction.ts:221-246`), and a reserve above the estimate simply fails as `not_sold` with no warning before the player commits.
- Fees are not stated before commitment: the first listing posts no fee at all, and the 7,500¢ relist fee is charged only on a passed lot (`machinery-auction.ts:448-482`); the form says none of this, so the player cannot see that a pass costs money.
- The passed lot is a dead end in the UI: the data carries `grossCents`, `reservePriceCents`, `relistCostCents` and `reason: 'reserve_not_met'` (`machinery-auction.ts:240-270`), but no card offers `Relist at $X` or `Withdraw`.
- The settlement has no ticket: the sold branch returns hammer, commission, transport, proceeds and gain/loss (`machinery-auction.ts:330-345`) but the player sees only the code sentence; the journal details expander is the only place the raw keys appear (`journal-panel.tsx:203-225`).
- A bound machine blocks listing with a bare `MACHINE_IN_USE` and no enabling tool (`machinery-auction.ts:57`, `179`, `411`); the dependency check warns but offers no Finish/Reassign control (`equipment-desk.tsx:1296-1300`).
- No auction calendar or next date: listings live in `machineAuctions` with `listedYearIndex`/`listedDay` but no scheduled sale day or next-auction date is projected.
- The reveal is not an event: there is no flip, no `SOLD`/`PASSED` stamp, and no top-bid ladder (the bid ladder exists only in the livestock variant of `get_auction_quote`, `quotes.ts:600-614`).

## Proposed UX

- **Auction board** in the Equipment desk (or a Market sub-desk): upcoming equipment auctions with lot cards - machine, hours, condition bar, estimate range and reserve status - plus a `Consign a machine` button and the empty state.
- **Consignment dialog**: machine summary (condition, hours, age, book), an estimate range "$20,000-$25,000, most likely $22,500" with factor rows (book, condition, hours, age, market noise as an uncertainty band), a reserve slider that shades the guidance band and updates a pass-risk sentence ("At this reserve, similar machines sold 7 of 10 times"), and a fee block that says plainly: no listing fee now, $75 only if you relist a passed lot.
- **Hammer reveal**: a lot card that flips with the price ticking to the final hammer, a `SOLD` or `PASSED` stamp, and the one-line cause ("Reserve $24,000 was above the top bid $22,500"). A skip control and instant swap under reduced motion.
- **Settlement ticket**: hammer, commission (3%), transport, net proceeds, gain/loss versus book, and the machine's removal from the shed; a link to the updated equipment list.
- **Passed-lot card**: reserve, top bid, relist fee and the next auction date, with `Relist at $22,000`, `Lower reserve` and `Withdraw` - the machine stays in the shed until sold or withdrawn.
- **Determinism note**: a small line in the consignment dialog - "Same seed, same choices, same hammer; a retry after a pass can land differently only because you changed the reserve or the day."
- **Primary flow**: Equipment -> Auction board -> lot/machine -> estimate and factors -> set reserve -> consign -> reveal -> (sold) ticket, or (passed) relist/withdraw.

## Data and server needs

- Type `desks.sales.auctions.machines` (`protocol.ts:808-810`) with `listingId`, `machineId`, `status`, `reserveCents`, `bookCents`, `grossEstimateCents`, `reserveMet`, `commissionCents`, `netEstimateCents` and `enablingTool`; the engine slice already computes most of these (`observe-views.ts:1067-1093`).
- Project the machine's `ageYears`, `engineHours` and `condition` next to the estimate so the factor rows are engine values (`machinery.ts:1937-2085`).
- Add the next auction day and the relist fee to the auction view so the passed-lot card can name a date (`machinery.ts:1907`).
- Include `enablingTool` and the blocking work-order ids in `MACHINE_IN_USE` from list/settle/relist (`machinery-auction.ts:57`, `179`, `411`).
- Return the hammer, commission, transport, net, gain and loss in the settle result's player-facing details, which already exist in the tool data (`machinery-auction.ts:330-345`).
- Surface `get_auction_quote` as a guided read in the consignment dialog (`quotes.ts:532-615`).

## Accessibility

- The estimate is a labeled range with text ("$20,000-$25,000, most likely $22,500") and the factors are a real table with row headers.
- The reveal can be skipped; results state `Sold` or `Passed` in words; reduced motion swaps the card instantly.
- Prices are tabular with currency units; the reserve slider has a text input and +/- buttons as an alternative.
- The passed-lot card keeps its numbers in the inbox until relisted or withdrawn, with focus moved to `Relist`.
- The auction board is a list of lots with headings, not a canvas.

## Player mental model and learnability

- **Prerequisites:** the student has read a machine's hours and condition and knows the shed also offers direct sales.
- **Likely misconception:** the reserve is the price you will get; it is only a floor, so the slider must say "reserve = minimum, not estimate" and the reveal can land above it or pass.
- **First success:** consign one machine with the suggested reserve and see the hammer clear above it.
- **Teaching order:** estimate and factors -> set reserve -> the fee picture -> hammer reveal -> passed-lot decision.
- **Safe practice:** the first auction is a single lot with a suggested reserve and a likely sale, so the reserve and fee loop is learned before a pass costs $75.

## Usability risks

- **Setting the reserve above the estimate band by accident** - prevention: the slider marks the band and warns "Your reserve is above the estimate range"; recovery: the dialog shows pass risk and a suggested reserve before consigning.
- **Forgetting a passed lot still costs money** - prevention: the relist fee is stated on the form and the passed-lot card; recovery: `Relist` or `Withdraw` keeps the machine and the numbers visible.
- **Consigning a bound machine** - prevention: the picker greys out bound machines with "in use on a work order"; recovery: `Reassign` or `Finish the job` links from the warning.
- **Mistaking the estimate for a guaranteed hammer** - prevention: the estimate is a labeled range with a market-noise row; recovery: the ticket shows hammer, commission and net against the range.

## Emotional experience and pacing

- **Before:** nervous optimism while studying the estimate and choosing a reserve.
- **During:** held breath at the reveal, with the top bid visible as it climbs.
- **After:** vindication when it sells above reserve; a sting, not a shrug, when it passes.
- **Peak and ending:** the hammer dropping is the peak; the settlement ticket - hammer, commission, net - is the ending. Remove any feeling that the result was random.

## Juice and feedback moments

- **Hammer reveal** (level 3): the lot card flips and the price ticks to the final hammer with a `SOLD` stamp; reduced motion: instant card swap with result text; sound: a single gavel knock, opt-in.
- **Reserve slider** (level 1): the guidance band shades and the pass-risk note updates live; reduced motion: same; sound: none.
- **Passed lot** (level 2): the card settles to `PASSED` with reserve and top bid side by side; reduced motion: static card; sound: none.
- **Settlement ticket** (level 2): the net line counts down from the hammer as commission is subtracted; reduced motion: final net with commission highlighted; sound: a register chime, opt-in.

## Open questions

- Is a guaranteed first auction better for learning, or does it teach a false expectation about pass rates?
- Should reserve guidance be a number band, a "7 of 10 similar machines sold" sentence, or both?
- Do students understand commission and relist fees better from the ticket or from a pre-consignment fee total?

## Acceptance criteria

- [ ] A student can consign a machine, set a reserve and read the outcome without JSON.
- [ ] The hammer estimate explains its factors and shows uncertainty.
- [ ] A reserve-met lot settles to cash and removes the machine from the shed.
- [ ] A passed lot charges the relist fee only when the player relists, and keeps the machine.
- [ ] The same seed and the same choices produce the same hammer on retry.
- [ ] The settlement ticket reconciles to the hammer minus commission.
- [ ] A bound machine is blocked or warned before consignment.

## Core dependencies (out of scope)

- Hammer formation from book, condition, hours, age and seeded noise is engine logic (`machinery.ts:2032-2085`); the UI shows an estimate range.
- Commission, transport and relist fees are engine values (`machinery.ts:1899-1907`).
- Work-order binding comes from the machinery system.
- Auction scheduling and buyer demand come from the market calendar.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The estimate never reaches the player: `get_auction_quote` computes the realised gross, the settlement fees and ignored caller args (`quotes.ts:532-615`), but no `*-plan.ts` or desk calls it, and the auctions engine slice with `grossEstimateCents`/`reserveMet` (`observe-views.ts:1084-1093`) is collapsed to a count by `sliceFacts` (`market-depth.tsx:594-611`).
  - Reserve risk is invisible: the reserve is compared against the gross hammer, not the net (`machinery-auction.ts:221-246`), and a reserve above the estimate simply fails as `not_sold` with no warning before the player commits.
  - Fees are not stated before commitment: the first listing posts no fee at all, and the 7,500¢ relist fee is charged only on a passed lot (`machinery-auction.ts:448-482`); the form says none of this, so the player cannot see that a pass costs money.
  - The passed lot is a dead end in the UI: the data carries `grossCents`, `reservePriceCents`, `relistCostCents` and `reason: 'reserve_not_met'` (`machinery-auction.ts:240-270`), but no card offers `Relist at $X` or `Withdraw`.
  - The settlement has no ticket: the sold branch returns hammer, commission, transport, proceeds and gain/loss (`machinery-auction.ts:330-345`) but the player sees only the code sentence; the journal details expander is the only place the raw keys appear (`journal-panel.tsx:203-225`).
  - A bound machine blocks listing with a bare `MACHINE_IN_USE` and no enabling tool (`machinery-auction.ts:57`, `179`, `411`); the dependency check warns but offers no Finish/Reassign control (`equipment-desk.tsx:1296-1300`).
  - No auction calendar or next date: listings live in `machineAuctions` with `listedYearIndex`/`listedDay` but no scheduled sale day or next-auction date is projected.
  - The reveal is not an event: there is no flip, no `SOLD`/`PASSED` stamp, and no top-bid ladder (the bid ladder exists only in the livestock variant of `get_auction_quote`, `quotes.ts:600-614`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
