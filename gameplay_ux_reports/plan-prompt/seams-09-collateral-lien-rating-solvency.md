# Collateral, lien, rating and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current Finance desk genuinely projects the *assets* of the chain: a Lender shelf lists pledged lots with value, receipt, payoff and lien state (`src/_astro/src/components/game/finance-desk.tsx:256-350`), a borrowing-base panel derives headroom and shows a lien badge (`finance-desk.tsx:1240-1331`), a collateral table derives lien ÷ value (`finance-desk.tsx:1873-1948`), and an Emergency credit card exposes a draw, a "View solvency status" action and a post-default receipt whose copy says the rating "fell a band" (`finance-desk.tsx:413-695`). The derived logic lives in `finance-plan.ts` (`borrowingBase` at `:586-632`, `collateralRows` at `:241-269`, `emergencyCredit` at `:876-920`). But the player cannot see a standing band *before* default, there is no rating-event card, no distress countdown with nightly fees and cure menu, no lien badge in any sale outlet, and the pledge form asks the player to type a collateral value (`src/_astro/src/game/action-fields.ts:973-977`) — the opposite of "derived from the real asset." The three-way squeeze is present as scattered data, not as one legible screen.

## What the prompt asks for

- One pledge authority binds every sale: a pledged asset is unsellable at every outlet under every alias until the lien is released.
- Collateral value is derived from the real asset, never typed by the player.
- A rating event is legible: a default or missed obligation changes band, rate and borrowing base, and a later draw cannot ignore the downgrade.
- Overdraft distress is a countdown with fees, cure options and a terminal preview that agrees with the NAV insolvency view.
- Every posted fee and cash movement balances; the distress path never mints or vanishes money.
- A clear, named recovery path at every step.
- Guided Farm Credit health / Collateral locked / Distress / Insolvency cards; Manual lender-desk tabs and sale lien badges; an AI trace that reads the base, pledges, is blocked at a sale and chooses a recovery.
- Deal-before-commit previews (value × advance = base before consent; cash before → after on pay-down and draw) and in-dialog receipts.
- Failure copy for blocked sale, already pledged, over-pledged, downgrade, overdraft and uncured distress.
- Accessibility: bands as text + icon + colour, tabular money, lien in the lot's text status, a text distress timeline, focus-trapping dialogs, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the mode exposes the task end to end; **partial** = a projection or generic form exists but the decision-critical piece is missing; **no** = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing band, rate, base, line, deadline header | no | partial | partial | Enforcement badge + advance + covenant day only (`finance-desk.tsx:257-269`); band string appears only in a default receipt (`finance-desk.tsx:680-689`) |
| Collateral ledger with lock state | partial | yes | no | Pledged-lots table with value/receipt/payoff/lien (`finance-desk.tsx:281-349`); raw `lot.lotId` as row header (`:317`) |
| Collateral value derived from the asset | no | partial | no | Pledge form exposes `collateral_value_cents` for typing (`action-fields.ts:973-977`); derived ratio exists in table only (`finance-desk.tsx:1883-1940`) |
| Pledge dialog with value, advance, base, consent | no | partial | no | Generic schema form from `pledge_collateral` (`action-fields.ts:973-977`); no picker or preview |
| Borrowing base with headroom and lien badge | partial | yes | no | Derived headroom gauge + collateral/borrowed/lien (`finance-desk.tsx:1240-1331`; `finance-plan.ts:586-632`) |
| Rating-event card (before → after, cause, rate, limit) | no | partial | no | Only narrative "rating fell a band" in default receipt (`finance-desk.tsx:684-689`) |
| Distress countdown with nightly fees + cure menu | no | partial | no | Cash-short card with rate, cap, draw prefill (`finance-desk.tsx:474-529`); no days-negative/fee timeline |
| Lien block at every sale outlet | no | no | no | Sale gate blocks are contract/PHI/traceability/moisture/sample-grade/buyer-test (`sale-estimate.ts:189-298`); no pledged flag on `SaleableLotView` (`protocol.ts:1164-1193`) |
| Insolvency panel matching scoring | no | partial | no | "View solvency status" opens `get_insolvency_status` (`finance-desk.tsx:435-437,514-527`); result renders in generic outcome banner |
| Pay-down amount bounded, defaulted, after-state | no | no | no | Only `repay_operating_line.amountCents` min 1 (`action-fields.ts:978-980`); no balance/fees-after preview |
| Fees and cash post once and balance | no | partial | no | NAV identity residual is computed when possible (`finance-plan.ts:399-432`); no distress accrual view |
| State survives tick and year boundary | no | partial | no | Open emergency loans carry due/charge dates (`finance-plan.ts:810-839`); no inspectable rating history |
| Obligations with enabling action | partial | partial | no | Severity-sorted obligation rows with inline action (`finance-plan.ts:967-1021`; `finance-desk.tsx:1680-1687`) |

