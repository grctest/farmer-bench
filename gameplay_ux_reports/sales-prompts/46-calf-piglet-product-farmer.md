# Young-stock product sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/46-calf-piglet-product-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already maps each species to its own weaned product, gates weaning by age and weight, prices a calf grade and pays a weaned premium through `sell_product`, and both `beef-calf` and `piglet` rows exist in the catalog; but the dashboard has no young-stock list, no species product card, no grade-multiplier row and no honest no-market state, so a piglet and a beef calf look identical until the sale fails.

## What the prompt asks for

- Each young animal treated as a product with a species, a grade and a buyer, not a generic animal blob.
- Coverage shown honestly: a species with no catalog product says so and offers a real alternative instead of routing to the wrong one.
- Grade multipliers visibly changing the quote per species.
- A simple sale loop: choose animals, preview, confirm, settle.
- Cow-calf and farrow-to-feeder taught as separate, understandable enterprises.
- A Herd-screen "Young stock" card, a product card per species and suggestion cards ("Your calves are at weaning weight").
- A young-stock list with species icon and name, tag, age, weight, grade and status (saleable / too young / no market).
- A sale dialog titled by species ("Sell beef calves") with weights, a grade multiplier row, quantity, buyer, fees and net.
- A no-market card with real alternatives ("See pig enterprise", "Keep").
- A settlement ticket naming species, head, total weight, grade, price per cwt, gross, fees and net.
- An empty state at weaning time: "No young stock ready to sell. Calves become saleable at weaning."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Species-to-product mapping | no | partial | no | Engine maps species to `beef-calf`/`lamb`/`piglet` (`livestock-growth.ts:242-252`); no UI reads it |
| Honest no-market state | no | no | no | `weanFollowup` rejects unsupported species (`registry-livestock-followups.ts:1490-1499`); `sell_product` returns `UNKNOWN_ID` (`registry-livestock-sales.ts:536-546`), shown as a generic code sentence (`language.ts:32-38`) |
| Grade multiplier in the quote | no | no | no | `calfPreSaleQuote` emits grade + per-head price (`livestock-processing.ts:1061-1100`); `estimateSale` shows base, haircut, net only (`sale-estimate.ts:13-44`) |
| Young-stock list (age/weight/grade) | no | no | no | Animals desk is a herd board with head/health only (`animals-desk.tsx:937-994`); herd view carries weight but no age or grade (`herd-plan.ts:35-45`) |
| Select animals and preview | partial | partial | no | Generic `Sell product` action (`action-catalog.ts:445-451`); preview from engine details (`action-dialog.tsx:249-381`) |
| Species named in the sale dialog | no | no | no | Wizard is titled "Sell grain" yet lists `sell_product` as a channel (`grain-sale-wizard.tsx:11`, `35-38`) |
| Wean action to create saleable stock | no | partial | no | `manage_livestock action:wean` exists (`registry-livestock-followups.ts:1465-1545`, `1596`); no catalog entry in `action-catalog.ts` |
| Settlement ticket with species | partial | partial | no | Generic `SettlementTicket` (`action-dialog.tsx:283-289`); species is not on the preview |
| Keep as replacement | no | no | no | No retained flag or action in the herd UI |
| Empty state at weaning time | no | no | no | No young-stock surface exists |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- No young-stock surface at all: the herd board lists each herd as one row with species and head (`animals-desk.tsx:937-994`); age, weight, grade, saleable status and weaned head never appear, although the engine computes `weanedHead`, `weanedHeadPremiumCents` and `weanedCalfProductId` in the sale gate (`livestock-sale-gate.ts:312-314`, `492-497`).
- The no-market state is an error code, not a card: `sell_product` rejects an unmapped product with `INVALID_SALE` and a reason (`registry-livestock-sales.ts:538-546`), but `CODE_TEXT` has no `INVALID_SALE` entry so `explainCode` prints "Invalid sale." (`language.ts:32-38`), and `OutcomeBanner` shows only that sentence (`outcome-banner.tsx:179-191`).
- The sale dialog mislabels the species: `GrainSaleWizard` accepts `sell_product` in its channel regex (`grain-sale-wizard.tsx:11`, `35-38`), offers grain lots from `saleableLots` (`market-desk.tsx:689-696`), and is titled "Sell grain" (`grain-sale-wizard.tsx:57`), so a livestock-product sale starts from a grain panel.
- The grade multiplier is invisible: `estimateSale` derives only base, haircut and net from the lot quote (`sale-estimate.ts:13-44`), and no preview surfaces `calfGrade` from `get_calf_quote` (`quotes.ts:487-530`).
- Weaning is buried: the action exists only inside `manage_livestock` (`registry-livestock-followups.ts:1596`); there is no guided "wean" verb, no suggestion, and no lot created visibly after weaning.
- `piglet` is now a real catalog product (`livestock.json:131-141`), so the prompt's canonical "no market for piglets" example is stale; the honest-state work is really about species without a weaned product (layer, broiler, feedlot) and products with no matching inventory lot.
- No retained-replacement concept: nothing marks a young animal as kept for breeding, so the "Sell anyway?" warning cannot exist.

