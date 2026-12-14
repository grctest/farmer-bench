# Forage, seed and byproduct sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/58-forage-seed-byproduct-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - forage lots are already projected with moisture, quality, risk and value, and both `manage_forage` and `sell_forage` exist in the engine, but the dashboard shows hay only as a static list inside the Equipment desk, with no test flow, no RFV result, no buyer quote before and after, no seed "input only" teaching and no byproduct buyer panel.

## What the prompt asks for

- A Forage & Seed card on the farmstead map with hay tonnes, lots held, days in storage, seed on hand and a tip.
- A Hay Lot detail with crop, cut date, tonnes, moisture, storage condition, quality badge and test history.
- An RFV test that costs money, returns a score and band, and visibly refreshes the buyer quote.
- A forage buyer dialog with buyer standing, per-ton quote, quantity with a max shortcut and a settlement preview.
- A seed shop card that states "Input only - seed is not sold back" permanently.
- A byproduct panel with one row per lot, a buyer-available badge and a per-unit quote.
- Storage teaching: hay held too long loses value, so selling time is a real decision.
- Warnings: storage decay, no byproduct buyer today, lot already committed to a sale.
- Failure recovery: already-sold lot, seed sale attempt, no buyer, quantity over the lot, each with a next action and no cash movement.
- A settlement ticket, a journal line and an inbox receipt that settle exactly once.
- An AI cockpit view of the model's test and sell calls, the reasoning, cash and inventory deltas, and every rejection with a plain reason.
- A teaching empty state: "No hay stored yet. Cut and bale forage first."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage & Seed card | no | no | no | No card exists; the farm map has only fields, herds and buildings (`farm-board.tsx:120-200`) |
| Hay Lot detail with quality and history | partial | partial | no | Equipment desk lists lots with kg, moisture, Q and risk badges (`equipment-desk.tsx:1488-1522`) from `ForageLotView` (`protocol.ts:1138-1152`); no cut date, storage days or test history |
| RFV test with fee and quote refresh | no | partial | no | `manage_forage` action test with a delayed noisy result (`registry-work-order-forage.ts:38-100`); not in `action-catalog.ts`, no result screen |
| Forage buyer dialog and preview | no | partial | no | `sell_forage` exists (`markets.ts:688-800`) and is one catalog action (`action-catalog.ts:881-885`); no lot picker, quote or preview |
| Seed "input only" note | no | partial | no | The shop seeds tab is a plain product list (`shop-dialog.tsx:105-125`); the rule lives in the sale gate (`diversified-enterprises.ts:310-316`) |
| Byproduct panel with buyer badges | no | partial | no | Byproducts appear only in the generic inventory table (`market-desk.tsx:639-665`); the gate reason shows only after a refused sale |
| Storage age and decay warning | partial | partial | no | Storage desk flags grain holding-window and heating risk (`storage-desk.tsx:365-390`); forage lots show heating and combustion risk but no days held or quality-decay warning |
| Settlement ticket and journal line | no | partial | no | Generic outcome banner (`outcome-banner.tsx:20-120`); `sell_forage` posts cash but no forage-specific receipt |
| Warnings before commitment | no | no | no | No surface knows the quote before the sale form opens |
| AI cockpit deltas and refusals | no | no | partial | Decision trace lists tool calls and error codes (`decision-trace-panel.tsx:107-158`); no per-lot reasoning or delta |
| Empty state | no | no | no | The Equipment section says "No baled forage on hand" (`equipment-desk.tsx:1493`), not the teaching state |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- Hay lives under Equipment (`office-dialog.tsx:20-30` TABS maps equipment), not under Markets, so a player looking for a hay buyer never passes it.
- `manage_forage` is missing from the action catalog, so the bale, test and cover verbs have no guided entry; only `sell_forage` does.
- The test result is delayed and noisy by design (`registry-work-order-forage.ts:15-20`), but no screen compares the untested quote with the tested one, so the fee has no visible payoff.
- Seed appears in the Shop and in inventory exactly like a sellable product; the "input only" rule surfaces only as a `NOT_SELLABLE` refusal (`diversified-enterprises.ts:310-316`).
- Byproduct rows carry no buyer availability; `byproductSaleGate` returns one reason for the whole product, and the UI never lists which byproducts have buyers today.
- Forage lots show `valueCentsPerKg` but not days held, so the decay lesson arrives only after value is lost.
- No suggestions in `suggestions.ts:97-341` cover baling, testing or selling hay, or a buyer-less byproduct.
- The AI cockpit shows tool names and codes, not which lots were tested or sold and why others were skipped.

