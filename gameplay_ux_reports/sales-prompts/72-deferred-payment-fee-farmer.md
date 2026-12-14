# Deferred payment and storage fees - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/72-deferred-payment-fee-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine can sign a `deferred_pay` contract, book the receivable at delivery, pay it on the payment day and apply a 50% buyer-default haircut, and the market and settlement desks show buyer standing and receivables in insolvency views, but there is no cash-versus-deferred comparison, no fee breakdown, no receivables ledger, no collection calendar and no buyer-risk warning in the sale flow.

## What the prompt asks for

- A Grain Offers card with cash and deferred columns, a Receivables panel and a Collection calendar.
- An honest offer comparison: cash today versus deferred price minus the storage fee, side by side, with the difference highlighted.
- A fee breakdown: bushels x days x the published rate, with the exact days and total in a plain sentence.
- A real receivable: buyer, amount, due day, standing score and default risk.
- Buyer-risk teaching: a default applies a haircut and the player sees the amount.
- One collection: the receivable becomes cash exactly once on the due day.
- Warnings for a weak buyer, a fee that grows after the term and a due day that is close.
- A default recovery path and a withdrawal path that fails closed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grain Offers card, cash versus deferred | no | partial | no | Sale wizard is cash-only channels (`grain-sale-wizard.tsx:11,31-53`); `sign_marketing_contract` supports `deferred_pay` (`markets.ts:425-625`) |
| Fee breakdown, bushels x days x rate | no | no | no | `deferredPayStorageFeeCents` exists (`calibrated-finance.ts:107-119`) but is called nowhere else |
| Offer comparison with net after fee | no | no | no | No component reads deferred gross, fee or net |
| Receivables ledger with due day and risk | no | partial | no | Recovery tab lists receivables only during insolvency (`settlement-desk.tsx:626-649`, `settlement-plan.ts:139-159`) |
| Collection calendar grouped by buyer | no | no | no | Finance calendar covers loan payments, policy expiry and capital calls only (`finance-plan.ts:697-714`) |
| Buyer standing and default history | partial | partial | no | Buyer board (`market-depth.tsx:252-320`), counterparty panel (`counterparty-panel.tsx:124-297`) |
| Default haircut explained with amount | no | partial | no | Haircut posts at settlement (`marketing-contracts.ts:143-148,845-880`) and appears as a journal line only |
| Deferred term choice at sale | no | partial | no | Schema form only; `paymentDay` must follow delivery (`marketing-contracts.ts:521-530`) |
| AI settlement job view | no | no | no | `AIScreen.tsx` streams logs and a timeline only |

Legend: yes = the flow exists end to end; partial = the data or a control exists but the flow is generic or incomplete; no = nothing surfaces it.

## Gaps

- The deferred path is invisible in the game UI: the sale wizard filters to `sell_spot`, `sell_direct` and `sell_product` (`grain-sale-wizard.tsx:11,35-39`), so a player can only reach `deferred_pay` through the raw tool form.
- There is no offer comparison. The cash quote comes from `estimateSale` (`sale-estimate.ts`), while the deferred gross, fee and net exist only inside the contract engine.
- The storage fee is calibrated at 5 cents per bushel per month (`calibrated-finance.ts:44,107-119`) but no engine path calls it, so no fee line can appear anywhere yet; the function is dead code in the contract flow.
- The receivable is booked at delivery (`marketing-contracts.ts:1260-1300`) and paid in the evening when `paymentDay` arrives (`marketing-contracts.ts:820-880`), but the player sees only a contract record and a generic journal line.
- Buyer default is a hidden marker (`marketing-contracts.ts:150-160,845-880`): the receivable row does not show the risk before the haircut lands, and there is no "see buyer history" recovery.
- `get_contract_settlement` already returns `receivableCents`, fee and settlement lines per contract (`quotes.ts:781-810`), and `get_contract_terms` returns fee bands (`quotes.ts:725-775`), but neither is projected into a game panel.
- Buyer standing appears in the market desk and counterparty panel but not in the sale wizard's deferred decision, where it matters most.
- There is no receivables calendar: the finance calendar is loan/policy/capital-call only (`finance-plan.ts:697-714`), so a due day can pass unnoticed.
- No deferred-payment glossary entry exists (`glossary.ts` term list), and the action catalog has no deferred-sale verb; only the futures-curve entry mentions deferred prices (`action-catalog.ts:609-615`).
- A withdrawn sale has no visible reversal path in the UI even though the engine reconciles contracts.

## Proposed UX

