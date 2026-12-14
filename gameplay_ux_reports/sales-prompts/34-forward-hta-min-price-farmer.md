# Forward, HTA and minimum-price contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/34-forward-hta-min-price-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has all four contract variants, HTA pricing, a moisture gate, shortfall buybacks and a published fee-band menu, but the dashboard shows contracts only as record ids in lists: there is no offer board, no variant comparison, no delivery-gate screen and no contract card.

## What the prompt asks for

- An offer board with the four variants - locked, HTA (basis/spot), basis spread and minimum price (floor) - each with a one-line plain-language formula.
- A compare drawer with a hypothetical market-move slider showing each variant's payout and fee.
- A signing flow that discloses fees up front and repeats them on the receipt.
- A moisture gate that is fair and visible: the reading versus the threshold, with dry-first, deliver-at-repriced-rate or cancel.
- A shortfall that is real: remaining quantity on the card and a buyback payable the player must plan for.
- A contract card with variant badge, delivered/remaining, pricing type, fee paid and status.
- A settlement receipt with price basis, variant, fee, shortfall line and net.
- A portfolio view across buyers.
- A refusal of any caller-supplied contract price.
- An AI cockpit view of the model's variant choice, fee lines, delivery outcome and shortfall postings.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four variants with formulas before signing | no | partial | no | `sign_marketing_contract` is a quick action (`action-catalog.ts:550-556`); the engine accepts `forward`, `deferred_pay`, `hta`, `basis`, `min_price` (`marketing-contracts.ts:434`); no formula text is shown |
| Offer board by buyer and crop | no | no | no | No forward-offer projection; `get_contract_terms` returns open contracts, spot, offer and fee bands as tool prose (`quotes.ts:722-776`) |
| Compare drawer with market-move slider | no | no | no | No component; no scenario data is projected |
| Fee disclosure at signing | partial | partial | no | Fee bands are rendered as bare rows in Marketing signals (`market-depth.tsx:562-569`) from `contracts.feeBands` (`observe-views.ts:1479-1482`); not tied to the variant being signed |
| Contract card with variant and remaining | no | partial | no | Contracts appear as ids in the market record list (`market-desk.tsx:736-780`) and the Settlement desk list (`settlement-desk.tsx:457`, fields at 508); `ContractTermsView` carries no per-contract data (`protocol.ts:779-788`) |
| Moisture gate with a fix path | no | partial | no | Engine excuses or penalizes wet deliveries (`marketing-contracts.ts:1185-1249`); the only player-facing drying offer is in the haul estimate (`haul-plan.ts:64-68`) |
| Shortfall buyback visible | no | partial | no | Engine posts the buyback payable (`marketing-contracts.ts:1307-1350`) with a receipt builder (`118-133`); the UI shows it only in inbox text/details |
| Settlement receipt with variant lines | no | partial | no | Action preview renders ticket, waterfall and a lines-do-not-add-up check (`action-dialog.tsx:264-310`, `settlement-preview.ts:148-190`); `get_contract_settlement` is not surfaced as a receipt panel |
| Contract portfolio across buyers | no | partial | no | Records list and Settlement desk contracts tab only; no grouping or totals |
| Caller price refused | n/a | yes | n/a | The engine rejects invalid terms and never takes a caller price (`marketing-contracts.ts:434-444`); `price_hta` locks the engine reference price (`722-810`) |
| AI variant choice and outcomes | no | no | partial | `AIScreen.tsx` logs and decision-trace list tool calls and errors (`decision-trace-panel.tsx:107-158`); variant and fee lines are not summarized |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- No forward offer board or compare surface exists in `src/_astro/src`; the four variants are indistinguishable in the UI because the form is generated from the tool schema.
- `TurnContext` has no contract book. `sales.contracts` is five aggregate fields (`protocol.ts:779-788`, `observation.ts:393-411`), so a contract card cannot show variant, delivered/remaining, pricing type or fee paid.
- `get_contract_terms` already computes spot, offer, fee bands and force-majeure claim status per contract (`quotes.ts:744-753`), but it is only reachable through the generic tool form.
- The moisture decision is invisible before the call. Lot moisture exists on `SaleableLotView` (`protocol.ts:659-661`), and the drying dock is computed (`observe-views.ts:895-933`), but no contract flow shows the gate or the dry-first cost.
- Shortfall is discovered after the window closes: the card has no remaining quantity and the buyback appears as an inbox line.
- Fee bands are shown once, unlabeled by variant, and never beside the signing confirm or the receipt.
- The settlement receipt is a preview-only object in the action dialog; the settled result lives in the inbox `details` blob (`InboxEntryViewView`, `protocol.ts:1179-1189`).
- The AI cockpit does not summarize which variant was chosen or how it paid out.

