# Valuation, refusal and distressed sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/07-valuation-refusal-and-distressed-sale.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market and Settlement desks now show engine-quoted lots with a quality drawer (spot quote and its source, price source, moisture, dockage, bin mixing, PHI, sample grade), a shared ordered sale gate with remedy buttons across grain, livestock, milk and flowers, a per-buyer net comparison that names the best open buyer, persisted settlement receipts that say which lines are not published, and a ticket-versus-posted reconciliation with a mismatch warning. There is still no stale-quote state, no post-refusal card carrying an engine code, no outlet matrix, no distressed-sale dialog and no lien on the sale path.

## Since the last report

The previous Playwright pass (2026-12-16) is not re-run this time: the user's compute constraint allows static reading only. Every prior finding is classified from the current source, and anything that needs a live probe is marked so.

- **Partly fixed - quote from state.** `SaleableLotView` now carries the spot quote and its source, grade discount rate, buyer standing multiplier, moisture discount, bin-mixing dockage, cracked grain, PHI, sample grade, traceability, provenance, price source and enabling tool (`protocol.ts:1164-1196`). The quality drawer renders the spot quote/source and the price source (`lot-quality.ts:80-90`, `:238-243`).
- **Remains - no stale state.** There is still no quote day, tick or stale flag on the lot (`protocol.ts:1164-1196`), and the only stale language in the market UI is marketing advice (`market-depth.tsx:1058`).
- **Newly found - "Quote as of" is the current day.** The drawer prints `Quote as of day {currentDay}` with the reason "refreshed each turn" (`lot-quality.ts:230-237`). That reads like a quote timestamp but is just today's clock, so it can make an old quote look fresh.
- **Remains - the wizard estimate and the settlement ticket share no line order.** The estimate is quantity, base, grade, standing, moisture, dockage, bin mixing, haircut, net (`sale-estimate.ts:45-121`); the ticket groups base, adjustments, premiums, fees, then net (`settlement-preview.ts:210-253`).
- **Partly fixed - receipts keep the net only.** The receipt board now states that line items and the estimate stamp are not published, with the reason (`market-depth.tsx:919-923`, `observation.ts:930-941`), so it no longer pretends to repeat the preview; it still cannot.
- **Partly fixed - refusal legible.** The sale gate is now one ordered banner shared by every sale family, with remedy buttons and the footnote "Checks run in engine order; the first block is what a sale would refuse on. 'Not checked' means the observation does not publish that check" (`sale-gate-banner.tsx:41-46`, `:135-137`; used at `grain-sale-wizard.tsx:164-171`, `animals-desk.tsx:1998`, `:2118`, `dairy-desk.tsx:148`, `florist-bench.tsx:304`). The grain gate itself names blocks, details and one remedy (`sale-estimate.ts:189-300`). There is still no card after a refusal that carries the engine's code, affected ids and release action.
- **Partly fixed - every outlet shares one gate.** The same banner serves four sale families, but the wizard still filters to one channel family `sell_(spot|direct|product)` (`grain-sale-wizard.tsx:18`, `:67-69`), and no matrix compares outlets for one lot.
- **Partly fixed - standing earned and attributed.** Buyer facts now include band, score, price and payment multipliers, delivery standing, the delivery-miss penalty, outstanding receivable and the suspension cause (`buyer-card.tsx:24-31`, `:37-116`), with honest not-published lines for delivery outcomes and payment history (`:107-116`). No event that moved standing and no term applied next year is shown, and the card is only rendered on the Neighbours desk (`neighbours-desk.tsx:730`), not where the sale is made.
- **Remains - distressed sale honest.** The only distress surface is the emergency micro-credit reason (`finance-desk.tsx:475-485`, `finance-plan.ts:831`, `:888-899`) plus the insolvency priority, recovery and discharge tabs (`settlement-desk.tsx:656-730`). Nothing shows normal value, offered value, difference and closing window together.
- **Partly fixed - once-only settlement.** The persisted receipt board is bounded, marks the latest ticket and can copy a receipt (`market-depth.tsx:856-925`, `protocol.ts:1457-1474`), but the confirm path still has no "already settled" message.
- **Partly fixed - compare outlets.** The buyer board estimates net per buyer, highlights the best open buyer and explains that a suspended buyer must be cleared first (`market-depth.tsx:595-690`). It is a buyer comparison, not an outlet comparison.
- **Partly fixed - ticket reconciles preview to posting.** The Settlement desk keeps ticket net, posted amount, difference and destination, and warns on a mismatch (`settlement-desk.tsx:578-626`, `ticket-reconcile.ts:41-66`). It reconciles a persisted ticket, not the wizard preview against the receipt.
- **Remains - lien card on the sale path.** Pledged lots still live only on the lender shelf and the Integrity desk (`protocol.ts:1849-1866`, `finance-desk.tsx:281-314`, `integrity-desk.tsx:627-656`).
- **Partly fixed - processing and custom-work cards.** Custom hire is now typed: offers with rate, units, licence requirement and enabling tool, plus buyer standing and the remaining cap (`protocol.ts:1483-1503`, `market-depth.tsx:928-993`). There is still no processor slot, booking key, commission or head write-down card.
- **Remains - the axe finding on the sale wizard at 360 px.** Not re-run this pass. The lot table is still a scrollable `max-h-64 overflow-auto` region (`market-depth.tsx:289`) while the virtualized path gets row focus, so the scrollable-region-focusable risk is unchanged on the short-list path.

