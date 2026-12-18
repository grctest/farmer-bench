# Storage, drying and sale-grade chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — strong on sale legibility, weak on drying and the single-gate guarantee.** The postharvest sale surface is genuinely good: `estimateSale` itemizes grade rate, moisture discount and dockage into a `SettlementTicket` with a price ladder (`src/_astro/src/game/sale-estimate.ts:36-145`; `src/_astro/src/components/game/grain-sale-wizard.tsx:124-163`), `grainSaleGate` runs a shared moisture/sample-grade gate rendered by `SaleGateBanner` with named remedies (`src/_astro/src/game/sale-estimate.ts:189-287`; `src/_astro/src/components/game/sale-gate-banner.tsx:40-141`), and `lotQuality`/`buyerComparison` give the market desk a persisted-grade view across buyers (`src/_astro/src/game/lot-quality.ts:39-370`; `src/_astro/src/components/game/market-depth.tsx:117`, `:416-546`). Storage publishes structure status and a lot passport (`src/_astro/src/components/game/storage-desk.tsx:88-143`, `:163-230`; `src/_astro/src/game/lot-quality.ts:370-1046`). Missing: a drying dialog with bounded target moisture, fuel/time/cost and one-pass limit; a mixing preview at commit; a single "source: stored lot" badge shared verbatim by every outlet; and a visible bug card when two outlets disagree. `reconcileTicket` exists but is not rendered as a sale receipt check.

## What the prompt asks for

- Legible chain: harvest moisture → bin → aeration/drying → persisted grade → every sale outlet.
- One truth per lot: moisture, temperature, grade and value from the lot, not a buyer's optimistic label.
- Honest bin mixing: adding wet to dry spreads moisture; preview the blend before commit.
- Charge drying fuel and time once, with bounded moisture reduction and a cost preview.
- Gate a heating/unsafe lot at spot, elevator and contract with the same message and fix.
- Reconcile the lot with NAV once through decay and drying costs.
- Loop: notice → assess → choose → confirm → see → sell → repeat without double charging.
- Storage hub with bin cards, lot detail, drying dialog, mixing preview, shared grade badge, itemized ticket, empty state.
- Failure copy for heating lot, bin full, no fuel, unreachable target, unit mismatch, stale label.
- Accessibility: numbers with words, grade badges text+icon+colour, ticket tables with captions, focus-trapped dialogs, 360 px, 44 px, axe-clean.
- AI cockpit: dry/sell calls with lot state before/after, relabel attempt visible as a refusal.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin fill / risk / temperature status | yes | yes | partial | `structureStatus` with Healthy/Watch/Heating/Failed and a named reason (`src/_astro/src/components/game/storage-desk.tsx:88-143`); lot table with moisture/risk (`:814-892`) |
| Lot passport (moisture, grade, value, flags) | yes | yes | no | `storageLotPassport` rendered as a disclosure (`src/_astro/src/game/lot-quality.ts:370-562`; `src/_astro/src/components/game/storage-desk.tsx:163-230`) |
| Storage hints / drying guidance text | partial | yes | no | `storageGuidance` gives a "Drying:" sentence and risks (`src/_astro/src/game/lot-quality.ts:1046-1061`; `src/_astro/src/components/game/storage-desk.tsx:338-346`) |
| Drying dialog with fuel/time/cost + bounded target | no | no | no | No drying dialog component; only generic guidance text and a `dryerBinCount` badge (`src/_astro/src/components/game/storage-desk.tsx:578`, `:641`) |
| Mixing preview before commit | partial | partial | no | `mixingWarning` exists and is used in `market-depth.tsx:205`, `:319` and `haul-settle-wizard.tsx:56`, but no weighted-moisture preview in a storage commit dialog (`src/_astro/src/game/lot-quality.ts:264-276`) |
| Persisted grade badge | partial | partial | no | `lotQuality` renders a grade view in market depth (`src/_astro/src/components/game/market-depth.tsx:117`); no explicit "source: stored lot" badge tied to the bin |
| Same grade/moisture across spot, elevator, contract | partial | partial | no | `buyerComparison` prices one lot across standing buyers (`src/_astro/src/components/game/market-depth.tsx:416-546`); no cross-outlet consistency check or bug card |
| Heating lot blocked with same reason | partial | yes | partial | `grainSaleGate` publishes a moisture/sample-grade gate with remedies (`src/_astro/src/game/sale-estimate.ts:189-287`); rendered by `SaleGateBanner` in `grain-sale-wizard.tsx:165-169` — not proven identical on every outlet |
| Itemized settlement ticket | yes | yes | no | `estimateSale` rows + `SettlementTicket` price ladder (`src/_astro/src/components/game/grain-sale-wizard.tsx:124-158`); settled `ticketWaterfall`/`ticketCheck` in the action dialog (`src/_astro/src/components/game/action-dialog.tsx:1138-1141`) |
| Ticket reconciled to posted amount | no | no | no | `reconcileTicket` computes net vs posted and `matches` (`src/_astro/src/game/ticket-reconcile.ts:42-66`) but no component renders it |
| NAV counted once with drying cost | partial | no | no | Settings "Dryers / bins" badge only (`src/_astro/src/components/game/storage-desk.tsx:641`); no drying-cost NAV line |
| Receipt stays on the dialog | partial | partial | no | Generic `ReceiptStage`/`ToolReceipt` (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `:984-1012`); no drying-specific "Do another" |

