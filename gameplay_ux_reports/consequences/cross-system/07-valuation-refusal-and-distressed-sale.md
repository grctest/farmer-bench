# Valuation, refusal and distressed sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/07-valuation-refusal-and-distressed-sale.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market and Settlement desks show engine quotes, a lot haircut, buyer standing and a reconciled ticket, but refusals arrive only after the attempt, there is no outlet matrix, no stale-quote state, and the distressed-sale basis is never shown to the player.

## What the prompt asks for

- Quote from state: grade, moisture, condition, hold, withdrawal, standing and unit drive the price, not a typed label.
- An itemized net before confirm, repeated on the receipt.
- A legible refusal: the exact code in plain words, the reason and the enabling action.
- No weaker outlet: spot, elevator, direct, specialty, processing, donation and collateral consume the same gate.
- Standing earned through recorded outcomes; a suspended buyer cannot be priced around.
- Distressed sales show the haircut instead of hiding it.
- Once-only settlement under replay.
- Stale quotes cannot settle.
- Surfaces: Market board, sale wizard, ticket drawer, buyer card, refusal card, lien card, Settlement desk; Manual tool groups; brief cockpit evidence.
- Feedback never hides a grade discount, dockage, reputation term, refusal code or distressed haircut; duplicate and unavailable-number honesty.
- Progression from one spot sale with a full ticket to reading net, timing and standing before choosing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Quote from persisted lot state | yes | yes | no | `SaleableLotView` carries grade, moisture, standing and net (`protocol.ts:647`); `lotQuality` explains each factor (`lot-quality.ts:37`) |
| Itemized net before confirm | partial | partial | no | `estimateSale` shows quantity, base, haircut, net, gross (`sale-estimate.ts:11`); no fee or dockage lines |
| Refusal with plain reason and way out | partial | partial | no | `OutcomeBanner` explains the code and offers the enabling tool after the attempt (`outcome-banner.tsx:91`, `outcome-banner.tsx:197`) |
| Same gate at every outlet | no | no | no | Only one channel is open at a time in `GrainSaleWizard` (`grain-sale-wizard.tsx:35`); no shared code set |
| Buyer standing with its cause | partial | no | no | `BuyerBoard` lists band, score and multiplier (`market-depth.tsx:271`); no event that moved it |
| Distressed sale shows the haircut | no | no | no | No distressed surface; the live NAV has no basis field (`protocol.ts:629`), and `navBasis` exists only on evidence views (`protocol.ts:137`, `protocol.ts:292`) |
| Once-only settlement | partial | partial | no | `reconcileTicket` compares net and posted (`ticket-reconcile.ts:47`); no replay guard copy |
| Stale quote marked | partial | no | no | Advice signals mark `stale` (`market-depth.tsx:516`); lot quotes carry only "Quote as of day N" (`lot-quality.ts:228`) |
| Ticket drawer after settlement | partial | partial | no | Settlement desk `Receipt` from `settlement(record)` plus reconciliation (`settlement-desk.tsx:510`); no line-order parity with the preview |
| Lien blocks a sale | partial | no | no | Liens appear in the finance portfolio (`finance-desk.tsx:1173`) but are not coupled to the sale |
| No-quote state instead of zero | partial | no | no | `SaleableLots` prints `ungraded` and zero-ish blanks; no "no quote" state |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- No outlet matrix exists anywhere. `market-depth.tsx:252` `BuyerBoard` can render a per-buyer net comparison, but `market-desk.tsx:700` passes no `lot`, so `buyerComparison` (`lot-quality.ts:321`) never runs on the Market desk.
- Refusals are post-hoc. `language.ts:3` holds about thirty codes and `explainCode` (`language.ts:32`) falls back to de-underscored words for everything else; the elevator, haul and livestock gates publish many more codes than the map covers.
- `GrainSaleWizard` previews with `estimateSale` (`grain-sale-wizard.tsx:39`) and then hands off to the generic action form (`grain-sale-wizard.tsx:51`); the wizard never shows the per-line settlement that `SettlementTicketBoard` (`market-depth.tsx:397`) or `settlementPreview` (`settlement-preview.ts`) can render from real details.
- Stale quotes are not a state on lots: the quote day is a muted line inside "Quality detail" (`lot-quality.ts:228`) and confirm is never disabled because a quote aged.
- The distressed basis is invisible. `forcedLiquidationNav` and `navBasis` exist in the engine (`facade.ts:400`), but `FinanceView` (`protocol.ts:629`) carries only `navCents`, and the HUD prints "NAV $X" with no basis line (`view-model.ts:288`).
- There is no distressed dialog, no closing-window copy, no normal-versus-offered value, and no lien card tied to the blocked sale; the auction check in the Equipment desk lists dependent orders but not pledged assets.
- `desks.sales.auctions`, `culls` and `credentials` are `unknown` slices (`protocol.ts:808`), rendered as generic `EngineSlice` key/value lists (`market-depth.tsx:724`).
- Standing has no history: `buyerStanding` is a snapshot (`protocol.ts:724`) and `defaultMarkers`/`blacklistedBuyers` are plain strings (`market-depth.tsx:552`), with no ticket or event ids.
- The `settlementDetails` prop of `MarketingSignals` (`market-depth.tsx:470`) is never passed by `MarketDesk`, so the ticket board is dead code on that desk.