## What the prompt asks for

- Quote from state: grade, moisture, condition, hold, withdrawal, standing and unit drive the price, not a typed label.
- Itemized net: every fee, discount and dockage visible before confirm and repeated on the receipt.
- Refusal legible: the exact code in plain words, the reason and the enabling action that releases it.
- No weaker outlet: spot, elevator, direct, specialty, processing, donation and collateral consume the same gate.
- Standing earned: a suspension or default moves only through recorded outcomes, and a suspended buyer cannot be priced around.
- Distressed honest: a forced or late sale shows the haircut, not a hidden one.
- Once-only settlement: replaying a ticket or an auction does not double the cash or remove the head twice.
- Stale quotes cannot settle: an expired bid is marked and must be refreshed.
- Screens: market board, ticket drawer, refusal card, buyer card, processing card, distressed dialog, lien card, custom-work card, teaching empty state.
- Feedback: pre-commit net and standing terms, post-commit receipt with the same lines and the inventory removal, never hidden discounts, refusal codes or haircuts; duplicate and unavailable-number honesty; a fixed line order from preview to receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Quote from state | partial | partial | no | `SaleableLotView` carries grade, base/net quote, spot quote and source, grade rate, standing, moisture discount, dockage, bin mixing, PHI, sample grade, traceability, price source, enabling tool (`protocol.ts:1164-1196`); drawn at `lot-quality.ts:38-255`; no quote age |
| Itemized net before confirm and on receipt | partial | partial | no | wizard ticket and price ladder (`grain-sale-wizard.tsx:128-163`, `sale-estimate.ts:45-121`); settlement ticket (`settlement-preview.ts:210-253`); receipt net only with not-published lines (`market-depth.tsx:919-923`, `observation.ts:930-941`) |
| Refusal legible with release action | partial | partial | no | ordered gate with remedy buttons (`sale-gate-banner.tsx:41-46`, `:135-137`); grain blocks and soils (`sale-estimate.ts:189-300`); suspended buyers greyed without a code (`market-depth.tsx:542-590`) |
| Every outlet shares one gate | partial | partial | no | one banner for grain, livestock, milk, flowers (`grain-sale-wizard.tsx:164-171`, `animals-desk.tsx:1998`, `dairy-desk.tsx:148`, `florist-bench.tsx:304`); one channel family at a time (`grain-sale-wizard.tsx:18`, `:67-69`); no outlet matrix |
| Standing earned and attributed | partial | no | no | buyer facts and suspension cause (`buyer-card.tsx:24-116`); honest not-published list (`:107-116`); rendered only at `neighbours-desk.tsx:730`; no event history |
| Distressed sale honest | partial | no | no | emergency-credit distress reason (`finance-desk.tsx:475-485`, `finance-plan.ts:831`, `:888-899`); insolvency tabs (`settlement-desk.tsx:656-730`); no distress dialog |
| Once-only settlement | partial | partial | no | bounded persisted receipt board (`market-depth.tsx:856-925`, `protocol.ts:1457-1474`); no duplicate message on the sale path |
| Stale quotes cannot settle | no | no | no | no stale flag on the lot (`protocol.ts:1164-1196`); only marketing advice is marked stale (`market-depth.tsx:1058`); Review/Confirm follows form readiness (`action-dialog.tsx:215`, `:275-281`, `:483-486`) |
| Compare outlets side by side | partial | partial | no | per-buyer net estimate, best open buyer, suspended note (`market-depth.tsx:595-690`); not per outlet |
| Ticket reconciles preview to posting | partial | partial | no | ticket vs posted with difference and destination (`settlement-desk.tsx:578-626`, `ticket-reconcile.ts:41-66`); preview and receipt are different line sets |
| Lien card on the sale path | no | no | no | pledged lots only at `protocol.ts:1849-1866`, `finance-desk.tsx:281-314`, `integrity-desk.tsx:627-656` |
| Processing and custom-work cards | partial | partial | no | typed custom-hire offers and cap (`protocol.ts:1483-1503`, `market-depth.tsx:928-993`); no processor slot or commission card |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- No stale quote: a lot has no quote day, tick or expiry, and Confirm is never disabled for one (`protocol.ts:1164-1196`; `action-dialog.tsx:215` derives `ready` from the form, not from freshness).
- The "Quote as of" row shows the current day and claims a per-turn refresh (`lot-quality.ts:230-237`), which cannot distinguish a fresh quote from an old one.
- The wizard estimate (`sale-estimate.ts:45-121`) and the settlement ticket (`settlement-preview.ts:210-253`) still have different line orders, so the player cannot check one against the other line for line.
- Post-commit receipts keep the net only; the board now says so honestly (`market-depth.tsx:919-923`, `observation.ts:930-941`).
- No refusal card after an attempt. A suspended buyer is greyed with a "suspended" suffix, and the board offers a cull/disposal route (`market-depth.tsx:542-590`), but no code, affected ids or release action appears.
- No outlet matrix: the same lot is never shown at spot, elevator, direct, specialty, processing, feed, donation and collateral together.
- No distressed-sale dialog. The emergency-credit reason is about borrowing, not a forced sale.
- A pledged lot is never marked on the market or in the sale wizard, even though `PledgedLotView` publishes `lienReleased` (`protocol.ts:1849-1855`) and `SaleableLotView` publishes `enablingTool` (`:1195`).
- No processor slot, booking key, commission or head write-down card (`protocol.ts:3006-3057` has processing lines and batches, not slaughter slots).
- Standing has no moved-by event and no next-year term; the honest card is not on the Market desk.
- "No sale channel is available right now" (`grain-sale-wizard.tsx:253-256`) still has no reason and no enabling tool.
- No duplicate-settlement message; the receipt board exists but the confirm path does not warn on a replay.
- Custom hire shows offers and cap but not the completed order that pays them (`market-depth.tsx:928-993`).
- The empty state is "No saleable lots in storage." (`market-depth.tsx:266`, `grain-sale-wizard.tsx:184`), not the teaching state "Nothing to sell yet. Harvest, milk or finish an animal and it will appear on the board."
- `SaleableLotView.enablingTool` is projected (`protocol.ts:1195`) but no market surface renders it; `priceSourceId` is rendered as a raw id (`lot-quality.ts:238-243`).
- The glossary has entries for dockage, basis and lien (`glossary.ts:131`, `:405`, `:456`) but none for standing, distressed or haircut, so first-use chips cannot teach them.

