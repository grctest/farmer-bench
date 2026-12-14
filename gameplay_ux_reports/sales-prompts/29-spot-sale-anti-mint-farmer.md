# Spot sale integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine is genuinely anti-mint - it prices from the market quote, rejects caller price arguments and reports ignored fields - and the guided sale wizard previews a per-lot estimate with a sale channel, but the form still offers price inputs the engine refuses, the bid has no day stamp or stale state, there is no receipt or ledger view after a spot sale, and the rejection copy is a generic "Invalid sale."

## What the prompt asks for

- A spot sale that is simple and trustworthy: choose a lot, see the live bid, see fees, sell.
- A quote breakdown: quantity x price, minus friction, equals net.
- A receipt that matches the quote, with inventory leaving equal to cash arriving.
- A price field that cannot be typed into, or a friendly rejection when it is.
- The market rhythm taught: bids move on report days, and a stale bid should be refreshed.
- A spot board with crop, grade, live bid, unit and buyer per row.
- A sale dialog with a lot picker, quantity stepper, read-only locked quote and fee line.
- A ledger view: cash before/after, inventory before/after, matching deltas.
- An "engine-priced" fairness seal on every quote.
- Warnings before commitment and a refusal that never removes inventory.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spot board with bid, grade, unit, buyer | partial | partial | no | price board `market-desk.tsx:604-637`; lot table `market-depth.tsx:74-214` |
| Live bid with day stamp and change | partial | partial | no | price + change only `market-desk.tsx:611-636`; closes summary `market-desk.tsx:309-321` |
| Locked read-only quote | no | no | no | form inputs are schema-derived `action-catalog.ts:1180-1234`; `priceCents` is a schema arg `input-schema-fallbacks.ts:771`, `markets.ts:221-231` |
| Fees and net in the preview | partial | partial | no | `sale-estimate.ts:19-37` has no friction line; `haul-plan.ts:47-63` has handling only |
| Receipt matching the quote | partial | partial | no | wizard has no receipt stage `grain-sale-wizard.tsx:41-53`; journal receipt `journal-panel.tsx:166-187` |
| Ledger before/after cash and inventory | partial | partial | no | cash delta only `feedback.ts:76-87`; settlement reconciliation `settlement-desk.tsx:518-568` is not sale-wide |
| Price override rejected with explanation | partial | partial | no | engine `markets-tool-sell-spot.ts:249-259`; copy has no `INVALID_SALE` entry `language.ts:3-30` |
| Stale bid flagged and refreshable | no | no | no | no staleness state in `market-teach.ts`; "Quote as of" hidden in `lot-quality.ts:228-235` |
| Unit-aware redirect | partial | partial | no | engine `market-sale-redirect.ts:22-55`; UI shows the unit only `market-depth.tsx:116-117` |
| Fairness seal ("engine-priced") | no | no | no | no such label in `src/_astro/src` |
| Failed sale keeps the lot | yes | yes | n/a | refusal returns unchanged state `markets-tool-sell-spot.ts:249-259` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The form contradicts the lesson: `sell_spot`'s schema includes the ignored price keys (`input-schema-fallbacks.ts:771` from `IGNORED_SALE_PRICE_ARGS`, `markets.ts:221-231`), and `ActionDialog` renders every schema property as an input (`action-catalog.ts:1180-1234`, `action-dialog.tsx:151-215`), so a student can type a price and be refused. The absence of the field is the intended lesson; here the field exists and fails.
- The refusal does not teach: the engine returns `INVALID_SALE` with `rejectionCode: CALLER_PRICING_IGNORED` and `reason: 'spot price is engine-controlled'` (`markets-tool-sell-spot.ts:249-259`), but `language.ts` has no `INVALID_SALE` text, so `OutcomeBanner` shows "Invalid sale." (`outcome-banner.tsx:179-191`). The ignored field is only listed in the journal receipt (`journal-panel.tsx:177-184`).
- No day stamp on the board: the price row shows price and change (`market-desk.tsx:611-617`), while market closes carry day and yearIndex (`market-teach.ts:4-8`) and are only summarized as "N points" (`market-desk.tsx:314-320`). Staleness is therefore invisible.
- No refresh verb: there is no "Refresh quote" control, and the quote is simply re-read on the next turn context (`observation.ts:1067-1080`).
- The preview omits friction: `estimateSale` lists quantity, base, haircut, net quote and gross estimate (`sale-estimate.ts:19-37`), while the engine charges `friction.totalCents` and reports `netRevenueCents = revenue - queueCost - friction` (`markets-tool-sell-spot.ts:938-944`). The player sees a gross estimate and a later, smaller cash change.
- No receipt or ledger view for a spot sale: the wizard ends by opening the action form (`grain-sale-wizard.tsx:41-53`), the post-confirm surface is a toast plus journal text (`GameScreen.tsx:475-505`), and the cash/inventory reconciliation exists only for elevator settlement records (`settlement-desk.tsx:518-568`).
- The bid is not attributed: the spot board has no buyer column and no "engine-priced" seal, so "nobody can talk cash out of thin air" is asserted by trust, not shown.
- Unit mismatch is engine-only: `cropSaleRedirectFor` suggests valid channels (`market-sale-redirect.ts:43-55`) and `bushelOnlyLotBlock` refuses non-bushel lots (`markets-tool-sell-spot.ts:141-155`), but no UI row offers the redirect.
- The AI cockpit shows no quote, fee or posted-cash comparison; the transcript lists tool names only (`protocol.ts:270-277`).

