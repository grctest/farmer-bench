# Florist direct bunch sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/59-florist-direct-bunch-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine grades bunches on a florist ladder, caps annual demand, prices each lot by its persisted grade and pays out through `settle_florist_demand`, and the Finance desk shows revenue, margin and `settled · cap`, but there is no florist buyer card, no capacity meter, no price breakdown, no standing view and no grade-gate explanation on the Market surface.

## What the prompt asks for

- A Florist buyer card in the Market board with shop identity, standing stars, headline premium, today's capacity bar, accepted grade chips and labour rate.
- A Bunch Lot screen with stems, bunches, grade badge, vase-life days left, storage condition and a grade-reasons expander.
- A sale dialog with a receipt-style breakdown: base price, grade adjustment, standing premium, subtotal, bunching labour and net.
- A quantity field capped at the smaller of the lot and remaining capacity.
- A standing tab with a trend chart and delivery outcomes (on-time, late, missed).
- A capacity strip per direct buyer on the Market board, readable at a glance.
- Warnings: off-grade or cull lot, low capacity, falling standing.
- Explicit honesty that a typed price is ignored, and that labour is deducted.
- A delivery log and an inbox receipt with the standing delta and its reason.
- Failure recovery for cull, exhausted capacity, late delivery, spoilage, each leaving cash, inventory and standing unchanged.
- An AI cockpit delivery view: sale calls, quote breakdown, standing change, rejected attempts.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Florist buyer card with standing and premium | no | no | no | Nothing on the Market desk; `BuyerBoard` lists generic counterparties (`market-depth.tsx:252-379`) |
| Bunch Lot screen with grade and vase life | partial | partial | no | Storage lot passport shows a selected flower lot (`storage-desk.tsx:83-140`) with flower guidance (`lot-quality.ts:798-822`); no dedicated bunch screen |
| Capacity / daily limit visible | partial | partial | no | `FlowerEnterpriseView.settledBunches` and `demandCapBunches` shown in Finance (`finance-desk.tsx:753-759`); no remaining, no bar, no reset |
| Accepted grade gate with reason | no | partial | no | Grades are `florist_a/b/c/cull` (`flower-contract.ts:33-44`); cull refusal is `QUALITY_REFUSED` with `enablingTool: sell_direct` (`flower-enterprise.ts:518-521`) shown only after the fact |
| Price breakdown base/grade/standing/labour | no | no | no | Settlement uses persisted-grade pricing (`flower-enterprise.ts:535-575`); no breakdown is rendered anywhere |
| Quantity capped by capacity | no | partial | no | `settleFloristDemand` clamps to headroom and culls the rest (`flower-enterprise.ts:490-540`); the form does not cap or warn |
| Standing tab and delivery log | partial | partial | no | Counterparty standing bands exist (`market-depth.tsx:271-282`); no florist-specific history |
| Compare buyers | no | no | no | No compare surface for flower outlets |
| Warnings (off-grade, capacity, standing) | no | no | no | None before commitment |
| Settlement receipt and journal line | partial | partial | no | Outcome banner plus journal codes (`outcome-banner.tsx:20-120`); `culledBunches` is returned (`flower-enterprise.ts:640-650`) but not surfaced in Finance |
| AI cockpit delivery view | no | no | partial | Decision trace lists tool calls and codes (`decision-trace-panel.tsx:107-158`) |
| Empty state | no | no | no | Finance shows "No flower enterprise activity." (`finance-desk.tsx:729`), not a teaching state |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- The only floral money screen is a Finance panel (`finance-desk.tsx:727-768`); a player at the Market never learns the florist exists.
- `cullSharePct` and `headroomBunches` are in the projection (`protocol.ts:1106-1136`) but not displayed, so the two numbers that teach the demand cap and the cull cost are hidden.
- "Settle florist demand" (`action-catalog.ts:887-891`) is a single button with no crop or quantity controls; the tool defaults to all headroom and silently culls the leftover (`flower-enterprise.ts:520-530`).
- No florist channel card exists in the guided sale wizard (`grain-sale-wizard.tsx:35-38` lists sale actions only).
- Vase life and storage condition are visible only if the player happens to open Storage and select the lot; no warning precedes spoilage.
- The direct-channel premium and labour for flower channels are settled inside `sell_direct` (`market-channels.ts:583-800`) with no pre-commit estimate.
- Standing changes from late or missed deliveries are not shown with their cause.
- There is no `hold_flowers` entry in the action catalog even though the cooler gate points to it (`market-channels.ts:763-773`).

