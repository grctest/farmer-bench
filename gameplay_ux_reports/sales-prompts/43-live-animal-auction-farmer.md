# Live animal auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/43-live-animal-auction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `manage_livestock action:auction` runs a real sealed-bid ring that settles commission, shrink and yardage through the shared cull-settlement seam, and a new engine-only `get_auction_quote` can project a ladder and fees without mutating state. But the reserve is still fixed by the engine at 85% of the welfare-adjusted base, the caller's reserve is discarded, the result carries only the winning bid, an unsold lot returns the herd unchanged with no fee posted, and no auction surface exists in the dashboard.

## What the prompt asks for

- An auction day with a market-board header (house, date, species, buyer demand) instead of an instant form.
- Consigning animals singly or as a lot, with the listing fee and transport posted at consignment.
- A player-set reserve with a suggested band and a plain statement of the odds of going unsold.
- Every deduction shown before the hammer: commission, shrink, yardage, trucking.
- A sealed-bid reveal ordered highest first with a visible "your reserve" line.
- A results panel with hammer, commission, shrink, yardage, trucking and net, or "UNSOLD - reserve not met" with the fees.
- Reserve failure as a real recorded loss (fees plus transport), not a free retry.
- Re-consign, sell privately or keep after an unsold lot, with the animal's feed cost visible.
- A first auction with a suggested reserve and a guaranteed tutorial bid, so the flow is learned without a loss.
- Transport as a hauling work order with a driver and cost.
- Accessible reveal (skippable, static under reduced motion), ¢/lb and total dollars, lb and kg, and a reserve table with a text summary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Auction day card and market-board header | no | no | no | No livestock auction surface exists; `suggestions.ts` has no auction branch (`buildSuggestions`, `src/_astro/src/game/suggestions.ts:103-463`), and the Market `Auctions` slice is fed only by machine listings and land lots (`src/farmbench/engine/observe-views.ts:1492-1552`, `src/_astro/src/components/game/market-desk.tsx:1329-1333`) |
| Consign one animal or a lot | partial | partial | partial | `auction-livestock` targets one herd with a head count (`src/_astro/src/game/action-catalog.ts:1199-1208`); the handler bounds head to herd head (`src/farmbench/tools/livestock/registry-livestock-depth.ts:269-284`) and has no lot grouping |
| Transport choice at consignment | partial | partial | no | The handler reads `transport`/`transportHours` (`registry-livestock-depth.ts:347-370`), but the guided dialog only exposes `headCount` (`action-catalog.ts:1207`) and the `manage_livestock` hint table lists only head/housing (`src/_astro/src/game/action-fields.ts:846-856`) |
| Player-set reserve with guidance | no | no | no | Reserve is `welfareAdjustedAuctionBaseCentsPerHead * AUCTION_RESERVE_FRACTION` (`registry-livestock-depth.ts:89`, `:421-423`); `reserveCentsPerHead` is echoed as ignored (`:396-402`) |
| Deductions itemized before the hammer | partial | partial | partial | The fee schedule resolves inside the handler (`registry-livestock-depth.ts:388-395`) and the sold settlement is returned (`:483-508`); the only preview is the generic dry run, which executes the handler and reveals the seeded hammer (`src/farmbench/tools/dry-run.ts:27-56`) |
| Sealed bid ladder, highest first | no | no | no | The ladder is generated (`src/farmbench/engine/livestock-processing.ts:1180-1207`) but `auctionSale` returns only the winning bid (`:678-769`) and the handler publishes only spread and settlement (`registry-livestock-depth.ts:420-432`, `:483-508`) |
| Results panel with net or UNSOLD | partial | partial | partial | Sold results render through `SettlementTicket`/`ToolReceipt` (`src/_astro/src/components/game/action-dialog.tsx:1006`, `:1136-1160`); `appliedFees` is a nested record the flatten step skips (`src/_astro/src/game/settlement-preview.ts:143-164`), and UNSOLD is only a code plus banner copy (`src/_astro/src/game/language.ts:346-347`) |
| Reserve failure as a recorded loss | no | no | no | `AUCTION_UNSOLD` returns the unchanged state with zero fees (`registry-livestock-depth.ts:433-439`, `livestock-processing.ts:733-747`) |
| Re-consign, sell privately or keep | partial | partial | no | Retrying the same action is possible; cull and direct sell are separate catalog verbs (`action-catalog.ts:1217-1224`, `:513-520`); there is no unsold card or next-step choice |
| Sale gate before consignment | yes | partial | partial | The ring runs the livestock sale gate (`registry-livestock-depth.ts:285-319`) and the herd page shows the ordered gate (`src/_astro/src/components/game/animals-desk.tsx:1998-2002`, `src/_astro/src/game/herd-plan.ts:855-918`) |
| Welfare visibly changes bids | partial | partial | no | Welfare multiplies the base (`registry-livestock-depth.ts:411-414`) and returns in the result (`:506-507`), but nothing shows the factor before commitment |
| Seeded, reproducible bids | partial | no | no | Seeded per herd, day and phase (`registry-livestock-depth.ts:371-385`); no replay surface shows the same ladder twice |
| Auction-versus-cull comparison | no | no | no | No screen compares the two outlets; the new `get_auction_quote` is not in any catalog (`src/farmbench/tools/registry/quotes.ts:529-611`, no match in `src/_astro/src`) |
| Empty state with the next auction day | no | no | no | No auction calendar read exists; nothing can render a next-auction line |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No livestock auction board anywhere in the dashboard. The Market `Auctions` slice is machine and land only (`observe-views.ts:1492-1552`), and the Animal desk herd board still caps its action chips at three (`animals-desk.tsx:2190-2196`), so `Auction livestock` can be crowded out of a herd row.
- The reserve is not a player decision. The fixed fraction is applied inside the handler and the caller's reserve is deliberately discarded (`registry-livestock-depth.ts:89`, `:396-402`, `:421-423`), so the UI cannot honestly offer a reserve slider yet.
- No pre-commit economics. Commission bps, yardage per head, shrink percent and the transport multiplier all resolve after the ladder (`registry-livestock-depth.ts:388-395`, `:424-432`), and the only preview is a dry run that already knows the hammer.
- No bid ladder in the result. `auctionBidsForState` builds the bids (`livestock-processing.ts:1193-1206`) but the handler returns only `winningBidCentsPerHead`, `buyerId`, `spreadFraction` and the settlement (`registry-livestock-depth.ts:483-508`).
- The Review step spoils the ring: bids are seeded deterministically from herd, day and phase (`registry-livestock-depth.ts:371-385`) and the livestock domain accepts dry run (`src/farmbench/tools/registry.ts:235-247`), so a student can see the exact hammer before confirming.
- Unsold is free today: `AUCTION_UNSOLD` returns the unchanged state (`registry-livestock-depth.ts:433-439`), so there is no listing fee, yardage or transport loss - the prompt's "real recorded loss" does not exist and the UI must not pretend it does.
- `get_auction_quote` exists but cannot back the auction yet. It is not in the frontend catalog, and its livestock branch prices a generic default cull animal from fixed draws rather than the selected herd's weight, grade, welfare or reserve (`quotes.ts:588-608`), so wiring it as-is would show a plausible but wrong number.
- The result receipt still leaks engine vocabulary: `OutcomeBanner` prints ignored args as struck-through raw keys (`src/_astro/src/components/game/outcome-banner.tsx:382-394`), raw cents with no unit formatting (`:596-609`), a raw `Code:` line (`:611-615`) and an `Open {enablingTool}` button naming the tool (`:552-561`).
- The Market `Auctions` slice dead-ends: its verb is the raw tool id (`src/_astro/src/components/game/market-depth.tsx:1212-1214`) and `settle_machine_auction` has no catalog action, so `openTool` silently does nothing (`market-desk.tsx:932-941`).
- The head-count field has no maximum and no "N head available" hint (`action-fields.ts:846-849`); the server refuses overdraw only after submit (`registry-livestock-depth.ts:278-284`).

