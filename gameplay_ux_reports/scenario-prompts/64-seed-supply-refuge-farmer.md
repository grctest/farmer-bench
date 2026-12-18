# Seed supply and refuge - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/64-seed-supply-refuge-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the current dashboard already projects a strong seed-stewardship card: refuge acres vs total with required percent and met/short, SKU and variety approval, cleanout hours, saved-seed fine with a relicense button, and a specialty seed ticket whose premium is labelled an estimate until delivery (`src/_astro/src/components/game/seed-production-card.tsx:22-242`). The generic order summary shows unit price, on-hand plus arriving with due day, cost est, cash-after and supply shocks with rationing (`game/action-summary.ts:78-198`), and pending inputs exist server-side (`src/_elysia/app/src/protocol.ts:4746`). What is missing is the *buyer's desk*: no market board with trend arrows/ETA/shock remaining days, no order basket with a persistent receipt, no refuge tracker at order time, no "count pending" for lots, and no partial-fill label. The strongest new finding is a core boundary: refuge is audited only on *harvested* seed lots (`seed-production-card.tsx:27`, `67-187`), so the prompt's "evidence at order time" genuinely has no current representation.

## What the prompt asks for

- A Supply desk with a Seed shelf, Market board, Order basket, Refuge tracker, Stewardship card and suggestion cards.
- Supply header: cash committed to deposits, bags incoming, days to planting, shortage badge, refuge chip and stewardship chip.
- Market board per product: quote today, trend arrow, supplier tier, stock band, shock badge with remaining days and ETA if rationed.
- Order flow: product/supplier/variety/lot pickers, bags as a whole-number stepper bounded by cap and cash, unit price, deposit, delivery date, refuge acres, total; cancel with refund preview and restocking share.
- On-hand vs incoming shown separately; partial fills labelled "rationed - final fill at delivery"; delivery day on the plan queue.
- Refuge required vs registered vs planted with a shortfall code and advice at both order time and planting.
- Stewardship: saved seed, trait licenses, germ tests and relicense action with quote; a lot without a published count shows "count pending", never 0.
- A persistent order receipt in the basket (product, variety, bags, unit price, deposit, delivery date, refuge line, total) with the same numbers after dismissal.
- Keyboard path, word+icon shock/shortfall badges, tabular units, table mode for the board, text summary for refuge, reduced motion, first-use terms, 360 px stacked basket and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seed lots with variety, quantity, value, expiry | yes | partial | no | Crop desk seed lots section (`crop-desk.tsx:1019-1046`). |
| Seed shelf: germ test / trait license / use-by | no | partial | no | Seed production card shows licence state and SKU (`seed-production-card.tsx:74-127`); no germ-test date or use-by per lot. |
| On-hand vs incoming shown separately | yes | partial | no | "Already on farm" plus "N more arriving day X" (`action-summary.ts:133-142`). |
| Market board: quote, trend, tier, stock, shock, ETA | partial | partial | no | Input prices with `Change` arrow and supplier id (`market-desk.tsx:1009-1063`); shocks list severity/multiplier/rationing/expiry (`market-desk.tsx:1131-1172`); no seed-specific board. |
| Order with unit price, deposit, delivery, total | partial | yes | no | `orderLines()` gives unit price, cost est, cash after, delivery, rationing (`action-summary.ts:122-196`); no deposit. |
| Deposit / restocking share on cancel | no | no | no | Not present in any projection read by the client. |
| Pending-order list with cancel/refund | partial | partial | no | Pending quantities folded into "Already on farm"; cancel is a registry tool, not a basket. |
| Refuge required vs registered vs planted + code | partial | partial | no | Harvested lots show refuge acres/total/required pct/met (`seed-production-card.tsx:112-117`); no order-time tracker or shortfall code. |
| Saved-seed fine + relicense quote | yes | yes | no | Saved-trait block prints fine and Relicense button (`seed-production-card.tsx:135-161`). |
| Partial fill labelled partial | no | partial | no | Rationing percent appears in the deal's Supply line (`action-summary.ts:180-195`), not in an order row or receipt. |
| "Count pending" for unpublished lot quantity | no | partial | no | Lots show quantity when present; no explicit pending state (`crop-desk.tsx:1032-1042`). |
| Persistent order receipt in the basket | no | no | no | Generic receipt stage keeps call lines (`action-dialog.tsx:1043-1083`). |
| Glossary / teaching | partial | partial | no | seed-refuge, seed-relicense, seed-trait, seed-sku entries (`glossary.ts:676-721`); no supply-specific hint (`hints.ts`). |

## Gaps