- **Grain Offers card** on the market desk for one selected lot: two columns, "Cash today" and "Deferred: 45 days", with gross price, storage fee, net and the difference as the only highlighted number. The columns are engine values, never typed.
- **Fee breakdown line** under the deferred column: "5,000 bu x 45 days at 5¢/bu/month = $375.00" with the months rounded as the engine rounds and a "no fee after Jan 1" note when it applies.
- **Term chooser**: a payment-day field bounded after the delivery day, showing the resulting due day and month count; invalid values are explained inline, not rejected silently.
- **Buyer risk card** beside the offer: standing score, band, price multiplier, past defaults and a plain sentence - "A default would cost you 50% of this receivable ($9,000)".
- **Accept deferred flow**: compare -> choose term -> preview the net receivable and due day -> confirm -> journal line ("Deferred grain sale: $18,000 gross, storage fee $180, receivable $17,820 due day 320").
- **Receivables panel**: rows with buyer, amount, booked day, due day, status and a risk chip; a summary row totals expected cash.
- **Collection calendar**: due days with expected cash grouped by buyer, and a countdown on the nearest one; clicking a day filters the panel.
- **Collection receipt** on the due day: the receivable row closes and cash posts once, with the amount and the account named. The default variant is quieter, not celebratory: haircut amount, buyer standing change and a "See buyer history" link.
- **Empty state**: "No deferred offers yet. Grain buyers post them after harvest."
- **Manual**: Records > Receivables as a sortable table with the same columns, and the deferred contract form grouped as lot -> quantity -> term -> preview.
- **AI cockpit**: a settlement job view with static rows (offer compared, fee, receivable booked, collection or haircut) labelled `AI`.

## Data and server needs

- Add `GrainOfferView` to `TurnContext`: `lotId`, `outletId`, `cashNetCents`, `deferredGrossCents`, `storageFeeCents`, `deferredNetCents`, `paymentDay`, `dueDay`, `feeRateCentsPerBuMonth`, `paymentAfterJan1`.
- Add `ReceivableView`: `contractId`, `buyer`, `principalCents`, `bookedDay`, `dueDay`, `status`, `riskBand`, `standingScore`, `haircutEstimateCents`.
- Add `CollectionCalendarDay`: `day`, `expectedCents`, `byBuyer: {buyer, cents}[]`.
- Expose the fee through the contract quote: call `deferredPayStorageFeeCents` (`calibrated-finance.ts:107-119`) in the `deferred_pay` preview path and return it from `get_contract_terms` / `get_contract_settlement` (`quotes.ts:725,781`).
- Project buyer standing and default markers (`marketing-contracts.ts:150-160`) into the market desk view beside `BuyerStandingView` (`market-depth.tsx:252`).
- Markets is a dry-run domain (`registry.ts:218-230`), so the deferred preview can use `dry_run` and must label the result an estimate until delivery settles it.
- Keep `sign_marketing_contract` as the only writer (`markets.ts:425`) and all writes on the turn route (`sessions/tools.ts:37`); the UI shows the posted receivable, never computes it.

## Accessibility

- The comparison is a two-column table with a text summary, not a chart alone; the difference is stated in words as well as emphasized.
- Default risk uses text plus an icon ("High risk: 50% haircut on default"), never color alone.
- Money uses currency, thousands separators and tabular figures; dates show both a day number and a human label.
- The fee formula is plain text with units, copyable into the journal.
- Keyboard path: Grain Offers -> offer -> fee details -> term -> accept -> confirm; dialogs trap focus and have a visible cancel.
- Reduced motion: the comparison updates instantly and the collection receipt appears at its final value; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a grain sale can settle now, and that a buyer can owe money later.
- **Likely misconception:** deferred payment is the same price, just later. It is a different net after a storage fee and it carries default risk, so the two columns must show fee and net side by side.
- **First success:** compare cash versus deferred on one lot, accept a short-term deferred offer, and collect the receivable on its due day.
- **Teaching order:** compare the columns -> read the fee breakdown -> accept -> track the receivable -> collect.
- **Safe practice:** the first deferred choice is short-term with a strong buyer, so no default is possible while the concept is learned.

## Usability risks

- **Reading the deferred gross as the amount received** - prevention: the comparison highlights net after fee, not gross; recovery: the fee sentence restates "costs $375.00 for 45 days".
- **Ignoring buyer default risk** - prevention: the buyer risk card shows standing and the haircut in dollars before acceptance; recovery: the default receipt explains the amount and links to the buyer history.
- **Typing a fee or price** - prevention: fee and price fields are read-only and labelled from the engine; recovery: the tooltip says the schedule is fixed.
- **Losing track of the due day** - prevention: the collection calendar groups expected cash by buyer and the nearest due day is chipped on the offers card; recovery: the receivables monitor alerts before the day.
- **Trust risk - treating the booked receivable as cash** - prevention: the ledger shows the receivable as an asset with a risk chip and the cash figure stays unchanged until collection; recovery: the collection receipt reconciles receivable minus haircut = cash posted.