## Proposed UX

- **Forward offers card (Market desk).** Rows per buyer and crop with four variant chips: `Locked - price today`, `HTA - futures now, basis at delivery`, `Basis - price later, basis fixed`, `Min price - a floor for a fee`. Each chip carries the current quote and the fee band.
- **Compare drawer.** A slider `If the market moves -20% .. +20%` with a four-row payout table (variant, payout, fee, net) and a text summary (`At -10%, HTA beats Locked by $0.11/bu before the fee`). It is headed `Hypothetical - nothing is signed`.
- **Sign dialog.** Variant, quantity, delivery window, the fee line, the shortfall penalty line and `You are obligated to deliver this quantity`. A `Contract price: set by the market` line is read-only.
- **Contract card.** One per contract in a portfolio panel: variant badge, `620 / 1,000 bu delivered`, pricing type, fee paid, shortfall warning, next deadline and status. It links to the detail and the next action.
- **Delivery gate dialog.** `Moisture 16.8% - limit 14.5%`, with `Dry first ($180, 2 days)`, `Deliver at the repriced rate (net $4.71/bu)` and `Cancel`, each showing the resulting price before confirm.
- **Settlement receipt.** Price basis, variant, quantity priced, fee, shortfall buyback, net, and `Posted to cash / receivable`, with each line attributed.
- **Portfolio summary.** Delivered, remaining and open value across buyers, grouped by variant.
- **Primary flow:** offers -> compare -> sign -> contract card -> deliver -> moisture gate -> settle -> receipt -> portfolio.

## Data and server needs

- Add a `contractBook` projection to `TurnContext`: contract id, buyer, crop, variant, quantity, delivered, remaining, price/basis, fee paid, pricing status, delivery window, shortfallCents, receivableCents, status, `enablingTool`.
- Expose forward offers (buyer, crop, variants, quote, fee band) as structured data, likely from the same engine function that feeds `get_contract_terms` (`quotes.ts:722-776`).
- Project lot moisture and the gate outcome, with the drying cost, into the delivery preview.
- Return structured settlement lines from delivery and `get_contract_settlement` into `InboxEntryView.details` with stable keys (`marketing-contracts.ts:92-133`).
- Add `enablingTool` and the contract id to contract deadlines in the journal and inbox.
- Redaction: keep premium basis points and fee calibration hidden; show the applied price, the fee and the formula result.

## Accessibility

- Variant chips use text labels plus a stable icon per variant, never colour alone.
- Prices and fees are tabular with units; the compare table has a text summary and a table view.
- Moisture is a number with the threshold beside it and the unit (`%`).
- Keyboard path: Market > Forward > offer > Compare > Sign > Deliver > Settle.
- Reduced motion disables the contract-stamp and compare-slider transitions; values update instantly.
- Mode labels stay visible: `Guided Farm` on the offers, `Manual` + `Human` on the signing form, `AI` on the cockpit contract trace, `Practice, unranked` on a sandbox contract.

## Player mental model and learnability

- **Prerequisites:** the student knows grain can be sold later and that prices move both ways.
- **Likely misconception:** a forward contract always pays more. Each variant trades certainty, upside and protection cost differently, and the compare drawer exists to make that trade visible.
- **First success:** compare locked versus HTA on a small quantity, sign one, deliver conforming grain and read the settled price against the variant formula.
- **Teaching order:** locked -> HTA -> the compare drawer -> fees -> the moisture gate -> shortfall buyback -> minimum-price protection.
- **Safe practice:** only locked and HTA at first with a guided compare; the compare drawer is a hypothetical slider that signs nothing, and a sandbox contract can be settled without rank.

