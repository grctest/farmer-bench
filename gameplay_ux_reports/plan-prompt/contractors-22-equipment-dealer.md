# The equipment dealer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-22-equipment-dealer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a strong *shopping* surface and almost no *advisor* surface. The Shop dialog already shows a dealer catalogue with name, tier, horsepower, working width, new/used/lease price and lead time, plus a side-by-side compare table ("Buy new / Buy used / Lease" with Price, Delivery, Cash after) and a `buy-machine` action (`src/_astro/src/components/game/shop-dialog.tsx:121-190`, `:286-295`, `:447-576`). The Equipment desk holds condition, wear, fuel, lease and ownership dossiers (`src/_astro/src/components/game/equipment-desk.tsx:1389-1478`). What is absent is the dealer *as a person with a conflict*: there is no advice card, no accuracy/bias band, no seller-conflict badge, no quote builder with editable line items, no financing calculator with total interest, no order tracker with a work-window overlay, and no repair bay or auction tab. The only generic advice action is `get_advice` ("Ask a paid advisor for a signal") with a `source` picker (`src/_astro/src/game/action-catalog.ts:848-854`, `src/_astro/src/game/action-fields.ts:776-783`), and the Info desk's source catalog acknowledges "Advisor may profit from this" in plain text (`src/_astro/src/components/game/info-desk.tsx:1747-1751`, `:1884-1888`) — but nothing connects that to a machine purchase.

## What the prompt asks for

- End-to-end machine buying: advice, quote, new vs used, options, financing, delivery, repair.
- Seller conflict visible at the moment of choice, without making the dealer useless or evil.
- Lead time as a planning constraint: new takes weeks; used is here now with condition and hours history.
- A real loan: principal, rate, term, payment and total interest.
- Auction, relist and repair costs shown before commitment.
- Dealer card in Advisors, showroom, quote builder, financing calculator, repair bay, order tracker, auction tab.
- Pickers by name/tier ("Row-crop combine, Tier 2, used — 1,420 hours"), ids only in hover titles.
- Receipt for the order (machine, options, total, delivery date, loan payment, interest) with "Track delivery" and "Done."
- AI cockpit equipment-dealer job card with advice, quote, conflict badge and purchase reasoning.
- Accessibility: quote tables with labelled columns and spoken total, keyboard quote builder, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dealer showroom with new/used/lease and lead time | partial | partial | no | `DealerRow` `shop-dialog.tsx:121-190`; search `:416-443` |
| New vs used compare | partial | partial | no | compare table `shop-dialog.tsx:447-576` |
| Condition and hours on used machines | no | no | no | `DealerRow` has tier/hp/width/price/lead only `:145-172` |
| Advice card with accuracy/bias/conflict badge | no | partial | no | source catalog `info-desk.tsx:1690-1783`; conflict text `:1747-1751` |
| Quote builder with editable line items | no | no | no | no quote component; compare table is read-only `shop-dialog.tsx:447-576` |
| Financing calculator / total interest | no | partial | no | "Cash after is before financing" `shop-dialog.tsx:539-542`; loans in finance desk |
| Order tracker with work-window overlay | no | no | no | contractor desk has quote weeks `contractor-desk.tsx:505-547`, not machine orders |
| Repair bay / replace-vs-repair hint | partial | partial | no | repair verb in catalog `action-catalog.ts:768`; "Yard repair needs an employed worker" `tool-form-overrides.ts:112-114` |
| Auction / relist fee preview | no | partial | no | `AUCTION_KIND` grouping `equipment-desk.tsx:61`; no fee surface |
| Buy action with confirm | partial | partial | no | `buy-machine` `shop-dialog.tsx:544-553`; receipt copy `action-dialog.tsx:1037` |
| Machine dossier condition/wear/lease/ownership | partial | partial | no | `equipment-desk.tsx:1389-1478`; `machine-dossier.ts:118` |
| Dealer relationship / second opinion | no | no | no | `get_advice` generic `action-catalog.ts:848-854`; second-opinion refusal copy `language.ts:154` |
| AI advice/quote/conflict/reasoning | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |
| Empty states | no | partial | no | "No dealer machine matches" `shop-dialog.tsx:443`; "No quote yet" absent |

## Gaps

