# Contract and derivatives marketing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk already shows season price position, store-or-sell carry, futures and option positions with margin cover, buyer standing, fee bands, marketing signals and settlement previews, and sign/roll/hedge actions exist; but there is no offer board, no contract book that separates futures, basis and fees or committed versus held units, no option chain, no collections tray and no season reconciliation.

## What the prompt asks for

- Know the board: cash bids, contract offers, pricing variants, report days, buyer standing, open contracts and option positions at a glance.
- Lock price on purpose: sign forward, deferred-pay, HTA, basis or minimum-price contracts with engine-priced terms, a delivery slot and committed units.
- Live with the book: roll or cancel with the fee shown, keep status and notices, and claim force majeure only with evidence.
- Collect what you are owed: deferred-pay receivables, buyer defaults with haircut or delayed collection, appeals with evidence, and Night collection.
- Hedge only what you hold: options with catalog strikes and premiums, margin and engine marks, exercise or expiry, tied to physical grain.
- Plan and forecast: a revisable marketing plan and forecasts whose calibration is visible, never silently becoming prices.
- Know if the edge paid: a season reconciliation of locked prices, shortfalls, defaults, roll fees and hedge results.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Book header: priced/unpriced units, contracts, margin, receivables, standing, next delivery/report | partial | partial | partial | `market-depth.tsx:459-611` marketing signals; `:252-395` buyer board; `:640-758` positions; no priced/unpriced or receivables totals |
| Offer board by buyer and variant with price/basis/floor, fees, slot, capacity | no | partial | partial | No offers surface; `sign_marketing_contract` takes a free `contract_id` (`action-catalog.ts:550-556`); fee bands only `market-depth.tsx:340-357` |
| Contract book: variant, price/basis/floor, slot, status, fees, shortfall risk, verbs | partial | partial | partial | Generic market records (`market-desk.tsx:741-790`); `:797-826` record fields and live status; quick actions `:828-851`; no shortfall or committed-versus-held |
| Option chain with strikes, premiums, expiry | partial | partial | partial | Open options listed with premium, mark and status (`market-depth.tsx:713-754`); `open-option` action exists (`action-catalog.ts:617-623`); no chain |
| Plan sheet with revisions and forecast calibration | partial | partial | partial | Plan status, targets and forecasts with per-forecast error (`market-depth.tsx:459-530`); no revision history; calibration metrics exist engine-side (`marketing-plan.ts:437-465`) |
| Collections tray: receivables, default haircut, appeal, standing | partial | partial | partial | Default markers, blacklisted buyers and appeal evidence readiness (`market-depth.tsx:531-570`); no receivable due dates or tray |
| Sign, price HTA, roll or cancel with a fee preview | partial | yes | partial | `sign-contract` (`action-catalog.ts:550-556`), `contract-options` roll (`:775-781`); HTA pricing and cancellation are engine paths (`marketing-contracts.ts:725`, `:1574-1640`) with no guided verb |
| Hedge with margin, worst case and a linked physical lot | partial | partial | partial | `PositionBook` margin cover and call risk (`market-depth.tsx:640-758`); `FuturesPositionView.marginCents` (`protocol.ts:672-690`); no worst case or lot link |
| Delivery and settlement receipt, settled or estimate | yes | yes | partial | `grain-sale-wizard.tsx:40-120`; `SettlementTicketBoard` (`market-depth.tsx:397-457`); delivery queue `settlement-desk.tsx:362-459` |
| Report-day step with before/after and buyer standing | partial | partial | partial | `MarketEventBoard` (`market-depth.tsx:762-821`); `buyerStanding` in `market-depth.tsx:252-316`; no report-day calendar |
| Season reconciliation of locked prices, shortfalls, defaults, fees and hedges | no | no | no | No marketing reconciliation; `season-recap.ts:139-163` is generic money plus score |

Legend: yes = directly supported by a player-facing surface; partial = the data or a fragment exists but the surface is incomplete; no = absent.

## Gaps