## Usability risks

- **Signing without seeing the fee** - prevention: fee on the offer chip and repeated in the signing confirm; recovery: the settlement receipt lists it again with the same label.
- **Delivering wet grain and expecting the contract price** - prevention: the gate dialog shows the reading against the limit before delivery; recovery: `Dry first` with its cost, or `Deliver at the repriced rate` with the resulting net.
- **Discovering a shortfall after the window closes** - prevention: remaining quantity and a shortfall warning on the contract card; recovery: the buyback amount is posted with a `source grain elsewhere` option beside it.
- **Trust risk: reading compare outcomes as promises** - prevention: the drawer is labelled `Hypothetical estimate` and repeats that fees are estimates; recovery: the receipt shows the variant's realized outcome line by line.
- **Confusing the contract formula with the settled price** - prevention: the receipt labels `Contract terms` and `Settled` separately; recovery: every deduction is attributed.

## Emotional experience and pacing

- **Before:** strategic ambition - "play the price game."
- **During:** a satisfying tension between certainty and upside while comparing.
- **After:** clarity when the settlement matches the formula; a fair lesson when the market punishes the choice.
- **Peak and ending:** signing is the peak; the settlement receipt with the realized outcome is the ending. Remove regret without understanding: every line is attributed.

## Juice and feedback moments

- **Compare slider** (level 1): the market-move slider shifts all four payouts at once with the numbers live; reduced motion: a table of values updates; sound: none.
- **Contract stamp** (level 2): the variant badge stamps onto the new contract card; reduced motion: badge swap; sound: a stamp, opt-in.
- **Delivery gate** (level 1): the moisture reading lands against the threshold with the three options beside it; reduced motion: same; sound: none.
- **Settlement receipt** (level 2; level 3 at the first settlement of each variant): basis, fee and shortfall lines reveal down to net and end exactly on the settled value; reduced motion: the full receipt at once; sound: none.

## Open questions

- Are four variants teachable at once, or should min-price unlock after two settlement cycles?
- Does the shortfall buyback read as fair when it is first encountered?
- Is a floor's cost clearer as a fee or as capped upside in the compare?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four variants are visible with a plain-language formula before signing.
- [ ] Fees for the chosen variant are disclosed at signing and on the receipt.
- [ ] The compare view shows outcomes if the market rises and if it falls.
- [ ] A moisture-failing delivery is repriced or rejected at the gate, with a fix option.
- [ ] A shortfall posts a real buyback payable and is visible on the contract and receipt.
- [ ] The final settled price matches the signed variant's formula.
- [ ] The player cannot set a contract price.

## Core dependencies (out of scope)

- Premium basis points, minimum-price fees, shortfall penalties and moisture gates are calibrated finance values.
- Futures/spot price paths and basis formation come from the market system.
- Which variants a buyer offers is catalog truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No forward offer board or compare surface exists in `src/_astro/src`; the four variants are indistinguishable in the UI because the form is generated from the tool schema.
  - `TurnContext` has no contract book. `sales.contracts` is five aggregate fields (`protocol.ts:779-788`, `observation.ts:393-411`), so a contract card cannot show variant, delivered/remaining, pricing type or fee paid. - likely addressed - verify (matches delivered: contract book)
  - `get_contract_terms` already computes spot, offer, fee bands and force-majeure claim status per contract (`quotes.ts:744-753`), but it is only reachable through the generic tool form.
  - The moisture decision is invisible before the call. Lot moisture exists on `SaleableLotView` (`protocol.ts:659-661`), and the drying dock is computed (`observe-views.ts:895-933`), but no contract flow shows the gate or the dry-first cost.
  - Shortfall is discovered after the window closes: the card has no remaining quantity and the buyback appears as an inbox line.
  - Fee bands are shown once, unlabeled by variant, and never beside the signing confirm or the receipt.
  - The settlement receipt is a preview-only object in the action dialog; the settled result lives in the inbox `details` blob (`InboxEntryViewView`, `protocol.ts:1179-1189`). - likely addressed - verify (matches delivered: settlement receipt)
  - The AI cockpit does not summarize which variant was chosen or how it paid out.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
