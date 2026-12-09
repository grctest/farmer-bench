# Forward marketing contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-06-forward-marketing-contract.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Contract tools, contract ids and delivery/payment deadlines exist, but there is no contract book, status timeline, delivery progress bar or default receipt on any screen.

## What the prompt asks for

- A `Money desk` → `Contracts` section with a row per contract: crop, type (`Forward`, `HTA`, `Basis`, `Min price`), buyer, quantity, price/basis, status and next deadline.
- A detail view with a horizontal status timeline, delivery progress bar and `Terms`, `Delivery`, `Payments` tabs.
- A signing wizard that explains the four contract types in one line each and shows a price rise/flat/fall scenario plus the default terms.
- An over-contract warning when contracted quantity exceeds expected harvest, as a warning rather than a block.
- A delivery ticket preview (bushels, grade, deductions, net) with `Why this price?`, and a payment/receivable receipt.
- A default receipt naming the fallback rule, cash difference and reputation effect, with a recovery path.
- Buyer reputation and terms visible when choosing a buyer.
- A `Records > Contracts` table grouped by status with filters and totals.
- An AI cockpit `Contract book` timeline that follows one contract from signing to settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contract row with type/status/deadline | partial | partial | no | `JournalPanel` deadline tab lists `contract_delivery` / `contract_payment` kinds; `RecordsDialog` lists `contract` ids; no Money desk |
| Detail timeline + progress bar | no | no | no | No contract detail component; observation `contracts` slice is unrendered |
| Signing wizard + scenario strip | no | partial | no | `sign_marketing_contract` is a generic Manual tool in `SchemaForm`; `ActionDialog` has no wizard or scenario table |
| Delivery ticket preview | no | partial | no | Delivery tools exist; `PreviewResults` shows code, sections and primitive details only |
| Payment / receivable visibility | partial | partial | no | Contract payment deadline carries `receivableCents` and `get_contract_settlement` chip in `DeadlineList` |
| Default receipt + reputation | no | partial | no | `contracts` observation has `defaultMarkers` / `blacklistedBuyers`; no UI; error text only |
| Over-contract warning | no | no | no | Not computed or surfaced anywhere |
| Records > Contracts | no | partial | no | Flat `RecordsDialog` list, copy id only |
| AI contract book timeline | no | no | partial | `RunDetail` transcript lists tool names |

## Gaps

- `GameScreen` has no Contracts card and `action-catalog.ts` has no contract verbs; all contract work is buried in `More tools` or Manual's tool list.
- `ActionDialog` does not show contract terms, the delivery obligation or the default consequence before `Do it`; the generic confirmation only says how many calls will be submitted.
- `TurnContext` does not project contracts, delivered quantity, receivable, buyer reputation or default markers; only raw observation and flat records are available.
- `JournalPanel` has no progress bar or status timeline, and its deadline tab hides the enabling tool that `DeadlineList` shows.
- Buyer selection in Manual is a plain picker; there is no reputation or terms comparison.

## Proposed UX

- **Contract desk card** (Guided Farm, Money desk): rows with crop, type pill, buyer, quantity, price/basis, progress (`620 / 1,000 bu`), status pill and `Delivery in 6 days`. Row actions `Deliver`, `Schedule`, `Manage`, `Open`.
- **Contract detail dialog**: header summary sentence, a four-step timeline (`signed → delivered → pending payment → settled`), a progress bar with a numeric label, and tabs `Terms`, `Delivery`, `Payments`. `Terms` lists every date and the default rule; `Delivery` lists tickets; `Payments` lists receivables and settled cash with ledger links.
- **Signing wizard** (5 steps): crop/quantity with production estimate → buyer with reputation → type comparison → scenario strip (`price rises/flat/falls`) and default terms → review and sign. The review step shows the over-contract warning inline.
- **Delivery ticket**: lot picker, bushels, grade, moisture/test deductions, net, `Why this price?` drawer; confirm posts inventory out and a receivable.
- **Default receipt** in the journal: what failed, fallback price rule, cash difference, reputation note, next-season warning and `Talk to buyer` / `Appeal` actions.
- **Primary flow**: (1) open a contract row; (2) read the terms and progress; (3) `Deliver now` or `Schedule`; (4) preview the ticket; (5) confirm; (6) watch the status move to `pending payment`; (7) see the payment receipt and settled status.

## Data and server needs

- Add a `marketingContracts` projection to `TurnContext`: id, crop, type, buyer id/name, quantity, delivered, price/basis, status, delivery/payment day and year, receivable, default marker, reputation snapshot and `enablingTool`.
- Expose a delivery-ticket preview (bushels, grade, deductions, net) from the engine rather than recomputing it in the browser.
- Include contract deadlines (already engine-generated) with `enablingTool` and `amountCents` in the Guided journal.
- Expose buyer reputation and terms via the records or a read-only projection.
- Redaction: keep fallback rule and reputation visible; keep seed-based price draw internals hidden.

## Accessibility

- Status is a word plus icon plus colour; the timeline has a text list alternative.
- The progress bar has a numeric label (`620 of 1,000 bu delivered`).
- Wizard focus lands on each step heading; the review step is one action away; `Escape` cancels with a discard confirm.
- Forms put required fields first and collapse advanced terms; every term has a one-sentence tooltip.
- Money and basis carry units and separators; `prefers-reduced-motion` removes card transitions only.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between a forward, an HTA, a basis contract and a minimum-price contract.
- [ ] The signing review always shows the delivery obligation and the default consequence.
- [ ] Delivery progress, receivable and final payment are visible without opening a report.
- [ ] A buyer default is explained, priced and remembered, with a recovery path.
- [ ] A pledged lot is blocked with the reason and release path.
- [ ] The AI cockpit can follow one contract from signing to settlement.

## Core dependencies (out of scope)

- Contract terms, fallback pricing, default and reputation effects are engine-owned; the UI can only present them.
- The delivery ticket and settlement amounts must be exposed by the engine, not recomputed in the browser.
- Cross-year delivery deadlines must be visible for open contracts.
- Force majeure must be an engine decision with a structured result, not a caller label.
- Buyer reputation and terms multipliers need a read-only view the player can understand.