## Emotional experience and pacing

- **Before:** greedy curiosity - a better price for waiting?
- **During:** analytical calm as the fee eats into the deferred premium and the buyer's standing is weighed.
- **After:** satisfaction when the receivable pays; a fair hit if the buyer defaults.
- **Peak and ending:** the day the deferred net beats cash is the peak; the collection posting on the due day is the ending. Remove the feeling that waiting was free.

## Juice and feedback moments

- **Offer comparison** (level 1): the cash and deferred columns update with the difference highlighted as the lot or term changes; reduced motion: same; sound: none.
- **Fee breakdown** (level 1): bushels x days x rate resolve into a total with the plain sentence; reduced motion: same; sound: none.
- **Receivable booked** (level 2): the ledger row appears with its due day and risk chip; reduced motion: final row; sound: none.
- **Collection** (level 2): cash posts once on the due day and the row closes; reduced motion: final cash; sound: register chime, opt-in.
- **Buyer default** (level 1): the receipt is quiet, the haircut is itemized and the row closes; reduced motion: same; sound: none.
- **AI settlement job view** (level 0-1): static rows for the offer, fee, receivable and collection labelled `AI`; reduced motion: same; sound: none.

## Open questions

- Do students understand a receivable as an asset, or does it need a net-worth line?
- How should a buyer default be paced so it teaches without feeling like a cheat?
- Is a per-bushel-per-day fee intuitive, or does a flat storage rate teach better?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare cash versus deferred and understand the fee without JSON or tool names.
- [ ] The fee is itemized (bushels, days, rate) before acceptance.
- [ ] The net receivable, due day and buyer standing are visible at booking.
- [ ] A player-entered fee has no effect, and the UI says the schedule is fixed.
- [ ] The buyer-default haircut is explained with its amount.
- [ ] Collection posts cash exactly once on the due day and is visible in the journal.
- [ ] A withdrawn or rebooked sale fails closed and is explained.
- [ ] The receivables ledger and collection calendar agree.

## Core dependencies (out of scope)

- The storage-fee schedule, default haircut percentage and recovery rate are engine calibration; the calibrated fee function is not yet called by the contract path, so wiring it is engine work first.
- Buyer default markers are an engine/market rule; the UX shows risk only when the state supports it.
- Receivable booking and Night collection are finance-system rules.
- NAV treatment of receivables is a scoring rule.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The deferred path is invisible in the game UI: the sale wizard filters to `sell_spot`, `sell_direct` and `sell_product` (`grain-sale-wizard.tsx:11,35-39`), so a player can only reach `deferred_pay` through the raw tool form.
  - There is no offer comparison. The cash quote comes from `estimateSale` (`sale-estimate.ts`), while the deferred gross, fee and net exist only inside the contract engine.
  - The storage fee is calibrated at 5 cents per bushel per month (`calibrated-finance.ts:44,107-119`) but no engine path calls it, so no fee line can appear anywhere yet; the function is dead code in the contract flow.
  - The receivable is booked at delivery (`marketing-contracts.ts:1260-1300`) and paid in the evening when `paymentDay` arrives (`marketing-contracts.ts:820-880`), but the player sees only a contract record and a generic journal line.
  - Buyer default is a hidden marker (`marketing-contracts.ts:150-160,845-880`): the receivable row does not show the risk before the haircut lands, and there is no "see buyer history" recovery.
  - `get_contract_settlement` already returns `receivableCents`, fee and settlement lines per contract (`quotes.ts:781-810`), and `get_contract_terms` returns fee bands (`quotes.ts:725-775`), but neither is projected into a game panel.
  - Buyer standing appears in the market desk and counterparty panel but not in the sale wizard's deferred decision, where it matters most.
  - There is no receivables calendar: the finance calendar is loan/policy/capital-call only (`finance-plan.ts:697-714`), so a due day can pass unnoticed.
  - No deferred-payment glossary entry exists (`glossary.ts` term list), and the action catalog has no deferred-sale verb; only the futures-curve entry mentions deferred prices (`action-catalog.ts:609-615`).
  - A withdrawn sale has no visible reversal path in the UI even though the engine reconciles contracts.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
