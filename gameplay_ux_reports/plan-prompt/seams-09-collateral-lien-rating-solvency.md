# Collateral, lien, rating and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Money desk already shows a lender shelf with pledged lots, receipt/payoff/lien state and a payoff button, a borrowing-base panel, a collateral table with a derived lien ratio, an emergency-credit card with rate and a default receipt, and a button for the insolvency read; but there is no standing-band header or rating-event card, no distress countdown with nightly fees and cure options, no lien badge on the asset or in the pre-sale gate, no pledge preview, and no insolvency panel that matches scoring before the end.

## What the prompt asks for

- One pledge authority binds every sale: a pledged asset cannot be sold, at any outlet, under any alias, until the lien is released.
- Collateral value is derived from the real asset, never from a typed number.
- A rating event is legible: a default or missed obligation changes the band, the rate and the borrowing base, and a later draw cannot ignore it.
- Overdraft distress is a countdown with fees, cure options and a terminal preview that agrees with the NAV insolvency view.
- Every posted fee and cash movement balances; the distress path never mints or vanishes money.
- A clear, named recovery path at every step.
- Guided Farm surfaces (Credit health card, collateral locked banner, distress card, insolvency gauge), Manual lender-desk tabs and sale screens with lien badges, and an AI trace that reads the borrowing base, pledges, is blocked at a sale and chooses among recovery options.
- Deal-before-commit previews (asset value, advance rate, new base before consent; cash before → after on pay-down and emergency credit) and in-dialog receipts.
- Failure copy for a blocked sale, already pledged, over-pledged, downgrade, overdraft and uncured distress.
- Accessibility: bands as text plus icon plus colour, numeric thresholds, tabular money, lien in the lot's text status, a text distress timeline, focus-trapping dialogs, reduced motion, 360 px and axe-clean panels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credit health header with band, rate, base, line, deadline | no | partial | partial | Lender shelf shows advance, receipted grain and covenant day (`finance-desk.tsx:257-275`); band exists only in tool data (`finance.ts:1606-1718`) |
| Collateral ledger with lock badge and release conditions | partial | yes | no | Pledged-lot table (`finance-desk.tsx:283-345`); collateral table with ratio (`:1878-1940`) |
| Pledge dialog with value, advance, base and consent | no | partial | no | `pledge_collateral` returns advance and headroom after invoke (`finance-credit.ts:860-895`); no asset picker or preview |
| Rating event card before → after | no | partial | no | Engine band (`lender.ts:1260-1276`); only the default receipt names the rating (`finance-desk.tsx:650-700`) |
| Distress panel with days negative, fees, cure options, gauge | partial | partial | no | Emergency-credit card with rate and cap (`finance-desk.tsx:420-640`); no fee timeline or gauge |
| Sale block with lien and release path | no | no | no | Engine guard (`lender.ts:839-930`); no lien row in the sale gate (`sale-estimate.ts:188-290`); no pledged flag on lots (`protocol.ts:1093-1125`) |
| Insolvency panel matching scoring | no | partial | no | Button opens `get_insolvency_status` (`finance-desk.tsx:438`); tool returns the full preview (`finance.ts:1770-1810`) |
| Fees and cash post once and balance | no | partial | no | Emergency-loan charge posting (`finance.ts:773-855`); no UI accrual view |
| Pay-down amount bounded and defaulted with after state | no | no | no | Generic action form; no preview of balance and fees after |
| State survives the tick and year boundary | no | partial | no | Persisted applications and loans; no inspectable history |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The standing band is not on screen.** The engine derives STRONG/STABLE/WATCH/RESTRICTED and its haircuts (`lender.ts:360-376,1260-1276`) but the desk shows no band chip, no rate, no threshold markers and no rating history.
- **A blocked sale is discovered, not prevented.** `lienSaleGuard` refuses at the tool layer (`lender.ts:839-930`), while the client sale gate checks only contract, PHI, traceability, moisture, sample grade and buyer test (`sale-estimate.ts:188-290`).
- **Assets never carry their lock.** The storage lot passport and the saleable-lot row read no pledge state (`storage-desk.tsx:169-236`; `protocol.ts:1093-1125`), so the lock exists only inside the finance desk.
- **Pledged lots are named by raw id.** The shelf's row header is `lot.lotId` in mono (`finance-desk.tsx:300-306`), not crop, bin and quantity.
- **No pledge preview.** The advance rate is a constant in the engine and only returns from the real call (`finance-credit.ts:860-895`); the dialog cannot show "value × advance = base gained".
- **No release receipt.** The payoff path returns a minimal payload; the desk shows no remaining debt or new base after release.
- **Distress has no clock.** The card explains the rate and cap (`finance-desk.tsx:470-500`) but not days negative, fees accrued by night, or a terminal gauge; the default receipt arrives after the fact.
- **The cure menu is scattered.** Pay down, emergency credit and selling unpledged assets live in different actions with no common cost comparison.
- **The insolvency preview is a button, not a panel.** Its reason, liquidation order, recovery and remaining debt render only in the generic outcome banner (`finance.ts:1796-1810`).
- **No discrepancy card.** If the distress figures and the NAV view disagree, nothing surfaces the disagreement.