## Proposed UX

- **Auction sheet** (Market > Livestock auction, plus an "Auction day" card on the season strip when a sale is scheduled): a board header with house, date, species accepted and one bid-climate word, then lot rows - species glyph, head, estimated weight, grade band, last clearing band - and one primary verb, `Consign animals`.
- **Consignment sheet** from a herd card's `Send to the ring`: animal picker (herd, head, average weight, sale-gate chips), a lot-grouping toggle, transport condition and hours, and a preview block - `12 head · 1,180 lb avg · base 78¢/lb · welfare ×1.02 · reserve 66¢/lb · commission 2.0% + $1.50/head yardage · shrink 2.5% · est. net $8,412 if the top bid clears`.
- **Reserve block**: a slider clamped to the published plausible band with the marker drawn against recent clearing prices and one sentence - `At this reserve, roughly 1 in 5 similar lots went unsold last sale`. Until the engine honours a caller reserve, render it read-only as `Reserve set by the ring (85% of the adjusted base)` with no slider.
- **Bid reveal**: an ordered list of sealed bids (`Bidder A 71¢/lb`, highest first) with a horizontal reserve line and the gap in words; each row is text, not only a bar; `Skip to the result` is always present.
- **Results panel**: a settlement ticket - hammer, head, gross, commission, shrink, yardage, transport, net - or `UNSOLD - reserve not met` with exactly what was charged, and two next-step buttons, `Re-consign` and `Sell privately`.
- **Unsold card** in the herd history: reserve, top bid, the gap and the fees already spent, plus the animal's feed cost per day from the herd card.
- **No spoiler in Review**: the auction's Review step shows the fee schedule and the downside, not the hammer; the reveal happens on commit.
- Primary flow: auction day card -> auction sheet -> consign -> reserve -> review -> confirm -> bid reveal -> results -> next step.