## Proposed UX

- **Florist buyer card (Market board).** Shop name and portrait, standing stars with a band label, headline premium `+18% at standing 72`, a capacity bar `1,240 / 2,400 bunches today`, accepted grade chips `A B C`, labour `$0.30/bunch` and the next delivery slot.
- **Bunch Lot detail.** Stems, bunches, grade badge, `vase life 5 of 10 days`, storage condition, and a `Why this grade` expander (stem length, blooms, turgor, damage) fed from the flower-quality snapshot.
- **Sale dialog.** Receipt-style rows: base `$1.80/bunch`, grade adjustment, standing premium, subtotal, bunching labour, net. The quantity field is capped at `min(lot, remaining capacity)` with `max` shown; the price line is read-only with `The price comes from the market`.
- **Capacity strip.** One strip per flower buyer on the Market board so the player can compare remaining capacity at a glance.
- **Standing tab.** A small line of standing over time plus a delivery list with `on time`, `late`, `missed` labels and the premium each earned.
- **Warnings.** `Only A, B and C are accepted - this lot is cull`, `The florist has 40 bunches left today`, `Deliveries have been late twice - standing is falling`.
- **Empty state.** "No florist in town yet. Grow cut flowers and the florist will visit your market board."
- **Primary flow:** Market -> florist card -> pick lot and quantity -> breakdown -> confirm -> receipt with standing delta -> standing tab.

## Data and server needs

- Project the florist channel from `markets.json` and `direct-channels.ts` into `TurnContext`: id, name, premium, standing, effective premium, capacity, sold today, remaining, sale unit, accepted grades and labour rate.
- Extend `FlowerEnterpriseView` (`protocol.ts:1106-1136`) with `headroomBunches` and `cullSharePct` rendered, plus the per-crop vase-life minimum.
- Publish a pre-commit quote for `settle_florist_demand`: bunches to settle, expected unit price by grade, culled leftover and net.
- Return the settlement receipt (`soldBunches`, `culledBunches`, `revenueCents`, `headroomBunches`) into `InboxEntryView.details` with stable keys (`flower-enterprise.ts:640-650`).
- Project the flower-quality snapshot (grade, turgor, vase life, damage) per lot instead of only inside storage-quality rows.
- Add `hold_flowers` and `dispose_expired_finished_good` to the action catalog, and a `florist` hint in `hints.ts:3-30`.
- Redaction: keep the standing-to-premium formula and labour minutes in the catalog; publish the applied values.

## Accessibility

- Keyboard path: Market -> florist card -> sale dialog -> confirm -> standing tab, with focus trapping and a visible ring.
- Capacity is a bar plus a number with units; grade, capacity and standing use text plus icon, never colour alone.
- Money and bunch counts use tabular figures; the premium shows both percent and dollars beside the base.
- The standing chart has a text summary and a table alternative.
- Reduced motion stops the bunch animation and the capacity drain; the numbers update instantly.
- The read-only price field is announced as read-only, with its reason.

## Player mental model and learnability

- **Prerequisites:** the student knows a flower lot has a grade and a florist is a buyer with a price per bunch.
- **Likely misconception:** the price can be negotiated. The form must state that a typed price is ignored while still showing the full breakdown.
- **First success:** bunch the first stems and deliver one accepted-grade lot within the daily capacity.
- **Teaching order:** bunch, read the breakdown, check capacity and grade, sell, then read the standing change.
- **Safe practice:** the first delivery is guided, within capacity and at an accepted grade, so standing can only rise; an over-capacity request is refused with the remaining shown.