## Proposed UX

- **Lender desk header:** band chip (`Watch · rate 9.1%`), borrowing base, line used, next deadline, and a compact metric list with threshold markers ("coverage 1.05 vs 1.20 needed").
- **Rating-event card:** a persistent before → after strip (`Stable → Watch`), the cause, the rate delta, the new limit, and what would restore standing.
- **Collateral ledger:** one row per asset named by kind and description (`5,000 bu corn - bin 2`), appraised value, pledge day, release conditions and a lock badge; row expands to the underlying asset.
- **Pledge dialog:** eligible-asset picker with value, advance %, resulting base, the exact release conditions, a consent checkbox and the warning "You cannot sell this asset until the lien is released".
- **Blocked-sale card, shared by every outlet:** "This lot is pledged to Northside Bank for $12,400. Release the lien before selling." with `Release lien`, `Pledge another asset` and `Cancel`.
- **Distress panel:** overdraft balance, days negative, fee rate explained, a per-night fee list with a running total, a solvency gauge with the threshold, and a cure menu with each option's cost and result.
- **Insolvency panel:** plain-language reason, liquidation order, estimated recovery, debt discharged and remaining debt, explicitly labelled as the same basis scoring uses.
- **Pay-down dialog:** dollars bounded by cash and the balance, defaulted to the smallest cure, with a `Max` link and balance/fees after before posting.

## Data and server needs

- Extend `LenderDeskView` (`protocol.ts:1726-1737`) with `standingBand`, `rating`, `ratePct`, `borrowingBaseCents`, `lineUsedCents`, `nextDeadlineDay`, `metrics[]` with thresholds, `pledges[]` with release conditions and `enforcementReason`.
- Add `pledged`, `lenderName`, `lienCents` and `lienState` to `SaleableLotView` (`protocol.ts:1093-1125`) and to the storage lot view, sourced from `lienSaleStatusForLot` (`lender.ts:901-917`).
- Carry `SALE_REQUIRES_LIEN_RELEASE` into the pre-sale gate with an enabling tool (`release_lien` / `pay_off_lien`), not only the dispatch refusal.
- Return receipts from pledge, release, draw and pay-down (amount, rate, lien state, base after, ledger line).
- Project distress (days negative, accrued fees, per-night fee lines, cure options) and the insolvency preview from `bankruptcyReason` and `terminalSettlementPayout` into a panel.
- Expose an eligible-asset list for the pledge picker so the wizard needs no free-text ids.

## Accessibility

- Bands are text plus icon plus colour; every threshold shows the number and the direction.
- Money uses tabular figures; rates are labelled percentages.
- The lien lock is announced in the lot's text status, not only a badge colour.
- The distress timeline is a text list of nights and fees.
- Dialogs trap focus; the rating change is announced to screen readers.
- Reduced motion stops the gauge needle animation; the numeric marker stays.
- Keyboard: collateral rows, the cure menu and the pledge consent are reachable in order; Escape closes the pledge dialog with a discard guard and returns focus to the lot; at 360 px the ledger and rating card stack with 44 px targets and no horizontal overflow; the band chip's accessible name matches its visible text ("Watch - rate 9.1%").

## Player mental model and learnability

