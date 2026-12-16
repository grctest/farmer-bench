# Valuation, refusal and distressed sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/07-valuation-refusal-and-distressed-sale.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market and Settlement desks already show engine-quoted lots with an itemized estimate, a per-buyer net comparison, standing cards and a ticket-versus-posted reconciliation; but there is no stale-quote state, no refusal card with a release action, no outlet matrix, no distressed-sale dialog and no lien on the sale path.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/07-valuation-refusal-and-distressed-sale.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 248 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The ticket itemizes every fee and discount before confirm and after settlement | gap holds | gap: no sale ticket itemizes fees and discounts either before confirm or on the receipt - the wizard estimate and the settlement ticket share no line order, and a persisted receipt keeps the net only [assertion: Error: expect(locator).toBeVisible() failed] |
| Every outlet consumes the same grade, hold, withdrawal, safety and standing truth | gap holds | gap: no outlet matrix compares the same grade, hold, withdrawal, safety and standing at each buyer - one channel family is shown at a time; F07-02/F07-03 show the elevator and specialty settlement skipping the shared hold gate, and F07-04 shows donation/livestock product skipping the lien guard [assertion: Error: expect(locator).toBeVisible() failed] |
| A refusal names its code in plain words and the enabling action | gap holds | gap: no refusal card states a code in plain words with the action that releases it - a suspended buyer is greyed with no code and no release [assertion: Error: expect(locator).toBeVisible() failed] |
| A distressed sale shows the normal value, the offered value and the difference | gap holds | gap: no distressed window shows the normal value against the offered value; the only distress reason is an emergency-loan borrowing note, while forced liquidation applies published haircuts (inventory 0.85, machinery 0.75, structures 0.5) [assertion: Error: expect(locator).toBeVisible() failed] |
| Replaying a ticket or auction cannot double-post cash or double-remove a head | gap holds | gap: no ticket row reports an already-settled replay or a once-only removal - the receipt board exists but the confirm path never warns; the engine itself is once-only by elevatorSettlementTicketId and auction listing status [assertion: Error: expect(locator).toBeVisible() failed] |
| Buyer standing changes only through recorded outcomes | gap holds | gap: the buyer card does not name the recorded event that moved standing or the terms it changed - and F07-05 shows the elevator applying both the price and terms reputation multipliers to one sale [assertion: Error: expect(locator).toBeVisible() failed] |
| The sale wizard keeps one line order from preview to receipt; the settled net… | gap holds | gap: no sale wizard previews a line order and reconciles it against the receipt - the two surfaces are different line sets [assertion: Error: expect(locator).toBeVisible() failed] |
| Outlets are pickers filtered to those that accept the lot's unit and grade, with… | gap holds | gap: no outlet picker is filtered by the lot unit and grade with a visible reason on the disabled rows [assertion: Error: expect(locator).toBeVisible() failed] |
| Confirm sale is disabled with a visible reason while the quote is stale or a hold is… | gap holds | gap: no confirm is disabled with a written stale-quote or hold reason and a link to the release action - a lot quote has no day or tick stamp at all [assertion: Error: expect(locator).toBeVisible() failed] |
| The distress dialog shows normal value, offered value, the difference and the window… | gap holds | gap: no distress dialog shows the four values before accept or repeats them on a receipt [assertion: Error: expect(locator).toBeVisible() failed] |
| The ticket and outlet matrix fit 360 px without horizontal overflow; axe reports no… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--192cb--with-the-sale-wizard-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--192cb--with-the-sale-wizard-open-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The ticket and outlet matrix fit 360 px without horizontal overflow; axe reports no…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe on the ticket/outlet matrix at 360 px reports `scrollable-region-focusable`: the scrollable region has no keyboard access.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Quote from state: grade, moisture, condition, hold, withdrawal, standing and unit drive the price, not a typed label.
- Itemized net: every fee, discount and dockage visible before confirm and repeated on the receipt.
- Refusal legible: the exact code in plain words, the reason and the enabling action that releases it.
- No weaker outlet: spot, elevator, direct, specialty, processing, donation and collateral consume the same gate.
- Standing earned: a suspension or default moves only through recorded outcomes, and a suspended buyer cannot be priced around.
- Distressed honest: a forced or late sale shows the haircut, not a hidden one.
- Once-only settlement: replaying a ticket or auction does not double the cash or remove the head twice.
- Stale quotes cannot settle: an expired bid is marked and must be refreshed.
- Screens: market board, ticket drawer, refusal card, buyer card, processing card, distressed dialog, lien card, custom-work card, teaching empty state.
- Feedback: pre-commit net and standing terms, post-commit receipt with the same lines and the inventory removal, never hidden discounts, refusal codes or haircuts; duplicate and unavailable-number honesty; a fixed line order from preview to receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Quote from state | partial | partial | no | `SaleableLotView` carries grade, moisture, standing multiplier, dockage (`protocol.ts:1060-1100`); the wizard prices the lot and says a typed price is ignored (`grain-sale-wizard.tsx:67`, `:241-244`, `sale-estimate.ts:35-145`) |
| Itemized net before confirm and on receipt | partial | partial | no | estimate rows in the wizard (`sale-estimate.ts:35-145`); settlement ticket from a preview (`market-depth.tsx:451-528`, `action-dialog.tsx:983-1050`); persisted receipts keep the net only (`market-depth.tsx:548-618`, `protocol.ts:1360-1372`) |
| Refusal legible with release action | partial | partial | no | sale gates exist per family (`sale-gate-banner.tsx:35-99`); the market board only lists suspended buyers and a warning (`market-desk.tsx:1001-1006`, `market-depth.tsx:308-313`) |
| Every outlet shares one gate | partial | partial | no | one channel family at a time (`grain-sale-wizard.tsx:17`, `:63-66`); no outlet matrix |
| Standing earned and attributed | partial | partial | no | buyer facts and suspension cause (`buyer-card.tsx:38-91`, `:24-31`); no event history or next-year term |
| Distressed sale honest | partial | no | no | only an emergency-loan distress reason (`finance-desk.tsx:475-485`, `finance-plan.ts:829-897`); no distress dialog; insolvency recovery tab (`settlement-desk.tsx:658-681`) |
| Once-only settlement | partial | partial | no | the receipt board is persisted (`market-depth.tsx:548-618`); no duplicate-settlement message on the sale path |
| Stale quotes cannot settle | no | no | no | no stale stamp or disabled confirm anywhere in the market UI |
| Compare outlets side by side | partial | partial | no | per-buyer net estimate (`market-depth.tsx:255-449`); no per-outlet comparison |
| Ticket reconciles preview to posting | partial | partial | no | ticket vs posted table (`settlement-desk.tsx:550-601`, `ticket-reconcile.ts:40-72`); the wizard's estimate and the settlement ticket are different line sets |
| Lien card on the sale path | no | no | no | pledged lots live only on the Finance lender shelf (`finance-desk.tsx:278-325`) and the collateral table (`:1740-1800`) |
| Processing and custom-work cards | partial | partial | no | custom-hire offers with standing and cap (`market-depth.tsx:620-686`); no processor slot/commission card (`grain-sale-wizard.tsx:20-36` names the family only) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- No stale state exists: a lot quote has no day or tick stamp, and the action dialog's Confirm is never disabled for an expired quote (`action-dialog.tsx:422-440`); the only freshness language is the farm context stamp (`farm-desk.tsx:176-191`).
- The wizard estimate (`sale-estimate.ts:35-145`) and the settlement ticket (`settlement-preview.ts:175-217`) share no line order, so a player cannot check one against the other; the reconciliation on the Settlement desk works only from ticket record fields (`ticket-reconcile.ts:40-72`).
- Post-commit receipts persist only the net (`market-depth.tsx:543-546`, `:611-615`), so the "receipt repeats the preview" promise cannot be kept after the turn.
- No refusal card on the market path. A suspended buyer is greyed in the BuyerBoard (`market-depth.tsx:268-286`, `:342-373`) with no code, no affected ids and no release action; the gate exists only inside herd/milk/flower/grain wizards (`sale-gate-banner.tsx:35-99`).
- No outlet matrix: the same lot is never shown at spot, elevator, direct, specialty, processing, feed, donation and collateral together, so a weaker outlet that silently checks less is invisible.
- No distressed-sale dialog. Nothing shows normal value, offered value, difference and the closing window together; the emergency-loan `distressReason` (`finance-desk.tsx:475-485`) is about borrowing, not about a forced sale.
- A pledged lot is never marked on the market or in the sale wizard. The lien is on the Finance shelf (`finance-desk.tsx:278-325`), and `PledgedLotView` has `lienReleased` (`protocol.ts:1680-1687`), but the sale lot does not read it.
- No processor slot or commission card; livestock processing is a family label in the wizard (`grain-sale-wizard.tsx:20-36`).
- Standing has no event that moved it and no terms applied next year; the honest "not published" note (`buyer-card.tsx:104-116`) is good but leaves the cause invisible.
- When the wizard has no available channel it says "No sale channel is available right now" (`grain-sale-wizard.tsx:245-248`) with no reason and no enabling tool.
- No duplicate-settlement message; the receipt board exists but the confirm path does not warn if the same ticket is replayed.
- The custom-hire board shows offers but the payout card never cites a completed order as evidence (`market-depth.tsx:620-686`).