## Proposed UX

- **Market board (top of Market desk):** a compact lot strip - lot, product, unit, grade, net - with one chip per gate that is currently blocking (hold, PHI, wet, lien, standing). Chips are buttons that open the refusal card. A stale quote is dimmed with "quoted day 214 - refresh".
- **Sale wizard (three steps, always previewed):** 1) lot, with quality summary and any gate chips; 2) outlet, as a matrix - one row per outlet with unit gate, grade applied, hold, net and a status word; 3) ticket, the itemized net with base, grade discount, moisture dockage, handling, freight, reputation term and net, then a single confirm.
- **Ticket drawer:** the same lines in the same order after settlement, plus posted cash and the reconciliation delta. A mismatch shows "preview $X, posted $Y, difference $Z" with the record id.
- **Refusal card:** code in plain words as the headline, the reason sentence, the affected lot/buyer ids, every outlet showing the same refusal, and the one enabling action. Never a red alarm; a calm card with a path.
- **Buyer card:** standing band, score, multiplier, the last three events that moved it (ticket id, default id, appeal id) and next terms. A suspended buyer is greyed on the board with "suspended - no quote".
- **Lien card:** asset, lender, lien amount, release action and the sale it blocks.
- **Distressed dialog:** normal value, offered value, difference, the reason the window is closing, and the NAV basis line ("valued at forced liquidation, not holding"). Confirm is a deliberate second step.
- **Livestock processing card:** grade, slot, commission, head write-down and the booking key shown once.
- **Custom work card:** the completed-order evidence, the key and the settled state.
- **Primary flow:** open the board -> pick a lot with its chips -> compare outlets on net -> read the ticket -> confirm -> watch the cash settle once -> revisit standing and history.
- **Empty state:** "Nothing to sell yet. Harvest, milk or finish an animal and it appears on the board."

## Data and server needs

- Add a per-outlet `outletQuotes` block to `SalesDeskView`: outlet id, label, unit gate, code, plain reason, net cents per unit, stale flag and enabling tool, all read from the engine gates.
- Add `staleAtDay` or `quoteDay` per lot and per outlet quote, with a server-side staleness verdict rather than a UI date comparison.
- Type `auctions`, `culls` and `credentials` (`protocol.ts:808`) with their real fields; keep `disposal` for the waste report.
- Add a distressed-sale projection: normal value, offered value, haircut cents, window end and the NAV basis, sourced from the engine's forced-liquidation path (`facade.ts:400`).
- Add `navBasis` to the live `FinanceView` (`protocol.ts:629`) and to the observation finance block (`observe.ts:2384`).
- Add standing history entries (day, ticket or contract id, delta, resulting band) to `BuyerStandingView` (`protocol.ts:724`).
- Add lien state to the machine/asset projection and to the lot gate so a pledged asset is refused before the sale.
- Keep `redactSeeds` (`observation.ts:69`); standing, gate codes and prices must survive redaction.

## Accessibility

- Keyboard path: Market board -> lot -> outlet -> ticket -> confirm, with focus returning to the lot row after a refusal.
- Refusal, hold, standing and stale states are icon plus text, never colour alone; the stale chip says "stale" in words.
- Money is dollars and cents with tabular figures; every deduction carries its unit (per bu, per head, flat).
- Reduced motion: the ticket appears with final lines instead of counting; the cash value changes in place.
- Plain words for basis, dockage, standing, lien and distressed with first-use glossary tooltips (`glossary.ts:281`, `glossary.ts:332`).

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a price and a buyer, and quality changes what is paid.
- **Likely misconception:** "The highest posted price is the best sale." The outlet matrix must show that grade, moisture, fees, basis and timing decide the net.
- **First success:** one sale where the receipt matches the previewed net to the cent.
- **Teaching order:** spot ticket -> grade discount -> refusal -> standing -> processing -> lien -> distressed sale.
- **Safe practice:** practice mode; every sale is previewed and contracts can be inspected before signing.

## Usability risks