- No offer board. A student cannot see the engine's forward, deferred-pay, HTA, basis or minimum-price offers with their price, floor, fee band, delivery slot and capacity before choosing a `contract_id` in a text field (`action-catalog.ts:550-556`).
- No contract book row that separates futures price, basis and fees, or shows units committed versus held. Market records render generic scalar fields (`market-desk.tsx:797-826`) and the settlement preview only estimates quantity times price (`:811-826`).
- No option chain: only already-open positions are listed (`market-depth.tsx:713-754`); a player cannot compare catalog strikes and premiums before opening one.
- No plan sheet with revision history. Forecasts are listed with a per-row error (`market-depth.tsx:490-530`) but calibration (MAE, RMSE, bias) stays in the engine (`marketing-plan.ts:437-465`).
- No collections tray: receivables due, buyer-default haircuts and appeal status are reduced to string markers (`market-depth.tsx:531-553`).
- Margin is shown per position but not as a Book total, and there is no margin-call deadline line even though the engine carries one (`markets.ts:100-126` and `market-system.ts:1380-1394`).
- No worst-case line or "what this hedge protects" sentence tying a position to a physical lot; `PositionBook` shows entry, mark, unrealized and margin only.
- No shortfall risk on a contract row before the delivery slot, and no buy-back cost.
- No guided verb for HTA pricing, cancellation or force majeure; only sign and roll are covered.
- No report-day before/after summary and no season reconciliation of the marketing book.

## Proposed UX

- **Market desk "Book" header:** priced versus unpriced units, open contracts, margin posted, receivables due, standing chip, next delivery and next report day - all settled values, tabular.
- **Offer board tab:** rows per buyer and variant with engine price, basis or floor, fee band, delivery slot and capacity, plus a one-line "why this variant" and a Compare pin.
- **Contract book tab:** each contract with id, crop, units, variant, futures/basis/floor as separate columns, slot, status, fees, shortfall risk and Roll/Cancel/Inspect verbs. Committed versus held units sit on the same row all season.
- **Option chain tab:** strike ladder with premium, intrinsic and time value, margin, expiry and a "what this hedge protects" sentence tied to a selected lot; open positions sit beneath.
- **Plan sheet tab:** crop, acres, share, monthly sales targets, a revision history list, and a forecast card with calibration once reports close; forecasts are visually separate from engine prices.
- **Collections tray tab:** receivables with due dates, default notices with haircut and standing effect, and appeal status with the evidence needed.
- **Signing flow:** variant -> units and slot -> preview (price or basis or floor, fees, shortfall penalty, margin, worst case) -> confirm. The row locks with a seal chip and terms fold to a summary.
- **Roll/cancel flow:** the engine mark, the fee, the units released and the price improvement side by side; rolling against the improvement is allowed with an explicit confirm.
- **Primary flow:** Book header -> offer board -> sign -> contract row -> delivery -> receivable -> option hedge -> report day -> season reconciliation.

## Data and server needs

- Extend `SalesDeskView` (`protocol.ts:797-820`) with offer rows (buyer, variant, price, basis, floor, fee band, slot, capacity), contract rows (variant, futures, basis, floor, committed, held, shortfall, status) and receivable rows (due day, amount, haircut, appeal status).
- Add option-chain rows from the catalog (strike, premium, intrinsic, time value, margin, expiry) beside `OptionPositionView`.
- Expose calibration metrics (`marketing-plan.ts:437-465`) and plan revisions on `MarketingView` (`protocol.ts:772-777`).
- Add a Book total for margin and the margin-call deadline to the position projection.
- Extend `PreviewResult.details` for sign, price-HTA, roll and cancel with the same keys the settled receipt uses.
- Add guided verbs in `action-catalog.ts` for HTA pricing, cancellation and force majeure beside the existing sign, roll and appeal.
- Keep `redactSeeds`; contract, buyer and position ids must survive redaction.

## Accessibility

- Keyboard path: Market desk -> tab -> contract row -> dialog -> Review -> confirm; `useFocusTrap` covers the action dialog (`action-dialog.tsx:64`).
- No colour-only status: contract status, gain/loss and warnings use an icon plus a word.
- Units everywhere: bu, cents/bu, contracts, $ margin, % and days, with tabular figures.
- The option chain and price history have table views; charts have text summaries.
- Reduced motion turns off ticking prices and count-ups; final marks appear.
- Explain "basis", "HTA", "minimum price", "margin", "intrinsic value" and "force majeure" on first use; basis, futures, options, margin call, hedge and HTA already exist in `glossary.ts:282-325`.

## Player mental model and learnability

- **Prerequisites:** a sale has quantity, price and buyer; a contract is a promise; price can move between signing and delivery.
- **Likely misconception:** that a locked futures price locks the whole sale, or that a hedge guarantees a better outcome. The contract row must separate futures, basis and fees, and the hedge card must show worst case.
- **First success:** signing one forward contract and seeing its units, price and slot in the book.
- **Teaching order:** offer board -> forward contract -> delivery and receivable -> basis and HTA -> option hedge -> roll/cancel -> default and appeal -> plan and forecast.
- **Safe practice:** practice mode; every contract and hedge previewed; a position inspectable before settling; a plan revisable with history.