## Proposed UX

- **Sale wizard as one deal screen:** lot on the left, outlet matrix in the middle, ticket on the right with a fixed line order - gross, grade discount, moisture dockage, handling, freight, reputation terms, net. The order never changes between preview and receipt.
- **Outlet matrix rows:** spot, elevator, direct, specialty, processing, feed, donation, collateral. Columns: unit gate, grade, hold/withdrawal, standing, fees, net per unit. A refused row is disabled with its reason on its face and a "Release" link to the enabling action; the best legal net is highlighted, never the best unconstrained one.
- **Quote header:** "Quoted day 212, 08:14" plus a source chip (`lot-value` or `market-grade` from `protocol.ts:1068-1070`). When stale, a dim banner appears, the ticket goes muted and Confirm is disabled with "Refresh the quote" beside it.
- **Refusal card in place of the ticket:** code chip (e.g. `WITHDRAWAL_ACTIVE`), one plain sentence, the affected lot or animal id, the outlet, and the release action(s) as buttons; "Try another outlet" keeps the lot selected.
- **Distressed dialog:** the normal value, the offered value, the difference and "why now" with the window close time; accepting settles at the lower value and the receipt keeps the haircut line. The accept button is a deliberate slower press, not a reflex.
- **Lien card on the lot:** asset, lender, lien amount, payoff state, release action and the blocked sale; it links to the Finance shelf row.
- **Buyer card:** band, score, price and payment multipliers, delivery standing, the event that moved it and the term it applies next year.
- **Receipt:** stays in the dialog like the action receipt (`action-dialog.tsx:443-456`), repeats the same lines, states cash posted and "lot removed once", and offers "Sell another".
- **Primary flow:** Market desk -> lot row -> open the wizard -> read the outlet matrix -> a refusal on the best price opens the refusal card -> release or pick another outlet -> ticket lines settle in order -> Confirm -> receipt -> the lot row disappears from storage and the Settlement desk shows the posted ticket.
- **Empty state:** "Nothing to sell yet. Harvest, milk or finish an animal and it will appear on the board."