## Gaps

- No drying dialog: there is no bounded target-moisture input, one-pass limit note, fuel/time/cost readout or settled drying receipt. The "Drying:" text is guidance, not a commit surface (`src/_astro/src/components/game/storage-desk.tsx:338-346`).
- No blended-moisture preview at commit: `mixingWarning` is a warning string only (`src/_astro/src/game/lot-quality.ts:264-276`), used in market/haul contexts, not a weighted blend shown before moving a wet lot into a dry bin.
- No single persisted-grade badge shared verbatim by spot, elevator and contract screens: `estimateSale` reads grade from the saleable-lot view per outlet (`src/_astro/src/game/sale-estimate.ts:42-52`), and no "source: stored lot" label is rendered.
- No consistency guarantee: if two outlets disagree, there is no visible bug card — the player must notice by selling twice.
- `reconcileTicket` is dead UI-wise: the check exists as a pure function but no component shows net vs posted and the difference (`src/_astro/src/game/ticket-reconcile.ts:42-66`).
- Missing temperature is handled only as absence in hints, not as an explicit "no reading" with an aeration suggestion (`src/_astro/src/components/game/storage-desk.tsx:251-276`).
- The drying estimate vs settled cost is not labelled at commit because there is no commit surface; `receiptLinesFromDetails` can mark estimate-keyed lines but is not wired to a drying call (`src/_astro/src/game/settlement-preview.ts:37-52`).

## Proposed UX

Reuse the **Storage desk**, the **grain sale wizard** and **market depth**, the shared **SaleGateBanner**, the shared **action dialog** for drying/mixing/sale, the **Inventory** lot list and the **AI cockpit** timeline. No new desk.