## Usability risks

- **A variant's price is read as the final net** - prevention: the row labels futures, basis and fees separately and the receipt reconciles; recovery: the delivered settlement ticket.
- **A hedge is assumed to cap losses** - prevention: the position card shows worst case and margin beside the protected lot; recovery: the settled P&L row.
- **A forecast is mistaken for market information** - prevention: forecasts are dated records, visually separate from engine prices, and the copy says they do not move prices; recovery: calibration shows the error.
- **Trust risk: shortfall is discovered at delivery** - prevention: the contract row shows committed versus held units all season; recovery: buy-back cost shown before the deadline.

## Emotional experience and pacing

- **Before:** the planning energy of a marketer - options on the board, a year to protect.
- **During:** focused comparison and the weight of the signature; one jolt at a margin call.
- **After:** satisfaction at a clean settlement; a wince at a roll fee, then a plan.
- **Peak and ending:** the first contract delivered and collected in full is the peak; the season reconciliation is the ending. Remove the feeling of gambling - every position has a purpose and a worst case.

## Juice and feedback moments

- **Contract signed** (level 2): the row locks with a seal chip and the terms fold to a summary; reduced motion: static seal; sound: one paper sound, opt-in.
- **Report-day step** (level 1): prices tick one notch with a neutral tone, never colour alone; reduced motion: static values with arrows; sound: none.
- **Option settled** (level 2): the position closes and the P&L settles into the margin row; reduced motion: final values; sound: a soft ledger click, opt-in.
- **Receivable collected** (level 3): the tray row clears and the cash row updates to its exact value; reduced motion: static cleared row; sound: a quiet coin, opt-in.

## Open questions

- Can a student tell HTA from a forward before the first delivery, or does it need its own lesson?
- Should the hedge card require a linked physical lot, or merely warn when none is linked?
- Is the plan sheet better taught before or after the first contract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A contract row separates futures price, basis, fees and penalty terms and shows committed versus held units.
- [ ] A roll or cancel previews the engine mark, the fee and the units released.
- [ ] An option position shows premium, margin, worst case, expiry and the lot it hedges.
- [ ] A receivable and a buyer default are visible with due date, haircut, appeal path and standing effect.
- [ ] The plan sheet keeps revision history, and a forecast is visibly distinct from an engine price.
- [ ] Every settlement line is marked settled or estimate and matches the ledger.
- [ ] No forecast or caller-supplied price ever appears as settlement truth.

## Core dependencies (out of scope)

- Contract variants, offer prices, basis bounds, floors, fee bands, shortfall penalties and default haircuts are engine authority.
- Option premiums, strikes, intrinsic and time value, margin rates, marks, exercise and expiry are engine rules.
- Receivable creation and Night collection, buyer-default markers and standing restoration are engine state.
- Report-day market steps and plan evaluation are engine processes; forecasts are records, not price inputs.
- Any value the engine does not publish (for example an option's future value) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No offer board. A student cannot see the engine's forward, deferred-pay, HTA, basis or minimum-price offers with their price, floor, fee band, delivery slot and capacity before choosing a `contract_id` in a text field (`action-catalog.ts:550-556`).
  - No contract book row that separates futures price, basis and fees, or shows units committed versus held. Market records render generic scalar fields (`market-desk.tsx:797-826`) and the settlement preview only estimates quantity times price (`:811-826`).
  - No option chain: only already-open positions are listed (`market-depth.tsx:713-754`); a player cannot compare catalog strikes and premiums before opening one.
  - No plan sheet with revision history. Forecasts are listed with a per-row error (`market-depth.tsx:490-530`) but calibration (MAE, RMSE, bias) stays in the engine (`marketing-plan.ts:437-465`).
  - No collections tray: receivables due, buyer-default haircuts and appeal status are reduced to string markers (`market-depth.tsx:531-553`).
  - Margin is shown per position but not as a Book total, and there is no margin-call deadline line even though the engine carries one (`markets.ts:100-126` and `market-system.ts:1380-1394`).
  - No worst-case line or "what this hedge protects" sentence tying a position to a physical lot; `PositionBook` shows entry, mark, unrealized and margin only.
  - No shortfall risk on a contract row before the delivery slot, and no buy-back cost.
  - No guided verb for HTA pricing, cancellation or force majeure; only sign and roll are covered.
  - No report-day before/after summary and no season reconciliation of the marketing book.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