## Data and server needs

- Extend `SaleableLotView` (`protocol.ts:1060-1100`) with `quoteDay`, `quoteTick`, `quoteStale`, `hold`, `withdrawalDaysRemaining`, `lienCents`, `lienReleased`, `enablingTool` and a per-outlet gate array (outlet, code, plain reason, enabling tool, net if legal).
- Persist receipt line items with the ticket - or freeze the preview quote by id - so the receipt can repeat the preview (`protocol.ts:1360-1372` currently keeps only the net).
- Add a once-only settlement key and expose it so a replayed ticket can be disabled as "already settled".
- Type the `auctions`, `culls`, `disposal` and `assetSales` slices (`protocol.ts:1405-1414`) or at least expose the distress window and offered value fields.
- Add standing events (counterparty, event, score before/after, band, term applied) to the counterparty projection.
- Add processor slot, booking key, commission and head write-down to the livestock processing view.
- Keep `redactSeeds` (`observation.ts`): standing, gate codes and haircuts must survive redaction.

## Accessibility

- Keyboard path: Market board -> lot -> outlet row -> ticket -> confirm; the outlet table keeps row order and the selected lot.
- Refusal, hold, standing and stale states are icon plus text, never colour alone; the stale ticket is labelled, not only dimmed.
- Money is dollars and cents with tabular figures; every deduction carries its unit (per bu, per head, flat).
- Reduced motion: the ticket appears with final lines instead of counting; the distressed net settles instantly.
- Plain words for basis, dockage, standing, lien and distressed with first-use tooltips (`glossary.ts:405-476`).
- At 360 px ticket lines wrap with the amount right-aligned and the outlet matrix becomes one outlet per row; Confirm sale and Accept distressed are at least 44 px.
- Axe reports no serious or critical violations with the sale wizard and the distress dialog open.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a price and a buyer, and quality changes what is paid.
- **Likely misconception:** "The highest posted price is the best sale." The correction: grade, moisture, fees, basis, standing and timing decide the net.
- **First success:** one sale where the receipt matches the previewed net to the cent.
- **Teaching order:** spot ticket -> grade discount -> refusal -> standing -> processing -> lien -> distressed sale.
- **Safe practice:** practice mode where every sale is previewed and contracts can be inspected before signing.