- **Prerequisites:** the student knows a loan can be secured by assets and that an operating account can go negative.
- **Likely misconception:** a pledged lot can still be sold with a warning. It is blocked at every outlet until the lien is released, so the lock badge must appear the moment a pledge is recorded.
- **First success:** pledge one lot, see the lock badge at the sale screen, then release the lien after settling and sell it.
- **Teaching order:** pledge, borrow, blocked sale, rating event, overdraft distress, then recovery.
- **Safe practice:** the pledge dialog previews the real asset value, advance rate and release conditions, and the distress panel previews each cure before failure.

## Usability risks

- **Being surprised by a blocked sale** - prevention: a lien badge on the lot before pledging and at every outlet; recovery: the release path sits one click from the block banner.
- **Ignoring a downgrade** - prevention: a persistent rating-event card, not a toast; recovery: the next draw preview uses the new band and rate.
- **Overdraft compounding unseen** - prevention: a nightly fee line plus "fees so far"; recovery: a cure menu with pay down, emergency credit and selling unpledged assets.
- **The insolvency preview disagreeing with scoring** - prevention: one shared basis, stated on the panel; recovery: a visible discrepancy card instead of a silent choice.
- **A zero lien read as no lien** - prevention: the sale banner distinguishes "no lien" from "lien amount not published"; recovery: the collateral ledger is one click away.
- **A projected distress fee read as the settled charge** - prevention: nightly fees are labelled posted versus projected; recovery: the ledger shows one line per night.

## Emotional experience and pacing

- **Before:** confidence from having credit.
- **During:** pressure as the three-way squeeze appears; the player needs agency, not alarm.
- **After:** relief when cured; acceptance and clarity when terminal.
- **Peak and ending:** curing the overdraft is the peak; the insolvency preview is the ending. Remove surprise - every pressure should arrive early enough to act on.

## Juice and feedback moments

- **Pledge locked** (level 1): the lock badge snaps onto the lot and the sale button disables with a reason; reduced motion: same; sound: none.
- **Rating event** (level 2): the band chip changes with a before → after strip and the rate delta; reduced motion: instant; sound: none.
- **Distress fee night** (level 1): the fee ticks into the ledger with the running total; reduced motion: text update; sound: none.
- **Recovered** (level 3): the solvency gauge climbs out of the red and the distress card clears; reduced motion: final values; sound: soft chime, opt-in.

## Open questions

- After one pledge, does a student understand the advance rate, or does it need a worked example?
- Is the insolvency preview too scary early, or is honesty the point?
- What makes the rating band feel like a grade they can improve?

## Acceptance criteria

- [ ] A student can see why a pledged asset cannot be sold and how to release it.
- [ ] Collateral value is shown as derived from the asset, never typed by the player.
- [ ] A rating event changes the rate and borrowing base visibly, and a later draw reflects it.
- [ ] The distress panel shows days negative, fees and cure options before failure.
- [ ] The insolvency preview matches the terminal NAV outcome's stated reason and basis.
- [ ] Fees and cash movements post once and balance in the ledger.
- [ ] Every block or failure has a specific reason and a next action.
- [ ] Pledge, rating and distress state survive the tick and year boundary and remain inspectable.
- [ ] No raw tool name, JSON or internal asset id appears on the lender desk or the sale block; the block names the lender and amount in words.
- [ ] The pay-down amount is bounded by cash and the balance, defaulted to a cure, and shows the after state before posting.
- [ ] The pledge dialog shows the asset value, advance rate and new borrowing base before consent, and the asset is a picker.
- [ ] Band changes, fees and the insolvency preview are labelled by epistemic status; a missing value is not shown as zero.
- [ ] A test names the one-authority behaviour: a pledged asset is refused at every outlet, an unpledged one sells, and the release path is visible from the block.

## Core dependencies (out of scope)

- Collateral valuation, advance rates, rating math, fee accrual, liquidation and NAV computation are engine-owned. The UI faithfully presents them and flags disagreements rather than resolving them.
- The overnight compounding of distress fees is a core rule; the UI shows the accrued total it is given.
- Warehouse receipts and commodity pricing belong to the storage and market systems; the lender reads them.
- The pre-sale lien check and the per-asset lien projection must exist in the engine's sale path before the UI can promise a block before dispatch.