## Proposed UX

- **Spot board** (Market desk): rows per crop/grade with the bid, an up/down arrow plus a word, the day stamp (`day 143`), the unit, the receiving buyer, remaining elevator capacity, and a `Sell` button. A stale row is dimmed with the word "stale - from day 141" and a `Refresh` button. Summary line: "Corn 2YC $4.12/bu - up 3c - day 143".
- **Sale dialog**: lot picker with quality chips, a quantity stepper capped at the lot, a quote panel framed as a ticket with a lock icon and the text "Price set by the market - the elevator sets it, you cannot", then gross, friction items and net. No price input is rendered; if the expert JSON editor is opened, a note says price keys are ignored and why.
- **Receipt drawer** (after confirm): a settlement ticket with gross, each friction line, net in large type, lot and quantity, and a `Copy as text` verb. Below it a ledger strip: cash before -> after, inventory before -> after, and the matching deltas highlighted. A footer seal: "Engine-priced: the quote came from the market, not the seller."
- **Rejection card**: instead of a bare toast, an inline card with the reason in plain language - "You entered a price. The elevator sets the price, so it was ignored; remove the price field to sell." - plus a `Remove price and retry` button that clears the field.
- **Stale handling**: when the quoted day is older than today, the confirm button becomes `Refresh first`; refreshing shows the old and new bid side by side with the difference.
- **Unit redirect row**: "This lot is weighed in tons - sell it through the direct channel instead" with a `Switch to direct` button.
- **Primary flow**: Market -> spot board -> lot -> quantity -> locked quote -> Sell -> receipt -> ledger strip -> next lot or wait for report day.

## Data and server needs

- The result already carries `priceCentsPerUnit`, `marketQuoteUnit`, `grossRevenueCents`, `dryingFeeCents`, `revenueCents`, `frictionCents`, `netRevenueCents` and `ignoredArgs` (`markets-tool-sell-spot.ts:900-960`); project these into the typed `InboxEntryView.details` (`protocol.ts:1179-1189`) so the receipt can render them.
- Add a quote object to `TurnContext`: product, grade, bid cents, unit, buyer, quote day, and a `stale` flag derived from the market clock.
- Expose per-lot friction items (not just the total) from the seller result, and the inventory delta (lot id, before, after) so the ledger strip reconciles.
- Return `rejectionCode` plus `ignoredArgs` in the top-level result envelope, not only in `data`, so `OutcomeBanner` can name the field (`outcome-banner.tsx:85-98`).
- Keep `priceCents` in the schema only for compatibility: either mark it `readOnly` in the generated schema or filter it out of `deriveInputs` for `sell_spot` (`action-catalog.ts:1180-1234`).
- Routes/redaction: keep the buyer's internal queue split hidden while publishing capacity left and the queue estimate.

## Accessibility

- Keyboard path: Market -> Spot -> Up/Down rows -> Enter -> quantity -> Sell; the receipt drawer traps focus and restores it.
- The lock on the price is paired with text, never an icon alone; bid changes use arrows plus words, not colour only.
- All numbers are tabular with units; the receipt can be copied as plain text for a screen reader or a spreadsheet.
- Reduced motion disables the ticker and count-up; the static price table and the final receipt remain.
- Mode labels stay visible: `Guided Farm` on the board, `Manual` + `Human` on the form, `AI` on the cockpit.

## Player mental model and learnability

- **Prerequisites:** the student has a grain lot in holdings and knows the Market is where sales happen.
- **Likely misconception:** you bargain at the elevator. The price is set by the market, and the form should have no price field - the absence is the lesson.
- **First success:** read the bid with its day stamp, sell a lot, and reconcile the receipt net against cash up and inventory down in the ledger strip.
- **Teaching order:** read the bid -> choose a lot and quantity -> locked quote -> fees and net -> receipt and ledger -> stale refresh -> report-day rhythm.
- **Safe practice:** one buyer and one crop in the first week; a failed sale never removes inventory, so retries are free.

## Usability risks

- **Looking for a price field and assuming a bug** - prevention: no price input plus the lock-and-text quote; recovery: the fairness seal explains engine pricing, and the JSON editor note says price keys are ignored.
- **Selling on a stale bid** - prevention: day stamp on each row and a dimmed stale card; recovery: refresh shows the old and new bid before confirm.
- **Misreading net as gross** - prevention: the preview orders gross, friction, net; recovery: the receipt repeats the same net and the ledger strip reconciles it.
- **Selling a lot in the wrong unit** - prevention: the unit repeats on the lot and in the dialog; recovery: an incompatible unit offers the direct-channel redirect, never a silent misprice.