## Proposed UX

- **Sale wizard as one deal screen:** lot on the left, outlet matrix in the middle, ticket on the right with one fixed line order - gross, grade discount, moisture dockage, handling, freight, reputation terms, net. The same order survives to the receipt.
- **Outlet matrix rows:** spot, elevator, direct, specialty, processing, feed, donation, collateral. Columns: unit gate, grade, hold/withdrawal, standing, fees, net per unit. A refused row is disabled with its reason on its face and a "Release" link to the enabling action; the best legal net is highlighted, never the best unconstrained one.
- **Quote header:** "Quoted day 212, 08:14" from a real quote stamp plus a source chip (`lot-value` or `market-grade`, already on the view at `protocol.ts:1172-1174`). When stale, a dim banner appears, the ticket goes muted and Confirm is disabled with "Refresh the quote" beside it.
- **Refusal card in place of the ticket:** code chip (for example `UNSOUND_LOT` or `WITHDRAWAL_ACTIVE`), one plain sentence, the affected lot or animal id, the outlet, and the release action(s) as buttons; "Try another outlet" keeps the lot selected.
- **Distressed dialog:** normal value, offered value, the difference and "why now" with the window close time; accepting settles at the lower value and the receipt keeps the haircut line. The accept button is a deliberate slower press, not a reflex.
- **Lien card on the lot:** asset, lender, lien amount, payoff state, release action and the blocked sale, linking to the Finance shelf row.
- **Buyer card on the Market desk:** the same facts the Neighbours desk shows (`buyer-card.tsx:24-116`) plus the event that moved standing and the term it applies next year.
- **Receipt:** stays in the dialog like the action receipt (`action-dialog.tsx:1043` onwards), repeats the same lines or a frozen quote id, states cash posted and "lot removed once", and offers "Sell another".
- **Primary flow:** Market desk -> lot row -> guided sale -> outlet matrix -> a refusal on the best price opens the refusal card -> release or pick another outlet -> ticket lines settle in order -> Confirm -> receipt -> the lot row disappears from storage and the Settlement desk shows the posted ticket.
- **Empty state:** "Nothing to sell yet. Harvest, milk or finish an animal and it will appear on the board."