- **No Supply desk.** The seed shelf is in the Crop desk (`crop-desk.tsx:1019-1046`), the stewardship/refuge card is a separate section (`seed-production-card.tsx:22-242`), orders go through the Shop (`shop-dialog.tsx:69-109`) and prices live in the Market desk (`market-desk.tsx:1009-1172`). Nothing composes them.
- **Refuge is backwards-looking.** `SeedProductionCard` calls `seedDesk(context)` and audits harvested lots (`seed-production-card.tsx:27`, `67-187`); the prompt's "refuge evidence at order time" has no surface.
- **No deposit or restocking-share lines.** `orderLines()` ends at unit price, on-hand, cost est, cash after, delivery and shocks (`action-summary.ts:122-196`), so Confirm can still reveal a deposit.
- **No pending-order basket with cancel/refund.** Pending quantities appear only inside "Already on farm" (`action-summary.ts:133-142`); cancel is not a basket action.
- **No seed-specific market board.** The Market desk's input prices are catalog list prices with a note that "Live quotes, discounts and stock come from the input market tool" (`market-desk.tsx:1054-1061`) - no supplier tier band, seed shock ETA or refresh time on the seed path.
- **No partial-fill or count-pending states** in order rows or lots (`crop-desk.tsx:1032-1042`, `action-summary.ts:180-195`).
- **No persistent receipt**, and no header showing cash committed to deposits or days to planting.
- **First-use hints absent** for rationing/germ test/trait license, though glossary covers the core vocabulary (`glossary.ts:676-721`).

## Proposed UX

- **One Supply desk** with a header strip, then tabs Market / Seed shelf / Order basket / Refuge / Stewardship. Reuse Card/Tabs/Badge/MetricGauge, the Shop product rows (`shop-dialog.tsx:69-109`) and the generic action dialog; no new navigation.
- **Supply header:** cash committed to deposits, bags incoming, days to planting, a shortage badge, a refuge chip ("6% registered, 10% required - short") and a stewardship chip. Values are farm-state projections already in the session view.
- **Market board:** per product - quote today, trend arrow, supplier tier, stock band, shock badge with remaining days, and ETA if rationed; a destination with no quote says "no offer today" with a refresh time. Reuse the input-price list and shock block (`market-desk.tsx:1009-1172`), but add the refresh time and a table mode at 360 px.
- **Seed shelf:** lot rows with product, variety, quantity (or "count pending" with last update), germ test date, trait licence state and a use-by note; no lot without a published count shows zero.
- **Order basket (reuse `action-dialog.tsx`):** product/supplier/variety/lot pickers from `entity-options.ts`; bags as a whole-number stepper bounded by cap and cash. Above Confirm, "The deal" (`action-dialog.tsx:753-784`) shows unit price × bags, deposit, cash after, delivery date, refuge acres required vs registered, stock cap remaining and total. A blocked Order writes the cap/cash/refuge reason and blocking number on the button (`action-dialog.tsx:846-858`).
- **Pending orders:** rows with fill state (ordered/partial/delivered), deposit and Cancel with a refund preview naming the restocking share. A partial fill reads "rationed - final fill at delivery" in both the row and the receipt.
- **Refuge tracker:** required share, registered acres, planted acres, shortfall and the code with advice, shown **at order time and at planting**. Today this exists only on harvested lots (`seed-production-card.tsx:112-117`), so it needs a new order-time projection; do not infer one.
- **Stewardship:** saved seed flagged, licensed traits, germ tests and the relicense action with its quote (`seed-production-card.tsx:135-161`).
- **Receipt:** after ordering, the basket keeps the order row's receipt - product, variety, bags, unit price, deposit, delivery date, refuge line, total - until dismissed, with the shock note if ETA moved; the basket and the row show identical numbers.
- **Primary flow:** read supply → order → plant → refuge → stewardship → shocks. Stage "order → deliver → plant" on the plan tray (`plan-tray.tsx`); no automation hides the manual order/plant action.

## Data and server needs

