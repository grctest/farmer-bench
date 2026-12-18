# Contract and derivatives marketer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the book is readable and most verbs exist, but the board and hedging surface are thin.** The contract book already lists forward/basis/HTA/min-price contracts with buyer, status, delivery slot, price and basis, delivered/remaining units, HTA-priced state, shortfall, receivable, settlement and moisture/capacity limits (`src/_astro/src/components/game/contract-book.tsx:123-223`), and the catalog ships sign, roll, option open/settle, appeal and forecast actions (`src/_astro/src/game/action-catalog.ts:794-799`, `874-881`, `1171-1182`, `846`). What is missing is the marketing *desk*: no offer board with per-variant engine prices and "why this variant", no option-chain strike picker with premium/margin/worst-case, no force-majeure path, and no plan sheet with dated forecasts and visible calibration. The book tells you what you signed; it does not yet let you plan and defend the sale.

## What the prompt asks for

- A Market desk Book header: open contracts, priced/unpriced units, margin, receivables, standing, next delivery and report day.
- An offer board of engine offers by buyer and variant (forward, deferred-pay, HTA, basis, minimum price) with fee band, slot, capacity and "why this variant".
- Sign, price an HTA, roll and cancel with engine terms, fee, units committed, worst case and a known delivery slot; force majeure only with evidence.
- Collections: deferred-pay receivables, buyer defaults with haircut, appeals with evidence and Night collection.
- Options tied to physical grain: catalog strikes and premiums, margin, engine marks, exercise/expiry and worst case.
- A plan sheet with revision history and dated forecasts showing calibration (MAE/RMSE/bias), visually separate from engine prices.
- Season reconciliation of locked prices, shortfalls, defaults, roll fees and hedge results; gates identical at every outlet.
- In-dialog receipt for sign/price/roll/cancel/settle with fee/premium, margin held/released and "Do another".
- Pickers for contract, crop, slot and strike; bounded units against unpriced holdings; signed price, basis and fees never conflated.
- Keyboard contract row → dialog → confirm, no colour-only gain/loss, table views for the chain, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form, a flat fact or a raw slice; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contract book with variants | yes | yes | no | Tabs and rows `src/_astro/src/components/game/contract-book.tsx:29-30`, `123-223`; empty line `247`. |
| Book header (units, margin, receivables, standing, delivery) | partial | partial | no | Market desk counts `src/_astro/src/components/game/market-desk.tsx:960`; contract fields `contract-book.tsx:163-221`; no single header. |
| Offer board with engine prices per variant | no | partial | no | "No live quote per forward/HTA variant" `src/_astro/src/components/game/contract-book.tsx:115-116`; signing action exists `action-catalog.ts:794-799`. |
| Sign a contract | partial | partial | no | `sign_marketing_contract` `src/_astro/src/game/action-catalog.ts:794-799`; generic form. |
| Price an HTA / cancel / force majeure | no | partial | no | HTA-priced shown `contract-book.tsx:183-186`; no pricing/force-majeure action in client catalog; roll `action-catalog.ts:1178-1182` handles roll/cancel. |
| Price, basis and fees separated on the row | partial | partial | no | Price + basis, shortfall, receivable, settlement, moisture/capacity rows `contract-book.tsx:178-221`; fees not itemised. |
| Roll previews mark, fee and units released | partial | partial | no | `roll_forward_contract` `src/_astro/src/game/action-catalog.ts:1178-1182`; generic preview only. |
| Option chain with strikes, premium, margin, worst case | partial | partial | no | `open_option`/`settle_option` `action-catalog.ts:874-881`; "Positions / options" count `market-desk.tsx:960`; no strike chain. |
| Receivables and buyer-default appeal | partial | partial | no | Receivables tab `contract-book.tsx:30`, receivable row `303-305`; `appeal_contract_default` `action-catalog.ts:1171-1175`. |
| Plan sheet with revision history | no | no | no | No plan-sheet component; `submit_forecast` `action-catalog.ts:846` has no dated calibration view. |
| Forecast calibration (MAE/RMSE/bias) | no | no | no | Teaching curves in `src/_astro/src/game/market-teach.ts:6-69` are seasonality/carry guidance, not forecast scoring. |
| Market teaching / store-or-sell | partial | partial | no | `seasonalBand`, `curveShape`, `storeOrSell` `src/_astro/src/game/market-teach.ts:222`, `252`, `326`. |
| Delivery / settlement ticket | partial | partial | no | `settle_specialty_contract` `action-catalog.ts:781-784`; settlement receipts `src/_astro/src/components/game/settlement-desk.tsx:412-413`. |
| In-dialog receipt with "Do another" | partial | partial | no | Shared receipt `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no contract-specific receipt. |
| AI job view (contracts, positions, collections, codes) | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / table view / 360 px | partial | partial | n/a | Native rows and `tabular-nums`; row id in `font-mono` `contract-book.tsx:147`. |

## Gaps

- **No offer board.** The book explicitly says the engine does not publish a live quote per variant (`contract-book.tsx:115-116`); the prompt's "read the offer, choose the variant, sign" opening beat has no surface.
- **No option chain.** `open_option`/`settle_option` exist (`action-catalog.ts:874-881`) but there is no strike/premium/margin/worst-case table, and no visual tie between a position and a physical lot.
- **No HTA pricing or force-majeure action.** HTA state is a yes/no row (`contract-book.tsx:183-186`); neither a pricing dialog nor an evidence-backed force-majeure request exists in the client catalog.
- **Fees are not itemised.** The row shows price, basis, shortfall, receivable and settlement (`contract-book.tsx:178-221`) but not the fee waterfall the receipt is meant to reconcile.
- **No plan sheet or calibration.** `submit_forecast` exists (`action-catalog.ts:846`) but there is no dated record list, revision history or MAE/RMSE/bias display; the market-teach module (`market-teach.ts:6-69`) is teaching content, not your own forecast scored against outcomes.
- **Stale/absent quote handling.** No "no quote — stale" state exists; a missing quote is simply an empty row, which a player could read as zero.
- **IDs on a player surface.** Contract id renders in `font-mono` (`contract-book.tsx:147`).

## Proposed UX

Reuse the Market desk, Contract book, Grain sale wizard, Settlement desk and inbox; add an **offer board** and an **option strip** as tabs inside the existing Market desk shell.

- **Book header:** priced vs unpriced units, open contracts, margin posted, receivables due, standing chip, next delivery and next report day — worded chips, tabular numbers.
- **Offer board (new tab):** rows per buyer and variant with engine price, basis or floor, fee band, delivery slot and capacity; "why this variant" one-liners; a stale or absent bid reads "no quote — stale", never 0, and cannot settle. Reuse `sign_marketing_contract` for the signature.
- **Contract book:** keep the existing rows (`contract-book.tsx:123-223`) but add an itemised fee/shortfall block and a "units committed vs held" line; roll/cancel previews show engine mark, fee and units released before confirm; HTA pricing and force-majeure get their own verbs when engine-supported, otherwise an honest "not available" reason.
- **Option strip:** a strike table with premium, intrinsic/time value, margin, expiry and a one-sentence "what this hedge protects" tied to a physical lot; a "worst case" row is always visible. Open/settle reuse the existing actions (`action-catalog.ts:874-881`).
- **Collections tray:** keep receivables and default/appeal (`contract-book.tsx:303-305`; `action-catalog.ts:1171-1175`) but show due date, haircut, standing effect and appeal status in one row; Night collection shown as a dated posting.
- **Plan sheet (new tab):** dated forecasts as your own records, visually separate from engine prices, with revision history and calibration (MAE/RMSE/bias) once reports close; absent calibration reads "not yet calibrated".
- **Receipt:** reuse the shared receipt (`action-dialog.tsx:492-506`, `1129`) with contract/position state, fee/premium, margin held/released and journal line, "Do another".
- **Season reconciliation:** append locked prices, shortfalls, defaults, roll fees and hedge results to the recap.
- **Mode fit:** Guided Farm at juice 2 (contract delivered/collected at 3); Manual at level 1; AI cockpit at 0–1 with a trace row of contract/position call, report-day effect and rejection code.

## Data and server needs

- Publish per-variant engine offers with fee band, slot, capacity and a stale marker, plus a "why this variant" fact.
- Publish HTA pricing, force-majeure and fee waterfall as engine state; unsupported verbs stay unavailable with a reason.
- Publish option strikes, premiums, intrinsic/time value, margin, marks and a minimum worst-case value tied to a lot.
- Publish dated forecast records and calibration once reports close; forecasts are records, never price inputs.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects seeds; prices, contracts and buyer names survive redaction.

## Accessibility

Keyboard path: Market desk → contract row → dialog → confirm; focus trapped and restored (`action-dialog.tsx:166`); option strikes reachable by arrows. No colour-only status: contract status, gain/loss and warnings use icon plus word. Units bu, cents/bu, $/bu, contracts, $ margin with tabular figures; option chain and price history have table views and text summaries. Reduced motion stops price ticking and count-ups; final marks appear (`global.css:216`; `juice.ts:11-34`). At 360 px book rows, option chain and plan sheet go one column with no overflow, row verbs and strikes are 44 px targets; axe-clean on the book and sign dialog, with contract rows named by their visible terms.

## Player mental model and learnability

- **Prerequisites:** a sale has quantity, price and buyer; a contract is a promise; price can move between signing and delivery.
- **Likely misconception:** a locked futures price locks the whole sale, or a hedge guarantees a better outcome. Separate futures, basis and fees on the row; show worst case on the hedge card.
- **First success:** signing one forward contract and seeing units, price and slot in the book.
- **Teaching order:** offer board → forward → delivery/receivable → basis/HTA → option hedge → roll/cancel → default/appeal → plan/forecast.
- **Safe practice:** practice mode; every contract and hedge previewed; positions inspectable before settling; plans revisable with history.

## Usability risks

- **A variant's price read as final net** - prevention: row labels futures, basis and fees separately; recovery: delivered settlement ticket reconciles.
- **A hedge assumed to cap losses** - prevention: position card shows worst case and margin; recovery: settled P&L row.
- **A forecast mistaken for market information** - prevention: dated records visually separate from engine prices, copy says they do not move prices; recovery: calibration shows your error.
- **Shortfall discovered at delivery** - prevention: committed vs held shown all season; recovery: buy-back cost before the deadline.
- **Estimate dressed as settled price** - prevention: "(estimate)" and dotted underline on non-engine numbers; recovery: settlement ticket reconciles.
- **Strike/slot disabled with no reason** - prevention: keep in picker with "premium exceeds margin available"; recovery: margin row links to deposit or smaller quantity.

## Emotional experience and pacing

- **Before:** planning energy — options on the board, a year to protect.
- **During:** focused comparison and the weight of the signature; a jolt at a margin call.
- **After:** satisfaction at a clean settlement; a wince at a roll fee, then a plan.
- **Peak and ending:** first contract delivered and collected in full is the peak; season reconciliation is the ending. Remove the feeling of gambling: every position has a purpose and a worst case.

## Juice and feedback moments

- **Contract signed** (level 2): row locks with a seal chip, terms fold to a summary; reduced motion: static seal; sound: paper sound, opt-in.
- **Report-day step** (level 1): prices tick one notch with a neutral tone, never colour alone; reduced motion: static values with arrows; sound: none.
- **Option settled** (level 2): position closes, P&L settles into margin row; reduced motion: final values; sound: soft ledger click, opt-in.
- **Receivable collected** (level 3): tray row clears and cash updates; reduced motion: static cleared row; sound: quiet coin, opt-in.

## Open questions

- Can a student tell HTA from a forward before first delivery, when the current book only shows an "HTA priced" yes/no?
- Should a hedge require a linked physical lot, or merely warn when none is linked, given no chain exists today?
- Should the plan sheet be taught before or after the first contract — and what does calibration mean to a first-time player?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] A contract row separates futures, basis, fees and penalty terms with committed vs held units.
- [ ] Roll/cancel previews engine mark, fee and units released.
- [ ] An option position shows premium, margin, worst case, expiry and the lot it hedges.
- [ ] Receivables and defaults show due date, haircut, appeal path and standing effect.
- [ ] The plan sheet keeps revision history; forecasts are visibly distinct from engine prices.
- [ ] Every settlement line is marked settled or estimate and matches the ledger; no forecast becomes settlement truth.
- [ ] No raw tool name, engine id or JSON on offer board/book/chain; entities are named.
- [ ] Price, basis, units and strike fields are bounded, unit-labelled and defaulted; units cannot exceed unpriced holdings.
- [ ] Current position sits next to every choice; estimates are visually distinct.
- [ ] Signing ends in an in-dialog receipt; a test names it: signed units leave the unpriced pool and the fee appears in settlement lines.

## Core dependencies (out of scope)

- Contract variants, offer prices, basis bounds, floor, fee bands, shortfall penalties and default haircuts are engine authority.
- Option premiums, strikes, intrinsic/time value, margin rates, marks, exercise and expiry are engine rules.
- Receivable creation, Night collection, buyer-default markers and standing restoration are engine state.
- Report-day market steps and plan evaluation are engine processes; forecasts are records, not price inputs.
- Values the engine does not publish keep an honest unavailable state instead of a UI estimate.