- No advisor identity. The generic `get_advice` action asks for a "paid advisor for a signal" (`action-catalog.ts:848-854`) with a free-text `source` hint (`action-fields.ts:778-781`); there is no dealer advice card, no accuracy band, no seller-conflict badge at the point of machine choice. The Info desk's "sells what it recommends" flag (`info-desk.tsx:1747-1751`) is on a different screen from the shop.
- No quote builder. The compare table (`shop-dialog.tsx:455-538`) is read-only; options, calibration kit, delivery and fees are not line items that can be added/removed with a live total.
- No financing calculator. The shop explicitly says "Cash after is before financing; NAV impact settles in the engine purchase preview, not on this sheet" (`shop-dialog.tsx:539-542`) — the loan's principal, rate, term and total interest are never shown together.
- No lead-time planning view. `DealerRow` shows "N day lead" (`shop-dialog.tsx:170-172`) but there is no calendar overlaying the work window; a late delivery cannot be warned about before purchase.
- No used-machine condition/hours. The compare table has price and delivery but no condition, hours, warranty or expected repair cost (`shop-dialog.tsx:455-538`); the prompt's human label "Tier 2, used — 1,420 hours" cannot be produced.
- No repair bay or auction tab with costs; `tool-form-overrides.ts:112-114` only distinguishes yard vs dealer repair labour.
- No order receipt with delivery date and loan cost; `action-dialog.tsx:1037` says "The dealer paperwork is done; the machine is on your fleet" with no itemization.
- No empty state for quotes/orders; AI view is tool names only (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **Dealer card in the Shop/Advisors section**: a plain-language advice card ("Usually right, sometimes optimistic about what it sells") with an accuracy band and a seller-conflict badge using icon + text, plus a one-tap "Get a second opinion" link that routes to the Info desk's source catalog (`info-desk.tsx:1690-1783`).
- **Showroom** (reuse `DealerRow`, `shop-dialog.tsx:121-190`): add used condition and hours to the card and to the compare table so "Row-crop combine · Tier 2 · used · 1,420 hours" is a visible label; keep new/used/lease and lead time.
- **Quote builder** (new): machine picker, options and calibration-kit checkboxes with dollar deltas, delivery and auction/relist terms as editable, removable line items; total updates live; keyboard-addable/removable by row.
- **Financing calculator**: down payment (0 to price, step 500), term select, rate "% APR", payment schedule, remaining-balance chart with a table alternative, and total interest called out as a distinct labelled line — never merged into price.
- **Order tracker with work-window overlay**: reuse the weekly quote grid pattern from `contractor-desk.tsx:505-547`; show delivery date against the work window and warn in amber with the contractor alternative if it will be missed.
- **Repair bay / auction tab**: machine health, fault picker by name, repair quote, downtime, repair-vs-replace hint; consignment terms, expected range, fees and net before listing.
- **Order receipt** (reuse `action-dialog.tsx:115`, `:493`): machine, options, total, delivery date, loan payment and total interest, with "Track delivery" and "Done."
- **AI cockpit**: equipment-dealer job card with the advice, quote, conflict badge and purchase reasoning, level 0-1; no dealer mascot.

## Data and server needs

- Publish a dealer-specific advice projection with accuracy band, bias and conflict badge on the same surface as the showroom; today those fields live only in the Info desk (`sensor-plan.ts:260-285`, `info-desk.tsx:1690-1783`).
- Publish used-machine condition and hours on `DealerMachineView` so the compare table can show them (`shop-dialog.tsx:455-538`); ids remain hover titles.
- Publish a quote with editable line items (options, kit, delivery, fees) and a live total; the compare table is read-only today.
- Publish financing terms (principal, rate, term, payment, total interest) to the quote preview; currently the shop disclaims financing (`shop-dialog.tsx:539-542`).
- Publish a delivery date and a work-window spec so the tracker can overlay them; `work-window.ts:58-134` is available but unused here.
- Publish repair quotes, downtime and auction/relist fees before commitment.
- Publish an itemized order receipt with loan cost; current copy is generic (`action-dialog.tsx:1037`).
- Redaction: machine ids only in hover titles, matching the prompt; visible labels use name + tier + condition.

## Accessibility

- Keyboard path: Shop → dealer card → machine picker → quote rows → confirm; focus starts on the machine picker, line items are addable/removable by keyboard, the confirm dialog traps focus and returns it to the quote (`action-dialog.tsx:264`, `:312-314`).
- Quotes are tables with labelled columns and a spoken total; the financing chart has a table alternative; conflict/accuracy badges use icon + text (`info-desk.tsx:1747-1751` is a text model).
- Money shows units and grouped digits; "% APR" is labelled; reserve is a dollar number with a range beside it.
- Reduced motion: no live-counting total during keyboard edits; instant recalculation. At 360 px the showroom cards, quote lines and comparison stack in one column with no horizontal overflow; stepper/checkbox targets 44 px; axe clean with the confirm step open.

## Player mental model and learnability

- **Prerequisites:** a work order needs a machine and machines cost money.
- **Likely misconception:** the dealer's advice is neutral. Every advice card must carry accuracy, seller-conflict badge and a second-opinion link — the Info desk already says "Advisor may profit from this" (`info-desk.tsx:1884-1888`), but it is not on the shop screen.
- **First success:** request advice, build a quote, compare new vs used and see the delivery date against the work window before buying.
- **Teaching order:** advice and conflict → quote building → new vs used → financing → delivery and repair.
- **Safe practice:** the quote builder is editable/removable line by line, so a student can explore configurations before placing an order.

## Usability risks

- **Trusting advice as objective** - prevention: conflict badge and accuracy band on every advice card; recovery: one-tap second opinion to another advisor.
- **Buying a machine that arrives after the work window** - prevention: order tracker overlays the window and warns; recovery: contractor alternative and cancel before delivery.
- **Not seeing the true loan cost** - prevention: payment, term and total interest before commitment; recovery: quote total includes the loan line and recalculates.
- **Surprise auction/relist fees** - prevention: terms in quote and manage dialog; recovery: net proceeds preview before listing.
- **Trust risk — price vs loan payment vs interest merged** - prevention: distinct labelled dollar lines; recovery: receipt restates all three (`shop-dialog.tsx:539-542` is the current anti-pattern to replace).
- **A financing option hidden behind a disabled button** - prevention: locked option says why in text and still offers used/cancel; recovery: reason links to credit standing.

## Emotional experience and pacing

- **Before:** need — a machine is missing and a window is approaching.
- **During:** deliberate comparison, friendly sales pressure and honest badges in tension.
- **After:** justified confidence when the machine arrives in time, or a lesson when the window was missed.
- **Peak and ending:** the new-vs-used comparison resolving into a choice is the peak; a delivered machine bound to work orders is the ending. Remove the feeling that the dealer is a villain or a friend.

## Juice and feedback moments

- **Quote total updates** (level 1): line items add/remove with the total recalculating; reduced motion: instant total; sound: none.
- **Financing preview** (level 1): payment chart and total interest settle as down payment and term change; reduced motion: table only; sound: none.
- **Order delivered** (level 3): the machine appears in the equipment list and binds to work orders; reduced motion: final list entry; sound: engine start, opt-in.
- **Work-window warning** (level 2): the tracker flags a late delivery in amber with the contractor alternative; reduced motion: static flag; sound: none.

## Open questions

- Do students trust the conflict badge, or does it read as flavour text, given it currently lives on a different desk?
- Is the used-machine trade-off (here now, unknown condition) clearer than new-machine lead time?
- Should financing be the default when cash is short, or always an explicit choice?

## Acceptance criteria

- [ ] A student can request advice, build a quote, compare new vs used and see delivery time before buying.
- [ ] The seller conflict is visible on every advice card with a second-opinion path.
- [ ] The loan preview shows payment, term and total interest before commitment, as distinct lines.
- [ ] A delivery that misses the work window is warned about with an alternative.
- [ ] Auction, relist and repair fees are shown before charged; purchases appear in ledger/NAV with the loan as liability.
- [ ] A cancelled or duplicate order never mints money; every irreversible action has a preview and confirmation.
- [ ] No raw tool name, machine id or JSON appears on the showroom; ids live only in hover titles.
- [ ] The order receipt lists machine, total, delivery date and loan cost and stays until dismissed.
- [ ] A locked financing option explains itself in text and keeps used/cancel available.
- [ ] At 360 px the quote has no horizontal overflow and axe is clean with the confirm step open.
- [ ] A test would fail if the conflict badge or the total-interest line disappeared.

## Core dependencies (out of scope)

- The machine catalog, tier lead times, used-machine condition and repair-cost model are catalog/engine truth.
- The advice accuracy/bias draw and conflict representation are engine-owned; the UI presents the band, it does not generate it.
- Equipment-loan pricing and settlement, auction/relist fee rules and scheduler work-order binding are engine/scheduler authorities.