- Deposit and restocking-share fields on orders and pending inputs (`protocol.ts:4746`) so `action-summary.ts` can print them.
- A seed-market projection with quote, supplier tier, stock band, shock remaining days and a refresh time, keyed by product/variety; current input prices are catalog list only (`market-desk.tsx:1054-1061`).
- A refuge projection at order time (required vs registered vs planted, shortfall code), not only on harvested seed lots (`seed-production-card.tsx:112-117`).
- A "count pending" state for lots without a published quantity, and a germ-test date/use-by note on the seed shelf.
- A partial-fill state on the order row with the planting risk it creates, and a persistent order receipt.
- Privacy: farm-state projections only; no operator/provider data (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Supply desk → market row → order basket → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- No colour-only shock/shortfall: each badge has a word and an icon; saved-seed and breach badges already pair word with variant (`seed-production-card.tsx:54-64`).
- Units everywhere: bags, seeds/ac, acres, %, $ with tabular figures (`seed-production-card.tsx:94-127`).
- The market board needs a table mode and the refuge tracker a text summary; existing tables use `tabular-nums` and `scope` headers (`market-desk.tsx:1778-1805` precedent).
- Reduced motion stops the price tick animation; the arrow and number remain.
- Explain refuge, stewardship, germ test, rationing and trait licence on first use; glossary covers refuge/relicense/trait/SKU (`glossary.ts:676-721`).
- At 360 px the order basket stacks price/deposit/cancel as full-width lines with no horizontal scroll and 44 px cancel/confirm buttons; axe serious/critical clean; refuge chip name reads "refuge 6% registered, 10% required - short".

## Player mental model and learnability

- **Prerequisites:** seed costs money, arrives later, can run out, and some seed has legal conditions.
- **Likely misconception:** ordering once is enough. The desk shows incoming vs on hand (`action-summary.ts:133-142`) and the refuge gate explains evidence is required at order and planting.
- **First success:** an order that arrives before planting day and plants without a refusal; the nearest current proxy is the deal with delivery day and the stewardship relicense path.
- **Teaching order:** read supply → order → plant → refuge → stewardship → shocks.
- **Safe practice:** practice mode; an order can be cancelled with a refund preview; a planting is previewed (`action-dialog.tsx:427-428`).

## Usability risks

- **A partial fill read as a full delivery** - prevention: order row states ordered vs delivered; recovery: shortfall badge links to planting risk (today only a Supply line shows rationing percent, `action-summary.ts:180-195`).
- **A shock assumed permanent** - prevention: shock badge shows remaining days (`market-desk.tsx:1162`); recovery: trend view shows reversion.
- **Refuge typed once and trusted forever** - prevention: tracker shows registered vs actually planted; recovery: gate names shortfall and acres needed.
- **A deposit forgotten in the cash plan** - prevention: header shows cash committed to deposits; recovery: basket lists each deposit (currently absent).
- **A disabled Order with no visible reason** - prevention: cap/cash/refuge reason written on the button with the blocking number (`action-dialog.tsx:846-858`); recovery: smallest fix offered (reduce bags, register refuge).
- **Trust risk - a missing lot quantity read as zero** - prevention: "count pending" with last update; recovery: next delivery updates the shelf.

## Emotional experience and pacing

- **Before:** responsible planning - the season starts with a market and a shed.
- **During:** alert calm of a buyer working quotes and ETAs, with a spike of tension at a strike.
- **After:** relief when seed arrives and the field plants; satisfaction when refuge passes without a scramble.
- **Peak and ending:** planting on time with no shortage; ending is the season supply ledger. Remove hoarding anxiety: caps and buffers are honest constraints.

## Juice and feedback moments

- **Seed arrives** (level 2): shelf row fills to delivered quantity and incoming badge clears; reduced motion: final numbers; sound: none.
- **Refuge passes** (level 2): tracker turns to met with acre numbers; reduced motion: static state; sound: none.
- **Supplier shock** (level 1): market row shows strike badge and ETA change with arrow; reduced motion: static badge; sound: none.
- **Planting on time** (level 3): stand card and supply ledger settle together; reduced motion: final cards; sound: none.
- Decision surfaces stay at level 1; no celebratory feedback for a routine order.

## Open questions

- Is refuge best taught at order time or at planting - or both with the same code, given it is currently only on harvested lots (`seed-production-card.tsx:112-117`)?
- Should stock caps be visible from the start or discovered when reached?
- Does the deposit mechanic teach cash planning or add friction for beginners?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] On-hand and incoming seed are shown separately before any order.
- [ ] The order preview shows unit price, deposit, delivery date and refuge requirement.
- [ ] A partial fill is shown as partial, with the planting risk it creates.
- [ ] Refuge evidence is tracked at order and at planting, with shortfall code and advice.
- [ ] A saved-seed or unlicensed lot is refused with the relicense path and quote.
- [ ] Shock badges show remaining days and an alternate path.
- [ ] The order form uses pickers for product, supplier, variety and lot and a whole-bag stepper bounded by cap and cash.
- [ ] The order receipt stays in the basket until dismissed.
- [ ] A missing lot quantity shows "count pending", never zero.
- [ ] At 360 px the basket has no horizontal overflow, and axe is serious/critical clean.

## Core dependencies (out of scope)

- Supplier pricing, macro adjustment, shocks, strikes and rationing are engine models (`market-desk.tsx:1131-1172` reads their outputs).
- Stock caps, deposits and delivery timing are engine rules.
- Refuge percentage, stewardship audit and trait-license gates are engine authority (`seed-production-card.tsx:112-161`).
- Seed inventory consumption at work-order binding and NAV treatment are engine truth.
- An order-time refuge projection, deposit/restocking fields and a lot "count pending" state are not currently published; until they are, those lines show honest unavailable states.