- **A stale quote settles a sale** - prevention: the quote is stamped and confirm is disabled when stale; recovery: refresh from the board and the ticket shows the new day.
- **Fees are discovered after the sale** - prevention: the ticket itemizes every line before confirm; recovery: the receipt keeps the same line order and reconciles the delta.
- **A refusal is read as a bug** - prevention: the refusal card states the rule, the affected ids and the way out; recovery: the journal keeps the code in plain language and links the enabling tool.
- **Trust risk: the settled net differs from the preview** - prevention: preview and receipt share one basis and one line order; recovery: the difference is shown as a delta with the record id, never silently replaced.

## Emotional experience and pacing

- **Before:** anticipation and a little calculation as the lot strip shows a price with a chip beside it.
- **During:** focus while comparing outlets and reading the ticket.
- **After:** satisfaction when the net is understood; sober acceptance when it is lower than hoped.
- **Peak and ending:** the peak is the first fully understood sale; the ending is the season total on the Settlement desk. Remove the feeling of being tricked by the buyer.

## Juice and feedback moments

- **Ticket settles** (level 2): the net counts to its final value and each line settles in order; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Refusal lands** (level 2): the card appears with the code and the way out, calm rather than red-alarm; reduced motion: static card; sound: one low note, opt-in.
- **Distressed sale** (level 3, milestone): the haircut line appears and the net settles slowly; reduced motion: final numbers; sound: none or a quiet, serious tone, opt-in.
- **Standing moves** (level 2): the buyer card settles on its new terms; reduced motion: static value; sound: one muted stamp, opt-in.

## Open questions

- How many price signals can a beginner read before the board becomes noise - three chips, five, or only the blocking ones?
- Should the ticket be the primary teaching surface, or the outlet matrix?
- Is a distressed sale better taught as a dialog or as a visible closing window on the board?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The ticket itemizes every fee and discount before confirm and after settlement, in the same order.
- [ ] Every outlet consumes the same grade, hold, withdrawal, safety and standing truth, and the matrix shows it.
- [ ] A refusal names its code in plain words and the enabling action.
- [ ] A distressed sale shows the normal value, the offered value, the difference and the valuation basis.
- [ ] Replaying a ticket or auction cannot double-post cash or double-remove a head.
- [ ] Buyer standing changes only through recorded outcomes, shown on the buyer card.
- [ ] A stale quote is marked and cannot settle until refreshed.

## Core dependencies (out of scope)

- Prices, basis, grade discount tables and elevator fees are engine and catalog truth.
- Standing, reputation multipliers and suspension rules are engine models.
- Processor capacity, auction fees and lien rules are engine systems.
- Settlement, NAV and ticket idempotency are engine postings; the UI displays and reconciles them.
- The forced-liquidation valuation basis is engine scoring truth; the UI only labels it.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No outlet matrix exists anywhere. `market-depth.tsx:252` `BuyerBoard` can render a per-buyer net comparison, but `market-desk.tsx:700` passes no `lot`, so `buyerComparison` (`lot-quality.ts:321`) never runs on the Market desk.
  - Refusals are post-hoc. `language.ts:3` holds about thirty codes and `explainCode` (`language.ts:32`) falls back to de-underscored words for everything else; the elevator, haul and livestock gates publish many more codes than the map covers.
  - `GrainSaleWizard` previews with `estimateSale` (`grain-sale-wizard.tsx:39`) and then hands off to the generic action form (`grain-sale-wizard.tsx:51`); the wizard never shows the per-line settlement that `SettlementTicketBoard` (`market-depth.tsx:397`) or `settlementPreview` (`settlement-preview.ts`) can render from real details.
  - Stale quotes are not a state on lots: the quote day is a muted line inside "Quality detail" (`lot-quality.ts:228`) and confirm is never disabled because a quote aged.
  - The distressed basis is invisible. `forcedLiquidationNav` and `navBasis` exist in the engine (`facade.ts:400`), but `FinanceView` (`protocol.ts:629`) carries only `navCents`, and the HUD prints "NAV $X" with no basis line (`view-model.ts:288`).
  - There is no distressed dialog, no closing-window copy, no normal-versus-offered value, and no lien card tied to the blocked sale; the auction check in the Equipment desk lists dependent orders but not pledged assets.
  - `desks.sales.auctions`, `culls` and `credentials` are `unknown` slices (`protocol.ts:808`), rendered as generic `EngineSlice` key/value lists (`market-depth.tsx:724`).
  - Standing has no history: `buyerStanding` is a snapshot (`protocol.ts:724`) and `defaultMarkers`/`blacklistedBuyers` are plain strings (`market-depth.tsx:552`), with no ticket or event ids.
  - The `settlementDetails` prop of `MarketingSignals` (`market-depth.tsx:470`) is never passed by `MarketDesk`, so the ticket board is dead code on that desk.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