## Data and server needs

- Promote the ring's base, welfare multiplier, fee schedule, reserve fraction, shrink percent and transport score into a typed readout (today only fragments are returned, `registry-livestock-depth.ts:483-508`), so the preview never re-derives engine numbers.
- Fix and then wire `get_auction_quote` for livestock: it must read the selected herd (weight, grade, welfare, reserve) rather than `defaultCullPriceCentsPerHead` with fixed draws (`quotes.ts:588-608`), and it needs a catalog entry before any screen can call it.
- Return the ordered bid ladder through `ToolEnvelopeSummary.details` alongside the winning bid; the ladder already exists at `livestock-processing.ts:1193-1206`.
- A caller-supplied reserve needs engine acceptance and validation (`registry-livestock-depth.ts:396-402` rejects it today); that is core work, not a UI field.
- An unsold outcome needs a persisted fee/transport loss before the UI can show one (`:433-439` returns unchanged state, and `auctionSale` reports zero fees on failure, `livestock-processing.ts:733-747`).
- An auction calendar read (species, day, house, demand event) from the market calendar, so the day card is not invented.
- Keep all price-like caller args ignored and echoed (`registry-livestock-depth.ts:396-402`); the UI shows only engine values.

## Accessibility

- Keyboard path: auction card -> sheet -> consign -> reserve field (arrow keys, Home/End when the slider exists) -> Review -> Confirm -> reveal (`Skip`) -> results; focus stays in the sheet and Escape closes it with a discard guard.
- The bid ladder is an ordered list read in price order, with the reserve as a sentence (`Reserve $Y; the top bid cleared it by $Z`) as well as a marker.
- Prices show ¢/lb and the dollar total; weights show lb and kg; money uses tabular figures so the reveal does not reflow.
- Reduced motion turns the bid flip and gavel into a static list and the final table; sound is opt-in and every auction sound has a visual twin.
- Reserve guidance is a small table plus a text summary, never a chart alone.
- At 360 px the deductions table stays readable (amounts right-aligned, labels wrapping), the bid reveal rows stack bidder above price, and there is no horizontal overflow.
- Axe reports no serious or critical violations with the consignment dialog and results panel open; the reserve slider has a text alternative naming its value and band, and deduction rows pair each label with its amount.

## Player mental model and learnability