## Gaps

- **The band is invisible until it breaks.** `CovenantStatus` (`finance-plan.ts:9-10`) and covenant rows (`:321-357`) exist, but the desk renders no `STRONG/STABLE/WATCH/RESTRICTED` header; the only rating text is retrospective (`finance-desk.tsx:684-689`). A student cannot see the standing that sizes the next draw.
- **A blocked sale is discovered, not prevented.** `grainSaleGate` (`sale-estimate.ts:189-298`) has no lien block, and `SaleableLotView` (`protocol.ts:1164-1193`) carries no pledged/lien field — the lock lives only inside the lender shelf. `SaleGateBanner` (`sale-gate-banner.tsx:40-47,70-132`) would be the right shared surface but has no lien row to render.
- **Collateral value can be typed.** `action-fields.ts:976` offers `collateral_value_cents` as an editable number, violating the "derived from the asset" goal. The shelf already shows real `valueCents` (`finance-desk.tsx:319`), so the two can disagree silently.
- **Pledged lots are named by raw id.** `finance-desk.tsx:317` renders `lot.lotId` in mono; no crop, bin or quantity label, so the block later cannot name the asset in words.
- **No pledge preview or receipt.** The advance rate is engine truth (`protocol.ts:1867-1868`); the shelf shows advance only after the fact. No dialog shows "value × advance = new base" before consent, and payoff returns no remaining-debt/new-base receipt.
- **Distress has no clock.** `EmergencyCreditCard` explains rate, cap and due day (`finance-desk.tsx:457-500`) but not days negative, fees accrued per night, or a solvency gauge; the default receipt (`:656-690`) arrives only after terminal failure.
- **No cure menu.** Pay down, draw emergency credit and sell unpledged assets are separate actions with no common cost comparison; "View solvency status" is a button, not a panel (`:514-527`).
- **No discrepancy card.** `navBreakdown` computes a residual (`finance-plan.ts:469-478`), but if distress figures and the NAV view disagree, nothing surfaces the disagreement.

## Proposed UX