## Proposed UX

- **Forage & Seed card (Guided Farm, farmstead map).** Chips: `Hay 14.2 t`, `4 lots`, `avg 22 days held`, `Seed 0`. Tip: "Tested hay sells for what it is worth."
- **Hay Lot detail.** Header with crop, cut date, tonnes, moisture, storage condition and a quality badge (`Untested` or `RFV 142 · Prime`). Below: a test history table (day, score, band, quote) and the storage-decay line `40 days held - quality is falling`.
- **Test quality dialog.** Fee, the current base quote, the expected band, and `After a Prime test you could get about $118/t instead of $90/t`. Confirm posts the fee and returns the score as a large number with a band stamp.
- **Forage buyer dialog.** Buyer name and standing, per-ton quote, a quantity field with `max`, and a preview `14.2 t x $118 = $1,675.60 gross · fees $24 · net $1,651.60`.
- **Seed shop card.** `Seed - input only. You plant it; there is no buyer.` A permanent line, not only a refusal.
- **Byproduct panel (Holdings > Byproducts).** One row per lot: product, quantity with unit, `Buyer available` or `No buyer today`, and the per-unit quote. Rows without a buyer offer `Check other buyers` or `Hold`.
- **Empty state.** "No hay stored yet. Cut and bale forage first - the forage buyer pays more for tested hay."
- **Primary flow:** card -> lot -> test or sell -> preview -> confirm -> ticket -> journal.

## Data and server needs

- Promote the Equipment desk's `forageLots` into a typed forage slice reachable from Markets: lotId, cropId, cutDay, daysHeld, moisturePct, qualityPct, rfv (or null), band, valueCentsPerKg, storage condition, heating/combustion risk, unsaleable and the enabling tool.
- Expose the `manage_forage` status payload (`registry-work-order-forage.ts:100-200`) so the card can show tonnes, cover days and test turnaround.
- Publish the tested-versus-base quote pair so the test preview is honest; the curve stays in the engine.
- Add `manage_forage` and the seed purchase to the action catalog, and add a `forage` hint in `hints.ts:3-30`.
- Project byproduct buyer availability per product from the same gate the sale uses (`diversified-enterprises.ts:304-327`).
- Carry the `sell_forage` receipt (lot, kg, price/kg, gross, fees, net) into `InboxEntryView.details` with stable keys.
- Redaction: keep the quality-to-price curve and spoilage rates in the catalog; publish applied values.

## Accessibility

- Keyboard path: map card -> lot -> test/sell dialog -> confirm, with focus trapping and a visible focus ring.
- Quality bands carry a label and an icon, never colour alone; the same for buyer availability.
- Numbers use units and tabular figures (`142 RFV`, `14.2 t`, `$118/t`) and the price change is text (`+$28/t`).
- The test result is announced politely (`aria-live="polite"`) and is readable without the stamp animation.
- Reduced motion disables the quote tick and the ticket reveal; final numbers appear at once.
- Copy stays at an 8th-grade reading level with RFV spelled out in a tooltip.

## Player mental model and learnability

- **Prerequisites:** the student knows hay is cut and baled from a field and that a market quote is per ton.
- **Likely misconception:** seed can be sold like a crop. Every seed lot must carry "Input only" and a sale attempt must explain and offer `Plant seed`.
- **First success:** bale the first hay, pay for an RFV test and watch the buyer quote rise from base to tested.
- **Teaching order:** bale, test, sell, then read the byproduct rows and the storage-decay warning.
- **Safe practice:** tutorial objectives walk bale -> test -> sell with no storage loss in the first weeks; a failed test or sale changes nothing.