## Usability risks

- **A stale quote settles a sale** - prevention: the quote is stamped and Confirm is disabled when stale; recovery: refresh from the board and the stamp clears only when a new quote returns.
- **Fees are discovered after the sale** - prevention: the ticket itemizes every line before confirm; recovery: the receipt keeps the same lines and the same order.
- **A refusal is read as a bug** - prevention: the refusal card states the rule and the way out; recovery: the journal keeps the code in plain language.
- **Trust risk: the settled net differs from the preview** - prevention: preview and receipt share one line order and one basis; recovery: the mismatch is shown as a delta with the record id.
- **A disabled Confirm has no visible reason** - prevention: the reason sits beside the button ("Refresh the stale quote", "Withdrawal ends day 214"); recovery: the reason links to the enabling action.
- **The distressed haircut is read as the normal price** - prevention: normal value, offered value and the difference appear together with the window's close time; recovery: the receipt keeps the haircut line.

## Emotional experience and pacing

- **Before:** anticipation and a little calculation.
- **During:** focus while comparing outlets and reading the ticket.
- **After:** satisfaction when the net is understood; sober acceptance when it is not what was hoped.
- **Peak and ending:** the peak is the first fully understood sale; the ending is the season total on the Settlement desk. Remove the feeling of being tricked by the buyer.

## Juice and feedback moments

- **Ticket settles** (level 2): the net counts to its final value and each line settles in order; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Refusal lands** (level 2): the card appears with the code and the way out, calm rather than red-alarm; reduced motion: static card; sound: one low note, opt-in.
- **Distressed sale** (level 3): the haircut line appears and the net settles slowly; reduced motion: final numbers; sound: none or a quiet, serious tone, opt-in.
- **Standing moves** (level 2): the buyer card settles on its new terms; reduced motion: static value; sound: one muted stamp, opt-in.

## Open questions

- How many price signals can a beginner read before the board becomes noise?
- Should the ticket be the primary teaching surface, or the board?
- Is a distressed sale better taught as a dialog or as a visible window on the board?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The ticket itemizes every fee and discount before confirm and after settlement.
- [ ] Every outlet consumes the same grade, hold, withdrawal, safety and standing truth.
- [ ] A refusal names its code in plain words and the enabling action.
- [ ] A distressed sale shows the normal value, the offered value and the difference.
- [ ] Replaying a ticket or auction cannot double-post cash or double-remove a head.
- [ ] Buyer standing changes only through recorded outcomes.
- [ ] The sale wizard keeps one line order from preview to receipt; the settled net reconciles to the preview or shows the delta with its record.
- [ ] Outlets are pickers filtered to those that accept the lot's unit and grade, with incompatible ones disabled and their reason visible.
- [ ] Confirm sale is disabled with a visible reason while the quote is stale or a hold is active, and the reason links to the enabling action.
- [ ] The distress dialog shows normal value, offered value, the difference and the window close time before accept, and the receipt repeats them.
- [ ] The ticket and outlet matrix fit 360 px without horizontal overflow; axe reports no serious or critical violations with the sale wizard open.

## Core dependencies (out of scope)

- Prices, basis, grade discount tables and elevator fees are engine and catalog truth.
- Standing, reputation multipliers and suspension rules are engine models.
- Processor capacity, auction fees and lien rules are engine systems.
- Settlement, NAV and ticket idempotency are engine postings; the UI displays and reconciles them.
