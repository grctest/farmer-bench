# Oilseed sunflower vs ornamental bunches - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard is good at naming units once a lot is on screen: `SaleableLotView` carries `quantity`, `unit` and `grade` (`src/_elysia/app/src/protocol.ts:1163-1196`), the market row prints `{quantity} {unit}` (`src/_astro/src/components/game/market-depth.tsx:215-217`, `src/_astro/src/components/game/market-depth.tsx:325-327`), the sale wizard titles itself from a `saleFamily` helper that detects bunches versus weight/count units (`src/_astro/src/components/game/grain-sale-wizard.tsx:21-40`, `src/_astro/src/components/game/grain-sale-wizard.tsx:104-106`), and the glossary defines "bunch" as a per-bunch sale unit (`src/_astro/src/game/glossary.ts:864-868`). Storage even flags oilseed lots with the stricter heating gate (`src/_astro/src/components/game/storage-desk.tsx:312-313`; `src/_elysia/app/src/protocol.ts:1574-1577`). What the prompt needs and the dashboard still lacks is the outlet side: there is no product-and-unit aware outlet picker, no preselection of the matching buyer, no unit-mismatch card with a redirect, and no "not comparable — different unit" label beside another channel's quote. Channels come from available `sell_*` tools (`src/_astro/src/components/game/grain-sale-wizard.tsx:67-70`) and counterparties are raw id badges (`src/_astro/src/components/game/grain-sale-wizard.tsx:272-288`), so the two sunflower businesses share one undifferentiated sale form.

## What the prompt asks for

- Teach units by doing: pounds for oilseed, bunches for ornamentals, always named on the sale screen.
- Keep outlets separate: crusher buys pounds of seed, florist buys bunches; neither accepts the other's lot.
- Make the price basis visible: a per-pound quote and a per-bunch quote are never shown as the same number.
- Prevent accidental double payment: a lot settles once, through the outlet matching its product and unit.
- Give a clean comparison of seed versus flower economics for the same field.
- Guided Farm: two product cards, a Unit Helper chip on every sunflower lot and a mismatch card with redirect.
- Manual: Holdings → Sunflower lot with a unit badge, and Markets with crusher and florist channels.
- AI cockpit: a sale job view showing the lot unit, outlet chosen and any unit-mismatch rejection.
- Availability: only matching outlets enabled, others disabled with "takes bunches, this lot is in pounds".
- Accessibility: units spelled out, tabular figures, a short glossary for oilseed/bunch/test weight, 360 px no overflow and an axe-clean dialog.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot row names the unit | yes | yes | no | Saleable lots print `{quantity} {unit}` in both the virtualized row and the table (`src/_astro/src/components/game/market-depth.tsx:215-217`, `src/_astro/src/components/game/market-depth.tsx:325-327`). |
| Oilseed flag in storage | partial | partial | no | `StorageLotView.oilseed` (`src/_elysia/app/src/protocol.ts:1574-1577`) drives a stricter-heating-gate flag (`src/_astro/src/components/game/storage-desk.tsx:312-313`). |
| Sale header names the unit | partial | partial | no | Wizard title uses `saleFamily` ("Sell flowers"/"Sell grain") and quantity input labels include the unit (`src/_astro/src/components/game/grain-sale-wizard.tsx:21-40`, `src/_astro/src/components/game/grain-sale-wizard.tsx:217-229`). |
| Per-unit quote in the ladder | yes | yes | no | `estimateSale` prints base and net as `money/unit` (`src/_astro/src/game/sale-estimate.ts:46-47`, `src/_astro/src/game/sale-estimate.ts:115`, `src/_astro/src/game/sale-estimate.ts:122-136`). |
| Two product cards (seed / flowers) | no | no | no | No sunflower-specific card exists; the florist bench groups by flower grade only (`src/_astro/src/components/game/florist-bench.tsx:78-83`). |
| Outlet matching by product + unit | no | no | no | Channels are all available `sell_spot|direct|product` tools (`src/_astro/src/components/game/grain-sale-wizard.tsx:18`, `src/_astro/src/components/game/grain-sale-wizard.tsx:67-70`). |
| Matching outlet preselected | no | no | no | The default channel is `channels[0]` (`src/_astro/src/components/game/grain-sale-wizard.tsx:70`), independent of lot unit or product. |
| Mismatch refusal + redirect | partial | partial | no | Generic sale gate blocks PHI/moisture/traceability and names a remedy (`src/_astro/src/game/sale-estimate.ts:189-295`, `src/_astro/src/components/game/sale-gate-banner.tsx:40-141`), but no unit-mismatch check exists. |
| "Not comparable" basis note | no | no | no | No per-unit basis comparison is projected; counterparties are badges with a price multiplier only (`src/_astro/src/components/game/grain-sale-wizard.tsx:272-288`). |
| Double-payment prevention | partial | partial | no | The wizard caps quantity at `lot.quantity` and posts the lot id (`src/_astro/src/components/game/grain-sale-wizard.tsx:72-85`, `src/_astro/src/components/game/grain-sale-wizard.tsx:91-101`); settlement authority is the engine. |
| Grade / quality on the lot | partial | partial | no | `LotGrade` prints `lot.grade ?? 'ungraded'` (`src/_astro/src/components/game/market-depth.tsx:167-180`); storage passport prints grade and flower grade (`src/_astro/src/game/lot-quality.ts:444-450`, `src/_astro/src/game/lot-quality.ts:507-509`). |
| Glossary for units | partial | partial | no | "bunch" is defined as a per-bunch sale unit (`src/_astro/src/game/glossary.ts:864-868`); no oilseed or test-weight entry surfaced by the search. |
| AI cockpit unit/outlet view | no | no | partial | Decision trace lists humanized tool calls and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no unit or outlet field. |
| Receipt naming unit + basis + balance | partial | partial | no | Shared receipt stage and settlement lines exist (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `src/_astro/src/game/settlement-preview.ts:201-243`); no unit basis or remaining-balance line. |