- **Credit health header** on the Finance desk: band chip (`Watch · rate 9.1%`), borrowing base, line used, next covenant day, and metric rows with threshold markers ("coverage 1.05 vs 1.20 needed"). Reuse `MetricGauge` and the existing `Badge`/`Panel` vocabulary.
- **Collateral ledger** rows named by kind and description ("5,000 bu corn — bin 2"), appraised value from state, pledge day, release conditions and a lock badge; row expands to the underlying lot. Keep the derived-ratio caption (`finance-desk.tsx:1883`).
- **Pledge dialog** (reuse `action-dialog.tsx` preview stage at `:506-560` and "The deal" section at `:753`): eligible-asset picker, real value, advance %, resulting base, exact release conditions, consent checkbox and the warning "You cannot sell this asset until the lien is released." Remove the typed `collateral_value_cents` from the player path.
- **Blocked-sale card** shared by every outlet through `SaleGateBanner`: "This lot is pledged to Northside Bank for $12,400. Release the lien before selling." with `Release lien`, `Pledge another asset`, `Cancel`. The banner already renders remedy buttons (`:116-127`) — add the lien row to the gate view.
- **Distress panel:** overdraft balance, days negative, fee rate explained, per-night fee list with running total, solvency gauge with threshold, and a cure menu (pay down / emergency credit / sell unpledged assets) with each option's cost and result. Use the draw prefill already computed from the cash gap (`finance-desk.tsx:452-456`).
- **Insolvency panel:** plain-language reason, liquidation order, estimated recovery, debt discharged and remaining debt, explicitly labelled "same basis scoring uses"; carry the `bankruptcyReason` the engine publishes (`protocol.ts:1844-1845`).
- **Pay-down dialog:** dollars bounded by cash and balance, defaulted to the smallest cure, `Max` link, balance and fees after before posting; end on the shared receipt stage (`game-flows.tsx:216,295`).
- **Per mode:** Guided Farm shows a Credit health card in the plan queue with a suggestion ("You are cash-short — draw emergency credit or sell an unpledged lot"); Manual keeps the full lender desk and sale badges; the AI cockpit shows borrowing base before/after each call, a pledge row, a refused sale on a pledged lot and the chosen recovery, with honesty labels and no celebration.

## Data and server needs

- Extend `LenderDeskView` (`protocol.ts:1862-1873`) with `standingBand`, `ratePct`, `lineUsedCents`, `nextDeadlineDay`, `ratingEvents[]` (before/after band, cause, rate, limit) and `distress` (days negative, per-night fees, cure options, solvency gauge).
- Add `pledged`, `lenderName`, `lienCents`, `lienState` and a human lot label to `SaleableLotView` (`protocol.ts:1164-1193`) and to the storage lot view, sourced from one server-side lien authority; carry a pre-sale refusal code into `grainSaleGate` (`sale-estimate.ts:189-298`).
- Publish an eligible-asset list for the pledge picker (value derived server-side) so the form needs no typed value or id.
- Return receipts from pledge, release, draw and pay-down (amount, rate, lien state, base after, ledger line) in the existing receipt stage.
- Project the insolvency preview from the same engine object that produces the terminal NAV outcome; privacy: lender names and amounts are farm-financial data — keep them in the operator's session, not in shared compare/report views.

## Accessibility

- Bands are text + icon + colour; thresholds show number and direction. Money and rates use tabular figures with `%` labels.
- Lien lock is announced in the lot's text status, not only a badge; the distress timeline is a text list of nights and fees.
- Dialogs trap focus (`action-dialog.tsx:166`) and Escape closes with a discard guard (`:264`) returning focus; reduced motion stops gauge animation while the numeric marker stays (`global.css:216-218,263-264`).
- Keyboard path: collateral rows → cure menu → pledge consent in order; at 360 px the ledger, rating and distress panels stack with 44 px targets and no horizontal overflow; axe-clean for serious/critical; band chip accessible name matches visible text ("Watch — rate 9.1%").

## Player mental model and learnability

- **Prerequisites:** the student knows a loan can be secured by assets and that an operating account can go negative.
- **Likely misconception:** a pledged lot can still be sold with a warning. It is blocked at every outlet until release, so the lock must appear the moment the pledge is recorded, not at dispatch.
- **First success:** pledge one lot, see the lock badge at a sale screen, then release the lien after settling and sell it.
- **Teaching order:** pledge → borrow → blocked sale → rating event → overdraft distress → recovery.
- **Safe practice:** the pledge dialog previews real value, advance and release conditions; the distress panel previews each cure before failure; the tutorial should run in a calm year, not a crisis.

## Usability risks