## Proposed UX

- **Young stock card** on the Herd page Home, above the herd board: a compact table grouped by species with a species glyph (`COW`, `PIG`, `SHP` as in `farm-board.tsx:56-88`), herd id, head, age if reported, average weight, weaned head, product name or `No product yet`, and a status chip `Saleable` / `Too young` / `No market` / `Retained`.
- **Product card per species**, opened from a row: product name and catalog price (`beef-calf` from `livestock.json:115-125`), grade band with its multiplier, buyer line, and "What affects this price" (weight, grade, welfare, season). The grade and multiplier are labeled `Engine grade` with the `get_calf_quote` reason.
- **Sale dialog** titled by species - "Sell beef calves", "Sell piglets" - listing only animals of that species, with per-head weight, a live grade multiplier row, quantity, buyer, fees and net. The species is repeated in the confirm button.
- **No-market card** as a full card, not a dimmed button: "No weaned-stock product for this species yet. Raise them to market weight, keep them for breeding, or send them to processing." with `Keep`, `Send to processing` and `Read the species guide` actions.
- **Wean step** in the card: when `weanEligibility` passes (`livestock-growth.ts:257-290`), a `Wean N head` button with the min age and weight shown; after weaning the row shows the new lot and its premium.
- **Retain toggle** on each young-stock row with a reason, cleared by an explicit `Sell retained animal?` confirmation.
- **Settlement ticket**: species, head, total weight, grade, price per head and per cwt, gross, fees, net - reconciled to the preview with a matches badge (`settlement-preview.ts:286-310`).
- **Primary flow**: Herd -> Young stock card -> species row -> product card -> Wean (if eligible) -> select head -> preview with grade multiplier -> confirm -> ticket -> row leaves the species group.

## Data and server needs

- Project per-herd young-stock fields into the herd view: `daysSinceBirth` or age, `avgWeightKg`, `weanedHead`, `weanedCalfProductId` and the premium (`livestock-sale-gate.ts:312-314`, `492-497`); today `herdDetailView` omits them (`observe-views.ts:3448-3478`).
- Expose `weanEligibility` (eligible, reason, min age, min weight) in the observation so the card can say why a calf is too young (`livestock-growth.ts:257-290`).
- Add a guided `wean` action to `action-catalog.ts` bound to `manage_livestock` with `fixedArgs: { action: 'wean' }`, mirroring `feed`/`water` (`action-catalog.ts:214-250`).
- Carry `calfGrade`, `gradeMultiplier` and `priceCentsPerHead` from `get_calf_quote`/`calfPreSaleQuote` into the preview details (`quotes.ts:487-530`); the preview renderer already itemizes arbitrary settlement keys (`settlement-preview.ts:148-190`).
- Split the grain sale wizard from a livestock-product wizard, or parameterize its title and lot source by product category (`grain-sale-wizard.tsx:11`, `31-53`).
- Add a retained-replacement record (herd id, animal ids, day, reason) to herd state, and clear it through the sale.

## Accessibility

- Species are labeled with glyph + name + id, never by colour; status chips carry words (`Saleable`, `Too young`, `No market`).
- The young-stock table has a caption and column headers; weights show kg and lb, money shows per-head and total with units.
- The no-market state is a real card in reading order with its actions as buttons, so a screen reader announces it rather than skipping a disabled control.
- Keyboard path: Herd tab -> Young stock row -> product card -> Wean/Select -> preview -> confirm; the grade multiplier is announced when it changes.
- Reduced motion removes the calf glyph animation; the numeric grade change remains.

## Player mental model and learnability

- **Prerequisites:** the student owns breeding animals, knows young stock becomes saleable at weaning, and can read a herd row.
- **Likely misconception:** every young animal sells as one generic "animal"; each species maps to its own product, grade and buyer, and some species have no weaned-stock market.
- **First success:** wean a beef calf and sell it, reading a ticket that names "beef calves".
- **Teaching order:** young-stock list -> product card -> wean step -> selecting head -> grade multiplier -> the no-market state -> retaining a replacement.
- **Safe practice:** one species with a guided sale; the no-market card is a full explanation with real alternatives, never a dead end.

## Usability risks