- **Prerequisites:** the student owns a herd that passes the sale gate and can read a weight and a price per pound.
- **Likely misconception:** the hammer price is what lands in the bank. The preview must name commission, shrink, yardage and transport separately before the confirm button.
- **First success:** consign one animal, read the bid ladder against the reserve, and reconcile the net on the results ticket.
- **Teaching order:** auction day -> consignment -> reserve meaning -> deductions -> bid reveal -> unsold outcome -> cull alternative.
- **Safe practice:** a tutorial lot with one head and a guaranteed clearing bid teaches the flow; the dry-run preview shows the settlement without spending a round - but it must not show the seeded bids first.

## Usability risks

- **Expecting hammer price as net** - prevention: the preview itemizes every deduction and the ticket repeats them; recovery: the journal line reconciles gross to net.
- **Setting the reserve too high** - prevention: the guidance band and the unsold-odds sentence; recovery: re-consign lower or sell privately. Until the reserve is player-editable, the copy must say the ring sets it.
- **Trust risk - an unsold lot read as a free retry** - prevention: say `no fee posted` only while that is true, and show the animal's feed cost per day; recovery: re-consign or cull.
- **Trust risk - the preview shows the hammer before the sale** - prevention: Review shows fees and downside, not the seeded bid ladder; recovery: the reveal is the committed result.
- **Trust risk - the seeded ladder feels rigged** - prevention: the ladder is ordered and the reserve line visible; recovery: a same-seed replay reproduces the same bids once replay exists.
- **A disabled consign button with no reason** - prevention: the sale-gate chips name standstill, quarantine or withdrawal beside the button (`herd-plan.ts:855-918`); recovery: the remedy action opens from the banner.
- **The head count over the herd size** - prevention: show `N head available` and clamp the field; recovery: the server refusal names available head (`registry-livestock-depth.ts:278-284`).

## Emotional experience and pacing

- **Before:** sale-day anticipation with the animal card open and the gate chips already read.
- **During:** tension at the reveal, sharpest when the top bid sits near the reserve line.
- **After:** elation when the hammer falls your way; a fair, quiet setback when unsold.
- **Peak and ending:** the bid reveal is the peak; the net-to-you ticket is the ending. Remove mystery, not suspense - every deduction has a line.

## Juice and feedback moments

- **Bid reveal** (level 3, milestone): bids appear in order with the reserve line, one row at a time; reduced motion: the full static list; sound: an opt-in auctioneer murmur.
- **Hammer falls** (level 3, milestone): a gavel beat, then the ticket resolves from gross down through each deduction to net; reduced motion: the final table; sound: one gavel hit, opt-in.
- **Unsold** (level 1): a quiet `UNSOLD - reserve not met` card with the top bid and the gap; reduced motion: same; sound: none - no buzzer.
- **Reserve marker** (level 1): the marker moves against the clearing band and the odds sentence updates; reduced motion: the table updates; sound: none.

## Open questions

- Do students set a reserve toward the top of the guidance band when it is finally theirs to set?
- Is the unsold lesson felt better with transport shown as spent, or with the animal's feed cost per day?
- Does an auction-versus-cull side-by-side reduce regret after a bad sale, or paralyze the decision?

## Acceptance criteria

- [ ] A student can consign an animal and read the result without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The preview names commission, shrink, yardage and transport before confirmation.
- [ ] The bid ladder is shown in price order with the reserve marker and a text alternative.
- [ ] The results ticket reconciles gross to net, and an unsold lot states exactly what was and was not charged.
- [ ] The animal leaves the herd only when the sale settles.
- [ ] No caller-supplied price or reserve is editable in the UI.
- [ ] The same seed reproduces the same bids.
- [ ] The reserve is bounded, unit-labelled and defaulted to the middle of the suggested band, and one value backs both the slider and the field.
- [ ] The consignment review shows estimated gross, each deduction tagged estimate, net if sold and loss if unsold before Confirm.
- [ ] A test names the reserve gate: a bid below the reserve cannot settle a sale, and the unsold fees are still charged.

## Core dependencies (out of scope)

- A player-settable reserve: the engine fixes the fraction and ignores the argument (`registry-livestock-depth.ts:89`, `:396-402`).
- An unsold fee and transport loss posted to the ledger (`:433-439`).
- Bid generation from price, reserve fraction and commission rates; shrink and yardage rates; transport welfare rules.
- Auction scheduling and buyer-demand events from the market calendar; premium tiers and buyer-standing effects.