## Data and server needs

- Extend `SaleableLotView` (`protocol.ts:1164-1196`) with `quoteDay`, `quoteTick`, `quoteStale`, `hold`, `withdrawalDaysRemaining`, `lienCents`, `lienReleased` and a per-outlet gate array (outlet, code, plain reason, enabling tool, net if legal). `enablingTool` and `priceSourceId` already exist (`:1194-1195`).
- Persist receipt line items with the ticket, or freeze the preview quote by id, so the receipt can repeat the preview; the board currently names this as not published (`observation.ts:930-941`).
- Expose the once-only settlement key so a replayed ticket can be disabled as "already settled".
- Type the `auctions`, `culls`, `disposal` and `assetSales` slices (`protocol.ts:1520-1523`) or at least expose the distress window and offered value.
- Add standing events (counterparty, event, score before/after, band, term applied) to `CounterpartyStandingView` (`protocol.ts:1243-1259`), which today carries static multipliers only.
- Add processor slot, booking key, commission and head write-down to the processing view (`protocol.ts:3006-3057`).
- Keep `redactSeeds` (`observation.ts:269`): standing, gate codes and haircuts must survive redaction.

## Accessibility

- Keyboard path: Market board -> lot -> outlet row -> ticket -> confirm; the outlet table keeps row order and the selected lot.
- Refusal, hold, standing and stale states are icon plus text, never colour alone; the stale ticket is labelled, not only dimmed.
- Money is dollars and cents with tabular figures; every deduction carries its unit (per bu, per head, flat).
- Reduced motion: the ticket appears with final lines instead of counting; the distressed net settles instantly.
- Plain words for basis, dockage, standing, lien and distressed with first-use tooltips; only basis, dockage and lien exist in the glossary today (`glossary.ts:131`, `:405`, `:456`).
- At 360 px ticket lines wrap with the amount right-aligned and the outlet matrix becomes one outlet per row; Confirm sale and Accept distressed are at least 44 px.
- Axe reports no serious or critical violations with the sale wizard and the distress dialog open; the previous pass failed here with a scrollable-region-focusable finding and is not re-run this time.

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
- **Trust risk: the settled net differs from the preview** - prevention: preview and receipt share one line order and one basis; recovery: the mismatch is shown as a delta with the record id, as the Settlement desk already does (`settlement-desk.tsx:578-626`).
- **A disabled Confirm has no visible reason** - prevention: the reason sits beside the button ("Refresh the stale quote", "Withdrawal ends day 214"); recovery: the reason links to the enabling action.
- **The distressed haircut is read as the normal price** - prevention: normal value, offered value and the difference appear together with the window's close time; recovery: the receipt keeps the haircut line.
- **The "Quote as of day N" row is read as proof the quote is fresh** - prevention: show the quote's own stamp or say "quote age not published"; recovery: a stale banner when the engine publishes one.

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