- **Selling the wrong species** - prevention: the dialog title and confirm button name the species and only that species is selectable; recovery: a failed sale leaves the herd unchanged and names the attempted species.
- **Hitting a silent no-op for an unsupported product** - prevention: the no-market card states it plainly with alternatives; recovery: `Keep` and `Send to processing` from the card.
- **Missing the grade multiplier** - prevention: the multiplier row sits in the preview beside the grade band and updates live; recovery: the warning "Grade B reduces the quote by X%" before confirm.
- **Selling a retained replacement** - prevention: retained rows carry a `Retained` chip and are excluded by default; recovery: an explicit `Sell anyway?` dialog with the reason echoed.

## Emotional experience and pacing

- **Before:** the satisfaction of a herd growing, with a little uncertainty about when a calf is "big enough".
- **During:** a short, clear selection flow where the grade and the species are always visible.
- **After:** a clean sale with the species on the ticket; an honest "not yet" with a plan when there is no market.
- **Peak and ending:** the settlement ticket is the peak; the keep-or-sell planning for the next batch is the ending. Remove confusion: the species is never ambiguous.

## Juice and feedback moments

- **Product lookup** (level 1): the product card resolves the species to a name, grade and quote, or an honest unavailable state; reduced motion: same; sound: none.
- **Grade multiplier row** (level 1): the multiplier shifts the quote live as head is selected; reduced motion: the numeric change only; sound: none.
- **Wean confirm** (level 2): the row splits into a weaned lot with its premium; reduced motion: instant row update; sound: none.
- **Settlement ticket** (level 3): the ticket prints with species, head, weight and net; reduced motion: static ticket; sound: a calf call, opt-in.

## Open questions

- Does naming the species in the title actually prevent mismatched sales?
- Is a no-market card better learned early or after the player hopes for a sale?
- Do grade multipliers teach quality, or do they need a side-by-side comparison lot?

## Acceptance criteria

- [ ] A student can sell a beef calf from the herd screen without JSON or a tool name.
- [ ] Each species is clearly named in the sale dialog and on the ticket.
- [ ] A species with no product shows an honest unavailable state and an alternative.
- [ ] The grade multiplier is visible and changes the quote.
- [ ] Only animals of the chosen species leave their cohort.
- [ ] The settlement ticket reconciles to the preview.
- [ ] A failed sale leaves the herd unchanged and explains why.

## Core dependencies (out of scope)

- Catalog product rows per species, their prices and units are catalog work (`livestock.json:115-141`); the UX must handle both present and missing rows.
- Species mapping, grade multipliers and live-animal weights come from the livestock engine (`livestock-growth.ts:242-252`, `livestock-processing.ts:1061-1100`).
- Buyer demand for young stock comes from the market engine.
- Breeding and weaning ages come from the herd model (`livestock-growth.ts:230-239`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No young-stock surface at all: the herd board lists each herd as one row with species and head (`animals-desk.tsx:937-994`); age, weight, grade, saleable status and weaned head never appear, although the engine computes `weanedHead`, `weanedHeadPremiumCents` and `weanedCalfProductId` in the sale gate (`livestock-sale-gate.ts:312-314`, `492-497`).
  - The no-market state is an error code, not a card: `sell_product` rejects an unmapped product with `INVALID_SALE` and a reason (`registry-livestock-sales.ts:538-546`), but `CODE_TEXT` has no `INVALID_SALE` entry so `explainCode` prints "Invalid sale." (`language.ts:32-38`), and `OutcomeBanner` shows only that sentence (`outcome-banner.tsx:179-191`).
  - The sale dialog mislabels the species: `GrainSaleWizard` accepts `sell_product` in its channel regex (`grain-sale-wizard.tsx:11`, `35-38`), offers grain lots from `saleableLots` (`market-desk.tsx:689-696`), and is titled "Sell grain" (`grain-sale-wizard.tsx:57`), so a livestock-product sale starts from a grain panel.
  - The grade multiplier is invisible: `estimateSale` derives only base, haircut and net from the lot quote (`sale-estimate.ts:13-44`), and no preview surfaces `calfGrade` from `get_calf_quote` (`quotes.ts:487-530`).
  - Weaning is buried: the action exists only inside `manage_livestock` (`registry-livestock-followups.ts:1596`); there is no guided "wean" verb, no suggestion, and no lot created visibly after weaning.
  - `piglet` is now a real catalog product (`livestock.json:131-141`), so the prompt's canonical "no market for piglets" example is stale; the honest-state work is really about species without a weaned product (layer, broiler, feedlot) and products with no matching inventory lot.
  - No retained-replacement concept: nothing marks a young animal as kept for breeding, so the "Sell anyway?" warning cannot exist.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