## Usability risks

- **Trying to sell a cull bunch** - prevention: the lot shows its grade badge and the card lists accepted grades; recovery: the block offers `Compost` or another buyer.
- **Blowing past capacity** - prevention: the quantity field is capped with the remaining shown; recovery: the refusal names the remaining and suggests tomorrow or another buyer.
- **Typing a price and expecting it to stick** - prevention: read-only price with a note; recovery: the receipt shows the engine quote that settled.
- **Losing standing without knowing why** - prevention: the standing tab lists on-time, late and missed deliveries; recovery: the delta line links to the delivery.
- **Trust risk: the headline premium read as final** - prevention: `at standing N` sits beside the headline and the receipt shows the applied premium; recovery: the standing tab explains the difference.

## Emotional experience and pacing

- **Before:** pride in a fresh cut and a little performance anxiety.
- **During:** concentration on grade, capacity and labour as the breakdown fills in.
- **After:** satisfaction at a premium earned; a fair sting when a late delivery drops standing.
- **Peak and ending:** the standing premium rising on the receipt is the peak; the delivery log entry is the ending. Remove the feeling that the price was arbitrary.

## Juice and feedback moments

- **Sale confirmed** (level 2): the bunch glyph leaves the lot and the capacity bar drops while net resolves; reduced motion: instant bar and final net; sound: snip, opt-in.
- **Standing change** (level 2): the star band moves up or down with its reason line; reduced motion: instant band and reason; sound: none.
- **Capacity strip** (level 1): remaining bunches update per buyer while comparing; reduced motion: same; sound: none.
- **Off-grade block** (level 1): the grade chip and accepted list highlight the mismatch; reduced motion: same; sound: none.

## Open questions

- Is a daily bunch cap legible to a new student, or does it need a `sold today / limit` sentence everywhere?
- Should standing losses ever feel good, for example a warning that lets the player recover before a miss?
- Do players understand that bunching labour is charged separately from the flower price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can bunch and sell flowers to the florist without JSON.
- [ ] The breakdown shows base, grade, standing and labour before confirmation.
- [ ] An off-grade bunch is blocked with a named reason and a next action.
- [ ] Capacity is visible before and after each sale.
- [ ] Standing changes are shown with the delivery that caused them.
- [ ] A typed price has no effect and the UI says so.
- [ ] A failed delivery leaves cash, inventory and standing unchanged and explains why.

## Core dependencies (out of scope)

- The standing-to-premium formula, labour minutes per bunch and capacity values are engine calibration.
- Which grades each florist accepts, and the florist catalog entry, are catalog truth.
- Standing derivation from persisted misses and bookings is an engine rule.
- Storage decay and vase life come from the postharvest systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The only floral money screen is a Finance panel (`finance-desk.tsx:727-768`); a player at the Market never learns the florist exists.
  - `cullSharePct` and `headroomBunches` are in the projection (`protocol.ts:1106-1136`) but not displayed, so the two numbers that teach the demand cap and the cull cost are hidden.
  - "Settle florist demand" (`action-catalog.ts:887-891`) is a single button with no crop or quantity controls; the tool defaults to all headroom and silently culls the leftover (`flower-enterprise.ts:520-530`).
  - No florist channel card exists in the guided sale wizard (`grain-sale-wizard.tsx:35-38` lists sale actions only).
  - Vase life and storage condition are visible only if the player happens to open Storage and select the lot; no warning precedes spoilage.
  - The direct-channel premium and labour for flower channels are settled inside `sell_direct` (`market-channels.ts:583-800`) with no pre-commit estimate.
  - Standing changes from late or missed deliveries are not shown with their cause.
  - There is no `hold_flowers` entry in the action catalog even though the cooler gate points to it (`market-channels.ts:763-773`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
