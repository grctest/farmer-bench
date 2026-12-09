# Deferred payment and storage fees - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/72-deferred-payment-fee-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - deferred-pay marketing contracts, storage fees and receivables exist in the engine and can be created through `sign_marketing_contract`, but the dashboard has no cash-vs-deferred comparison, fee breakdown, receivables ledger or collection calendar.

## What the prompt asks for

- A Grain Offers card with cash and deferred columns side by side.
- An offer comparison: gross price, storage fee, net price and the difference highlighted for "Cash today" versus "Deferred: 45 days".
- A fee breakdown: bushels, days, rate per bushel-day and total, with a sentence such as "Storing 5,000 bu for 45 days costs $180.00".
- A receivables ledger: buyer, amount, booked day, due day, status and a risk chip.
- A collection calendar grouped by buyer with expected cash on each due day.
- A buyer risk card: standing score, band, past defaults and a warning when the buyer is weak.
- A default haircut explained with its amount, and collection posted exactly once on the due day.
- A fixed-fee statement: a player-entered fee has no effect.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare cash vs deferred | no | no | no | `get_market_offers` read tool; no projection |
| See fee breakdown | no | no | no | Fee schedule in `src/farmbench/engine/calibrated-finance.ts:107`; not shown |
| Accept a deferred sale | partial | partial | no | `sign_marketing_contract` with `deferred_pay` (`markets.ts:406`); generic form |
| View receivables | no | no | no | `get_contract_terms` / `get_contract_settlement` read tools; records list ids only |
| Collection calendar | no | no | no | No calendar component |
| Buyer standing / risk | no | no | no | `get_market_standing` read tool only |
| Default haircut explanation | partial | partial | no | Engine handles it; journal shows an envelope |
| Single collection | partial | partial | no | Engine books the receivable; the UI shows only a cash delta |

## Gaps

- `action-catalog.ts` has no marketing-contract verb; `sign_marketing_contract`, `get_contract_terms` and `get_contract_settlement` are hidden in "More tools".
- `TurnContext` (`protocol.ts:647`) has no offers, fee schedule, receivables, due days or buyer standing.
- The generic form gives no comparison and no itemized fee before acceptance; a student cannot see why deferred is better or worse.
- There is no receivables ledger or collection calendar, so the player cannot track what is owed or when.
- Buyer default risk is invisible until the haircut happens, and the journal explains it only as a code.

## Proposed UX

- **Grain Offers card**: two columns, "Cash today" and "Deferred: 45 days", with gross, storage fee, net and the difference highlighted.
- **Fee breakdown expander**: bushels x days x rate = total, with the plain sentence and the fixed-schedule note.
- **Accept dialog**: lot, quantity, term, net receivable, due day and buyer standing; a typed fee field is read-only with "The fee is set by the published schedule".
- **Receivables ledger**: rows with buyer, amount, booked day, due day, status and a risk chip; filter by status.
- **Collection calendar**: due days with expected cash grouped by buyer, plus a total.
- **Buyer risk card**: standing score, band, default history and "A default would cost you about $X" in plain words.
- **Default state**: the receivable row turns to "Defaulted - 20% haircut applied (-$X)" with a link to buyer history.
- **Primary flow**: offer -> compare -> fee details -> accept -> receivable booked -> track due day -> collect -> reconcile.

## Data and server needs

- Add `GrainOfferView`: `outletId`, `buyerName`, `lotId`, `quantityBu`, `unit`, `cashPriceCentsPerBu`, `deferredPriceCentsPerBu`, `storageFeeCents`, `deferredNetCents`, `paymentDay`, `buyerStanding`.
- Add `ReceivableView`: `id`, `buyerId`, `amountCents`, `bookedDay`, `dueDay`, `status`, `riskBand`, `defaultHaircutPct`.
- Add `FeeScheduleView`: `rateCentsPerBuPerDay`, `maxDays`, `fixed`.
- Return the accept `PreviewResult.details` with gross, fee, net, due day and risk; the markets domain supports dry run.
- Project `get_market_offers`, `get_contract_terms` and receivables into `TurnContext`; keep writes on the turn route.

## Accessibility

- The comparison is a two-column table with a text summary, not a chart alone.
- Danger (default risk) uses text and icon, not colour alone.
- Money uses tabular figures with currency and thousands separators; dates are shown as day numbers and human labels.
- Keyboard path: Grain Offers -> offer -> fee details -> accept -> confirm.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The fee is itemized (bushels, days, rate) before acceptance.
- [ ] Net receivable, due day and buyer standing are visible at booking.
- [ ] A player-entered fee has no effect and the UI says the schedule is fixed.
- [ ] The buyer-default haircut is explained with its amount.
- [ ] Collection posts cash exactly once on the due day and is visible in the journal.

## Core dependencies (out of scope)

- The storage-fee schedule, default haircut percentage and recovery rate are engine calibration.
- Buyer default markers are an engine/market rule; the UX shows risk only when the state supports it.
- Receivable booking and Night collection are finance-system rules.
- NAV treatment of receivables is a scoring rule.