- **Surprise blocked sale** - prevention: lien badge on the lot at pledge time and at every outlet; recovery: release path one click from the block banner.
- **Ignored downgrade** - prevention: persistent rating-event card, not a toast; recovery: next draw preview uses the new band and rate.
- **Overdraft compounding unseen** - prevention: nightly fee line plus "fees so far"; recovery: cure menu shows pay down, emergency credit and selling unpledged assets with costs.
- **Insolvency preview disagrees with scoring** - prevention: one shared basis stated on the panel; recovery: visible discrepancy card rather than a silent choice.
- **Zero lien read as no lien** - prevention: the sale banner distinguishes "no lien" from "lien amount not published" (`NOT_REPORTED` convention, `finance-desk.tsx:1915`); recovery: collateral ledger one click away.
- **Projected fee read as settled** - prevention: label posted vs projected; recovery: one ledger line per night.
- **Disabled draw with invisible reason** - prevention: the draw button already carries `title={action.reason}` (`finance-desk.tsx:505`); make the reason visible text on the face as well, with "Sell an unpledged lot" beside it.

## Emotional experience and pacing

- **Before:** confidence from having credit.
- **During:** pressure as the three-way squeeze appears — agency, not alarm.
- **After:** relief when cured; acceptance and clarity when terminal.
- **Peak and ending:** curing the overdraft is the peak; the insolvency preview is the ending. Remove surprise — every pressure must arrive early enough to act on.

## Juice and feedback moments

- **Pledge locked** (level 1): lock badge snaps on, sale button disables with a reason; reduced motion: same; sound: none. Current `juiceClass` would give no flourish at level 1 (`juice.ts:18-33`), which is correct here.
- **Rating event** (level 2): band chip changes with a before → after strip and rate delta; reduced motion: instant; sound: none.
- **Distress fee night** (level 1): fee ticks into ledger with running total; reduced motion: text update; sound: none.
- **Recovered** (level 3): solvency gauge climbs out of the red, distress card clears; reduced motion: final values; sound: soft chime, opt-in and only for this rare, player-caused, numerically shown event.

## Open questions

- After one pledge, does a student understand the advance rate, or does it need a worked example?
- Is the insolvency preview too frightening early, or is honesty the point?
- What makes the rating band feel like a grade a player can improve rather than a punishment?
- If the player never opens the lender desk, how does the block banner teach the lien in time?

## Acceptance criteria

- [ ] A student can see why a pledged asset cannot be sold and how to release it.
- [ ] Collateral value is shown as derived from the asset; `collateral_value_cents` is not a player-entered field.
- [ ] A rating event changes the rate and borrowing base visibly, and a later draw reflects it.
- [ ] The distress panel shows days negative, fees and cure options before failure.
- [ ] The insolvency preview names the same reason and basis as the terminal NAV outcome.
- [ ] Fees and cash movements post once and balance in the ledger.
- [ ] Every block or failure has a specific reason and a next action.
- [ ] Pledge, rating and distress state survive the tick and year boundary and remain inspectable.
- [ ] No raw tool name, JSON, `lotId` or internal asset id appears on the lender desk or sale block; the block names the lender and amount in words.
- [ ] Pay-down is bounded by cash and balance, defaulted to a cure, and shows balance and fees after before posting.
- [ ] The pledge dialog uses an asset picker and shows value, advance and new base before consent, ending in a receipt.
- [ ] Band changes, fees and the insolvency preview carry epistemic labels; a missing value is not zero.
- [ ] At 360 px the ledger, rating card and distress panel have no horizontal overflow, 44 px targets and are axe-clean.
- [ ] A test names the one-authority behaviour: a pledged asset is refused at every outlet, an unpledged one sells, and the release path is visible from the block.

## Core dependencies (out of scope)

- Collateral valuation, advance rates, rating math, fee accrual, liquidation and NAV computation are engine-owned (`src/farmbench/engine/finance.ts`, `src/farmbench/engine/lender.ts`); the UI presents them and flags disagreements rather than resolving them.
- Overnight compounding of distress fees and the terminal insolvency decision are core rules; the UI shows the accrued total it is given.
- Warehouse receipts and commodity pricing belong to storage and market systems; the lender reads them.
- A per-asset lien projection and a pre-sale lien check must exist in the engine's sale path before the UI can promise a block before dispatch; this report does not design that engine change.
