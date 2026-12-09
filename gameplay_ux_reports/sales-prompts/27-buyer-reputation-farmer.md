# Buyer reputation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/27-buyer-reputation-farmer.md` against the current FarmBench dashboard.

## Verdict

**Not supported.** Reputation and blacklist data exist in the engine and one read tool can print them in Manual, but there is no buyer directory, buyer card, reputation line on a sale or receivable view anywhere.

## What the prompt asks for

- A buyer directory and buyer cards in the Market, with a reputation badge (Platinum/Gold/Standard/Watch/Blacklisted), on-time rate, average payment days and terms offered.
- A sortable directory by reputation, terms, distance and blacklist status, where a blacklisted buyer shows the date and reason.
- A receivable card on default: amount due, buyer, due date and expected payout with the haircut.
- A sale preview with headline price, a separate reputation-adjustment line and net.
- Actions to inspect a buyer, sell, sign a contract, record a default and filter buyers.
- Warnings that a prior defaulter may pay late or short, that a blacklisted buyer gets no new offers, and that a better headline can be a worse net.
- A learning recap of who paid late versus who defaulted and what it cost.
- A path forward after a default: other buyers, the appeal flow, a cleaner next season.
- An AI cockpit view of the buyer choice, the reputation read and the default that followed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer directory and cards | no | no | no | No Market component exists in `src/_astro/src`; `reputation` is in `SKIP_KEYS` of `src/_elysia/app/src/sessions/records.ts` |
| Reputation badge, on-time rate, payment days, terms | no | partial | no | `get_market_standing` is a specialist tool whose text result lands in the last-turn card; `sales.buyerStanding` (`score`, `band`, `priceMultiplier`, `enablingTool`) exists in `src/farmbench/engine/observe.ts` but is unrendered |
| Receivable card with default and haircut | no | no | no | `sales.contracts.defaultMarkers`/`blacklistedBuyers` exist in `observe.ts`; no receipt or receivable UI |
| Sale preview reputation line and net | no | partial | no | `PreviewResults` shows code and primitive details only; engine applies standing (`buyerStandingMultiplier` on `saleableLots`) invisibly |
| Blacklist marker with date and reason | no | no | no | `blacklistedBuyers` is a string list in raw observation; no date or reason surfaced |
| Record default / filter buyers | no | partial | no | `appeal_contract_default` is a generic tool form; no directory to filter |
| Journal/inbox link to buyer and receivable | no | no | no | `JournalPanel` inbox entries are text only |

## Gaps

- There is no buyer entity in the UI at all: no directory, card, badge or banner in `src/_astro/src`.
- `records.ts` deliberately skips `market` and `reputation`, so buyers never appear even in Records.
- The sale flow applies a reputation multiplier without showing the adjustment line, so the player cannot compare a better headline against a worse net.
- Default markers and blacklisted buyers exist only as raw strings in `observation`.
- No receivable surface exists; contract payments show only as journal deadline amounts (`journal-panel.tsx` deadlines tab).

## Proposed UX

- **Buyer directory** (Guided Farm, Market group, plus `Records > Buyers`): a sortable table with name, band badge, `on-time 92%`, `avg 4 days`, terms and blacklist status. Summary line: `6 buyers - 1 blacklisted`.
- **Buyer card** (drawer): band with plain meaning (`Standard - pays on time, standard terms`), payment history, terms offered, and a blacklist banner with date and reason when applicable.
- **Sale preview**: headline price, `Reputation adjustment -2% (-$0.10/bu)` and net, with a warning when the best headline is not the best net.
- **Receivables card** (Guided Farm, Money group): rows for amount due, buyer, due date and expected payout; a default banner adds `Recovered 70% - $1,400 haircut, paid 12 days late` and a `Record default` action.
- **Learning recap** after a default: `Hansen Grain paid 4 days late but in full; Riverton defaulted and cost you $1,400.`
- **Primary flow**: Market -> buyer -> inspect -> sale/contract preview -> confirm -> settlement or default -> receivable -> appeal or choose another buyer.

## Data and server needs

- Add a `buyers` projection to `TurnContext`: counterparty id, name, band, score, price multiplier, terms, on-time rate, average payment days, blacklist flag/date/reason, `enablingTool`.
- Project `sales.buyerStanding` and `sales.contracts` (`defaultMarkers`, `blacklistedBuyers`, `appealEvidenceReady`, `settlementReceiptsCents`) from `observe.ts`.
- Expose receivables (contract id, buyer, amount, due day, expected payout, haircut, delay) and link them to settlement records.
- Include the reputation adjustment line in the sale quote/preview payload and in `InboxEntryView.details`.
- Stop skipping `reputation` in `records.ts`, or add a dedicated directory feed.

## Accessibility

- Reputation bands use text and icons, not colour alone.
- Payment days and amounts are tabular figures with units.
- The directory has a plain-language summary (`3 buyers, 1 blacklisted`).
- Keyboard path: Market -> buyer -> Inspect -> Sell.
- Reduced motion disables badge animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every buyer card shows a reputation score or band and a plain-language meaning.
- [ ] The sale preview shows the reputation adjustment as a separate line.
- [ ] A buyer default reduces or delays the collection, and the player sees both effects.
- [ ] A defaulted buyer gains a blacklist marker and disappears from new offers.
- [ ] Terms differences between buyers are comparable side by side.

## Core dependencies (out of scope)

- Reputation score math, band cutoffs, price and terms multipliers and default recovery rates are engine calibration.
- Which buyers exist and their baseline terms are catalog truth.
- Default probability and payment timing are marketing-contract rules.