## Emotional experience and pacing

- **Before:** trust with a hint of skepticism - "is this bid real?"
- **During:** quick, frictionless selling with nothing to fiddle with.
- **After:** vindication when the receipt matches and the ledger reconciles.
- **Peak and ending:** the receipt reveal is the peak; the matching ledger strip is the ending. Remove suspicion: the engine-priced seal answers it.

## Juice and feedback moments

- **Bid tick** (level 1): the bid row updates with an arrow and a word; reduced motion: static value; sound: none.
- **Receipt reveal** (level 3, first spot sale only): gross, friction and net reveal in order and the net counts to the settled value; reduced motion: full receipt at once; sound: a cash-register chime, opt-in.
- **Ledger reconcile** (level 2): the cash delta and inventory delta highlight and match; reduced motion: highlighted rows; sound: none.
- **Ignored price override** (level 1): the card names the ignored field and shows the engine price; reduced motion: same; sound: none.

## Open questions

- Does removing the price field teach "market-set price" better than a disabled field with an explanation?
- Do students check the ledger after a sale, or does that need a nudge?
- Is the day stamp enough to signal staleness, or does it need a stronger cue?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The spot sale form has no editable price field.
- [ ] The live bid, its day stamp and the unit are visible before the player sells.
- [ ] The preview shows gross, friction and net, and the receipt shows the same net.
- [ ] Cash increases by exactly the receipt net and inventory decreases by exactly the quantity sold.
- [ ] A stale bid is flagged and can be refreshed.
- [ ] A lot in an incompatible unit is redirected to a valid channel, not silently mispriced.
- [ ] A failed sale leaves the lot intact with a clear reason.
- [ ] The result links to the receipt and ledger entry from the journal/inbox.

## Core dependencies (out of scope)

- How bids are formed, market report timing and price volatility are engine and market-system behavior (`market-rhythm.ts`, `markets.ts`).
- Friction rates and fee schedules are calibrated finance values.
- Which buyers accept which units is catalog truth (`market-sale-redirect.ts:22-55` documents the routing, not the policy).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The form contradicts the lesson: `sell_spot`'s schema includes the ignored price keys (`input-schema-fallbacks.ts:771` from `IGNORED_SALE_PRICE_ARGS`, `markets.ts:221-231`), and `ActionDialog` renders every schema property as an input (`action-catalog.ts:1180-1234`, `action-dialog.tsx:151-215`), so a student can type a price and be refused. The absence of the field is the intended lesson; here the field exists and fails.
  - The refusal does not teach: the engine returns `INVALID_SALE` with `rejectionCode: CALLER_PRICING_IGNORED` and `reason: 'spot price is engine-controlled'` (`markets-tool-sell-spot.ts:249-259`), but `language.ts` has no `INVALID_SALE` text, so `OutcomeBanner` shows "Invalid sale." (`outcome-banner.tsx:179-191`). The ignored field is only listed in the journal receipt (`journal-panel.tsx:177-184`).
  - No day stamp on the board: the price row shows price and change (`market-desk.tsx:611-617`), while market closes carry day and yearIndex (`market-teach.ts:4-8`) and are only summarized as "N points" (`market-desk.tsx:314-320`). Staleness is therefore invisible.
  - No refresh verb: there is no "Refresh quote" control, and the quote is simply re-read on the next turn context (`observation.ts:1067-1080`).
  - The preview omits friction: `estimateSale` lists quantity, base, haircut, net quote and gross estimate (`sale-estimate.ts:19-37`), while the engine charges `friction.totalCents` and reports `netRevenueCents = revenue - queueCost - friction` (`markets-tool-sell-spot.ts:938-944`). The player sees a gross estimate and a later, smaller cash change.
  - No receipt or ledger view for a spot sale: the wizard ends by opening the action form (`grain-sale-wizard.tsx:41-53`), the post-confirm surface is a toast plus journal text (`GameScreen.tsx:475-505`), and the cash/inventory reconciliation exists only for elevator settlement records (`settlement-desk.tsx:518-568`).
  - The bid is not attributed: the spot board has no buyer column and no "engine-priced" seal, so "nobody can talk cash out of thin air" is asserted by trust, not shown.
  - Unit mismatch is engine-only: `cropSaleRedirectFor` suggests valid channels (`market-sale-redirect.ts:43-55`) and `bushelOnlyLotBlock` refuses non-bushel lots (`markets-tool-sell-spot.ts:141-155`), but no UI row offers the redirect.
  - The AI cockpit shows no quote, fee or posted-cash comparison; the transcript lists tool names only (`protocol.ts:270-277`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