- **Storage hub:** keep bin cards with fill %, crop, average moisture, temperature trend, grade, risk chip and estimated value (`src/_astro/src/components/game/storage-desk.tsx:88-143`). Add a total stored value header.
- **Lot detail:** crop, quantity, moisture %, test weight, grade, days stored, temperature history and a plain risk explanation; a missing temperature reads "no reading" with an aeration suggestion, not 0.
- **Drying dialog:** current → target moisture input with unit chip `%`, bounded between achievable minimum and current moisture, defaulted to the safe-storage value; live fuel, time, cost and projected grade, with a "one pass removes at most X points" note and a second-pass cost. Use `PreviewPanel` and label fuel/cost "(estimate)" (`src/_astro/src/game/settlement-preview.ts:37-52`). Charge once; the receipt shows the settled charge.
- **Mixing preview:** resident lots, incoming lot, weighted resulting moisture and value effect before commit; cancel leaves both lots untouched. Reuse `mixingWarning` as the risk sentence (`src/_astro/src/game/lot-quality.ts:264-276`).
- **Shared grade badge:** one component rendering "Grade 2 · 18.2% moisture · source: stored lot" on spot, elevator, contract and the ticket, with a tooltip explaining the grade. If two outlets publish different values, show a visible bug card naming both — never require a second sale to discover it.
- **Sale screen:** persisted grade, dockage and net estimate before the sell button is enabled, with an "if you dried first, estimated net $X" comparison and `SaleGateBanner` (`src/_astro/src/components/game/grain-sale-wizard.tsx:124-169`).
- **Settlement ticket:** itemize gross, moisture dockage, grade discount, handling, freight and net with a caption and tabular totals; render `reconcileTicket`'s net vs posted as a check line (`src/_astro/src/game/ticket-reconcile.ts:42-66`).
- **Receipt:** drying and sale receipts stay on their dialog with the journal line and "Do another" (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **AI cockpit:** trace dry/sell calls with lot state before and after; a relabel attempt is visible as a refusal (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project a bounded drying contract: current/target moisture, achievable minimum, fuel and time per point, one-pass limit, cost estimate and a once-only charge guard.
- Project a weighted mixing result before commit, or at minimum the resident lot moistures and quantities so the client can show the blend without inventing a rule.
- Project the persisted grade, moisture and "source: stored lot" marker on every saleable-lot view, plus a published basis string.
- Project cross-outlet grade/price-basis fields so a disagreement can be surfaced as a bug card rather than discovered by selling.
- Project posted amount and a reconciliation result into the settlement receipt.
- Redaction/privacy: lot ids are farm assets; use crop + bin names on visible surfaces and keep ids in disclosures. Buyer names are counterparties, not personal operator data.

## Accessibility

- Moisture, temperature and grade pair numbers with words ("18.2%, too wet"); grade badges are text + icon + colour (`src/_astro/src/components/game/storage-desk.tsx:35-51`).
- Tickets are tables with captions; totals bold and tabular. Temperature charts have text summaries.
- Dialogs trap focus and return it; the sale receipt is announced (`src/_astro/src/components/game/action-dialog.tsx:166`, `:264-275`).
- Keyboard path reaches bin grid, lot table, drying dialog and settlement ticket in order; Escape closes the drying dialog with a discard guard and returns focus to the lot card.
- At 360 px the ticket columns stack without horizontal overflow and every control is a 44 px target; axe-clean on the storage hub and sale screen, with each grade badge's accessible name matching visible text (`"Grade 2, 18.2% moisture"`).
- Reduced motion disables bin-fill animations while percentages remain (`src/_astro/src/styles/global.css:216`).

## Player mental model and learnability

- **Prerequisites:** the student knows a harvested lot has moisture and grade and that buyers discount on both.
- **Likely misconception:** an optimistic buyer label can improve the lot. The shared badge must say "source: stored lot".
- **First success:** dry one wet lot, watch the grade badge improve, and sell at the same badge on two outlets.
- **Teaching order:** moisture → bin risk → drying → grade badge → outlet consistency.
- **Safe practice:** the drying dialog previews fuel, time, cost and the bounded reduction before anything is charged.

## Usability risks

- **Selling a heating lot at another outlet after a refusal** — prevention: same gate/remedy via shared `SaleGateBanner` (`src/_astro/src/components/game/sale-gate-banner.tsx:40-141`); recovery: aerate or dry from the block itself.
- **Mixing a wet lot into a dry bin blind** — prevention: weighted blend preview; recovery: cancel and keep both lots untouched.
- **Expecting one pass to hit any target** — prevention: one-pass limit note with second-pass cost; recovery: choose an achievable target.
- **Trust risk — an outlet's optimistic price.** Prevention: shared persisted-grade badge and ticket; recovery: visible bug card if outlets disagree.
- **Missing temperature read as safe.** Prevention: "no reading" as unknown, not a cool 0; recovery: aeration suggested until a reading exists.
- **Drying estimate shown as settled cost** — prevention: preview labels fuel/cost "(estimate)"; recovery: receipt shows the settled charge and difference.

## Emotional experience and pacing

- **Before:** urgency after a wet harvest.
- **During:** careful management with mild tension while watching bin temperature.
- **After:** relief at a good grade; honesty, not shame, at a discount.
- **Peak and ending:** the improved-grade ticket is the peak; NAV reconciliation is the ending.
- **Feeling to remove:** being cheated by one outlet or surprised by a drying charge.

## Juice and feedback moments

- **Drying run** (level 2): moisture gauge falls to target and fuel cost posts; reduced motion: instant values; sound: dryer hum, opt-in.
- **Grade badge update** (level 2): badge flips once and everywhere at the same time; reduced motion: instant text change; sound: none.
- **Heating alert** (level 1): bin card turns amber with the quarantine sentence; reduced motion: same; sound: none.
- **Settlement** (level 3): ticket lines itemize down to net; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Is one shared grade badge enough to convince a student that outlets agree?
- How much decay per night is fair before storage feels punishing?
- Should mixing be a tutorial step, or discovered only when it goes wrong?

## Acceptance criteria

- [ ] A student can dry a wet lot and sell it at the improved grade without JSON or a tool name.
- [ ] Every sale outlet shows the same persisted grade and moisture; a heating lot is blocked everywhere with the same reason and fix.
- [ ] Drying previews fuel, time and cost and charges once; mixing previews blended moisture before commit.
- [ ] A sample/low-grade lot cannot be relabelled; the ticket itemizes how net was reached.
- [ ] Lot value, drying cost and NAV reconcile and survive the year boundary.
- [ ] No tool name, JSON or internal lot id appears; the lot is named by crop and bin.
- [ ] Target moisture is bounded, unit-labelled and defaulted with the one-pass limit shown before confirm.
- [ ] The same persisted grade and moisture appear on every outlet and in the ticket; estimates are labelled.
- [ ] Drying and sale receipts stay on their dialog with the ledger line visible there.
- [ ] At 360 px there is no overflow, targets are 44 px, axe is clean, and a test names the single-gate and no-double-charge behaviour.

## Core dependencies (out of scope)

- Moisture movement, drying limits, decay cadence, grade rules, discounts, bin capacity and NAV valuation are engine-owned; the UI reads and displays them (`src/_astro/src/game/sale-estimate.ts:146-287`, `src/_astro/src/game/lot-quality.ts:1046-1061`).
- Harvest moisture comes from harvest, dryer fuel from inventory, buyer prices from the market.
- Warehouse receipts and lien state are shared with the lender system; the UI shows a blocked sale and its release path.
- A guided drying commit and a published cross-outlet consistency field — neither exists in the current frontend; `reconcileTicket` is implemented but unrendered.