## Gaps

- **No outlet matching.** The sale wizard derives channel buttons solely from `CHANNEL.test(toolName) && available` (`src/_astro/src/components/game/grain-sale-wizard.tsx:67-70`) and defaults to the first one (`src/_astro/src/components/game/grain-sale-wizard.tsx:70`), so a pound lot can be aimed at a florist channel without any product check.
- **Unit mismatch is not a gate.** `grainSaleGate` covers contract, PHI, traceability, moisture, sample grade and buyer residue test (`src/_astro/src/game/sale-estimate.ts:189-295`); there is no product/unit block and therefore no redirect card.
- **No basis comparison.** The only per-buyer numbers are standing multipliers and estimated net (`src/_astro/src/game/lot-quality.ts:339-367`), with no note that a per-pound and a per-bunch quote are not comparable.
- **Buyer identity is raw.** Counterparties render as monospace ids in the wizard (`src/_astro/src/components/game/grain-sale-wizard.tsx:279-285`) and on the board (`src/_astro/src/components/game/buyer-card.tsx:136`), so no "oil crusher" or "florist" label leads the choice.
- **The flower grade does not reach the sale row.** The storage passport has `Flower grade` (`src/_astro/src/game/lot-quality.ts:507-509`) but `SaleableLotView` has only `grade` (`src/_elysia/app/src/protocol.ts:1163-1196`), so an ornamental bunch lot is stamped ungraded where it is priced.
- **No two-product economics view.** `saleFamily` only renames the wizard (`src/_astro/src/components/game/grain-sale-wizard.tsx:21-40`); no card contrasts seed-pounds revenue with bunch revenue for the same field.
- **No stored-weight caveat.** Oilseed lots are flagged for heating (`src/_astro/src/components/game/storage-desk.tsx:312-313`), but the sale preview does not re-read or caveat a changed lot quantity beyond the static `lot.quantity` cap (`src/_astro/src/components/game/grain-sale-wizard.tsx:72-85`).
- **AI cockpit cannot flag a cross-channel attempt** because the trace has no unit/outlet field (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Proposed UX

- **Two product cards** on the Farmstead board — `Sunflower Seed — sold by the pound to the oil crusher` and `Sunflower Flowers — sold by the bunch to the florist` — each with inventory and today's quote, reusing the compact card grammar of the Florist bench (`src/_astro/src/components/game/florist-bench.tsx:137-176`) and the lot-unit chip.
- **Unit Helper chip** leading every sunflower lot row: `1,200 lb` / `80 bunches`, spelled out in the accessible name (`1,200 pounds, oilseed`), not symbol-only. The existing `{quantity} {unit}` cell (`src/_astro/src/components/game/market-depth.tsx:215-217`) gains the chip and a `best outlet` line.
- **Outlet picker** in the sale dialog: list only outlets whose accepted product and unit match the lot; the matching one preselected. Mismatched outlets stay visible, disabled with `Takes bunches — this lot is in pounds`, following the grouped-disabled worker pattern (`src/_astro/src/game/entity-options.ts:60-101`).
- **Unit mismatch card** — `This is an oilseed lot measured in pounds. The florist buys bunches — try the oil crusher.` with a `Sell to oil crusher` redirect, rendered as a `SaleGateBanner` status row with a real remedy action (`src/_astro/src/components/game/sale-gate-banner.tsx:59-65`, `src/_astro/src/components/game/sale-gate-banner.tsx:98-128`).
- **Price basis note** beside every quote: `Per pound, not comparable with the florist's per-bunch quote`, and the other channel's quote appears only as a labelled comparison, never in the same column.
- **Sale header and receipt** name the unit twice — `You are selling 1,200 lb` and `1,200 lb at $0.25/lb = $300.00` — plus the outlet and the remaining lot balance, using the shared receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Field planner split**: `Grow for seed (pounds)` / `Grow for flowers (bunches)` with the intended product carried onto the field card so a player never forgets which line a field feeds; reuse the season wizard's reversible steps rather than a new desk.
- **AI cockpit strip**: `lot 1,200 lb · outlet oil crusher · $0.25/lb · net $300.00 · cross-channel attempt: none`, linking to trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Data and server needs

- Publish each outlet's accepted products and units, and a human `name`, in the buyer/channel projection around `CounterpartyStandingView` (`src/_elysia/app/src/protocol.ts:1243-1259`); the UI cannot infer a crusher from a `counterpartyId`.
- Add a product/unit gate block to `SaleGateView` so mismatch refusal is a real engine outcome, not a UI guess; the existing gate vocabulary is in `src/_astro/src/game/herd-plan.ts` and built per family in `src/_astro/src/game/sale-estimate.ts:189-295`.
- Publish whether a lot was sold, and by which outlet, so a second attempt can show the existing settlement and no cash can move twice; settlement receipts already persist a ticket id and lot id (`src/_astro/src/components/game/market-depth.tsx:839-849`).
- Add `flowerGrade` (and the flower unit) to `SaleableLotView` (`src/_elysia/app/src/protocol.ts:1163-1196`) from `StorageLotView` (`src/_elysia/app/src/protocol.ts:1580-1587`) so ornamental lots are not stamped ungraded at sale.
- Re-read lot quantity at preview time and publish any stored-weight change; the oilseed heating flag is already available (`src/_elysia/app/src/protocol.ts:1574-1577`).
- Add glossary entries for "oilseed" and "test weight" through the handbook data, not by hard-coding new copy in the sale dialog.
- Redaction/privacy: accepted products and units are public catalog facts; counterparty terms remain commercial data and show only the farm's own standing.

## Accessibility

- Keyboard path: Holdings → lot → compare → outlet picker → sale dialog → receipt, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Units are spelled out (`pounds`, `bunches`) and never conveyed only by `lb` or a colour chip; the unit chip sits on the lot row's first line at 360 px.
- A mismatch uses icon plus text, never colour alone; the sale gate's status labels are words (`Blocked`, `Check`, `Not checked`) (`src/_astro/src/components/game/sale-gate-banner.tsx:23-38`).
- Numbers use tabular figures and thousands separators; each quote's accessible name includes its unit (`$0.25 per pound`), matching visible text.
- Reduced motion disables the outlet-match highlight; the OS query is honoured (`src/_astro/src/styles/global.css:216`) and the JS path must match.
- At 360 px the lot row keeps its unit chip on line one, the sale dialog stacks quote and net, outlet rows and the quantity stepper keep 44 px targets, and no table forces horizontal page scroll; axe must be clean of serious/critical findings.

## Player mental model and learnability

- **Prerequisites:** the student can read a lot row with a product name and quantity, and knows a buyer takes a specific product.
- **Likely misconception:** a sunflower is a sunflower. Oilseed is sold in pounds to the crusher and ornamentals in bunches to the florist, so the lot row must lead with the unit chip, not the crop name — the helper `saleFamily` already hints at this distinction but only in the wizard title (`src/_astro/src/components/game/grain-sale-wizard.tsx:21-40`).
- **First success:** sell one oilseed lot by the pound to the crusher, then one ornamental bunch lot to the florist, and read both receipts.
- **Teaching order:** read the two product cards → check the unit chip → compare matching outlets → sell → plan next season's split.
- **Safe practice:** the seed path opens first; both sales are previewed and cancellable, and a mismatch attempt leaves the lot and cash unchanged.

## Usability risks

- **Sending a pound lot to the florist** — prevention: the picker lists only matching outlets and disables the rest with a reason; recovery: the mismatch card offers `Sell to oil crusher` without losing the entered quantity.
- **Comparing a per-pound with a per-bunch price** — prevention: a basis note sits beside every quote; recovery: each sale header names its unit and the other quote is labelled `not comparable — different unit`.
- **Double-paying a lot** — prevention: a sold lot is marked and removed from both channels; recovery: a refused attempt shows the existing receipt (`src/_astro/src/components/game/market-depth.tsx:856-925`).
- **Forgetting which product a field grew** — prevention: the field card shows the intended cut/seed plan; recovery: the lot row's product name and unit chip.
- **Trust risk — pounds read as bushels after storage** — prevention: the lot row shows the unit chip and a `weight may have changed in storage` line when it applies; recovery: the preview re-reads the quantity before commitment.
- **Disabled-option risk** — a non-matching outlet keeps its row with `Takes bunches — this lot is in pounds` rather than disappearing; no default is a disabled outlet.

## Emotional experience and pacing

- **Before:** curiosity about how one crop becomes two businesses.
- **During:** careful unit-checking with a satisfying "aha" at the two outlets; decision surfaces stay at level 1.
- **After:** confidence in units; mild annoyance, never shame, if a wrong outlet is tried.
- **Peak and ending:** the first correct outlet match is the peak; the two product cards updating with inventory and quotes are the ending. Remove the confusion of two prices on one crop.

## Juice and feedback moments

- **Unit chip** (level 1): the lb/bunches chip is always visible on the lot row and sale header; reduced motion: same; sound: none.
- **Outlet match** (level 2): the matching buyer highlights when a lot is selected; reduced motion: instant highlight; sound: none.
- **Unit mismatch** (level 1): the card shows the lot unit and buyer unit side by side; reduced motion: same; sound: none.
- **Settlement** (level 2): the per-unit quote and net count out and stop on the exact settled value; reduced motion: final net; sound: none.

## Open questions

- Do students learn units better from a deliberate mismatch or from an always-visible chip — and does the answer differ between the seed and flower paths?
- Should the game ever allow a negotiated bundle price across both products, and would that need a new settlement contract in the engine?
- Is a per-pound quote meaningful without a test-weight refresher at the moment of sale, given the glossary currently defines "bunch" but not oilseed?

## Acceptance criteria

- [ ] A student can tell an oilseed lot from an ornamental lot by the unit and product name alone.
- [ ] The sale dialog always names the unit and the price basis.
- [ ] An outlet that cannot accept the lot's unit refuses it with a redirect, and no cash moves.
- [ ] A lot cannot be paid twice through two outlets.
- [ ] Each product card shows inventory, quote and the matching buyer.
- [ ] The settlement appears in the journal/inbox and can be inspected from the lot.
- [ ] A failed sale leaves the lot unchanged.
- [ ] No raw tool name, JSON or product id appears on the lot row or sale dialog; the product and unit are words.
- [ ] Every quote is unit-labelled ($/lb or $/bunch) and the quantity is bounded by the lot in its own unit.
- [ ] The matching outlet is preselected from the lot's product and unit, and mismatched outlets are disabled with a visible reason.
- [ ] The sale ends in an in-dialog receipt naming the unit, the quote basis and the net, with the remaining lot balance.
- [ ] A 360 px render of the lot view and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.
- [ ] A test names the unit rule: a pound lot aimed at the florist is refused with a redirect and leaves cash unchanged.

## Core dependencies (out of scope)

- Oilseed bushel test weight, pound-per-bushel conversion and the per-pound base price are catalog/engine truth.
- Whether an oil-crusher channel and an ornamental sunflower product exist is catalog wiring; the UI shows only real outlets.
- Grade tables per product, lot unit persistence and sale-precision rules are engine/catalog truth.
- Storage weight change and the oilseed heating gate are engine rules; the UI surfaces the flag (`src/_astro/src/components/game/storage-desk.tsx:312-313`) and never recomputes the weight.