## Usability risks

- **Selling untested hay without realizing it** - prevention: the `Untested` badge sits on the lot and the base quote is labeled; recovery: the test preview shows the band and price effect before the fee is paid.
- **Looking for a seed buyer** - prevention: seed rows are styled as inputs, never as sale lots; recovery: `Seed is an input - plant it instead` with a `Plant seed` button.
- **Holding hay until it loses quality** - prevention: the card shows days held and a decay warning at 40 days; recovery: the warning links to the sale dialog with the current quote.
- **Trusting a byproduct row with no buyer** - prevention: each row badges `Buyer available` or `No buyer today`; recovery: `Check other buyers` or hold with a storage warning.
- **Trust risk: reading the lot value as what a buyer will pay** - prevention: the buyer quote is shown separately from book value; recovery: the ticket reconciles quote to net.

## Emotional experience and pacing

- **Before:** routine curiosity as the hay comes in.
- **During:** a focused decision - bale, test, sell or store - with the quote moving as quality is revealed.
- **After:** vindication when a tested lot earns more; mild regret when storage decay eats the price.
- **Peak and ending:** the RFV score with its band and higher quote is the peak; the settlement ticket and the emptied lot are the ending. Remove confusion about what is sellable.

## Juice and feedback moments

- **RFV test result** (level 3, first test only, then level 2): the score resolves and the band label stamps beside the new quote; reduced motion: final score and band; sound: lab stamp, opt-in.
- **Quote refresh** (level 1): the per-ton number ticks from base to tested in the buyer dialog; reduced motion: final number; sound: none.
- **Settlement ticket** (level 2): tons and net resolve as the lot debits; reduced motion: final net; sound: none.
- **Storage decay warning** (level 1): the days-held chip turns amber with `losing quality`; reduced motion: static warning; sound: none.

## Open questions

- Is RFV the right quality language for students, or is a plain Prime/Good/Fair band enough?
- How fast should storage decay bite so the lesson lands without feeling punitive?
- Do byproduct buyers rotate often enough to be worth checking daily?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can bale, test and sell hay without reading JSON or a tool name.
- [ ] The tested-versus-untested price difference is shown before the test fee is paid.
- [ ] Seed appears only as a purchase, and any sale attempt explains why.
- [ ] Each byproduct row states whether a buyer exists and at what price.
- [ ] Selling hay and byproducts settles exactly once and shows a preview.
- [ ] Stored hay shows age and a quality-decay warning before value is lost.
- [ ] A failed test, sale or seed order leaves the farm unchanged and names the next valid action.

## Core dependencies (out of scope)

- The quality-score-to-price curve, the test cost and the storage spoilage rates are engine calibration.
- Seed being purchase-only is a core input-market rule.
- Which byproducts have buyers, and their prices, are catalog and engine truth.
- Forage storage capacity and the storage-condition model come from the storage systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Hay lives under Equipment (`office-dialog.tsx:20-30` TABS maps equipment), not under Markets, so a player looking for a hay buyer never passes it.
  - `manage_forage` is missing from the action catalog, so the bale, test and cover verbs have no guided entry; only `sell_forage` does.
  - The test result is delayed and noisy by design (`registry-work-order-forage.ts:15-20`), but no screen compares the untested quote with the tested one, so the fee has no visible payoff.
  - Seed appears in the Shop and in inventory exactly like a sellable product; the "input only" rule surfaces only as a `NOT_SELLABLE` refusal (`diversified-enterprises.ts:310-316`).
  - Byproduct rows carry no buyer availability; `byproductSaleGate` returns one reason for the whole product, and the UI never lists which byproducts have buyers today.
  - Forage lots show `valueCentsPerKg` but not days held, so the decay lesson arrives only after value is lost.
  - No suggestions in `suggestions.ts:97-341` cover baling, testing or selling hay, or a buyer-less byproduct.
  - The AI cockpit shows tool names and codes, not which lots were tested or sold and why others were skipped.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
