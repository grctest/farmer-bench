# Forward marketing contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-06-forward-marketing-contract.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - forward contracts can be signed, delivered against, rolled and appealed, and their delivery/payment deadlines reach the journal, but there is no contract detail timeline, no signing review with default terms, no delivery progress bar and no per-contract payment or default receipt.

## What the prompt asks for

- A contract understandable in one card: what was promised, to whom, at what price, by when.
- Plain-language difference between firm price, basis, HTA and minimum-price types.
- Locking now compared honestly against waiting, with upside and downside.
- Delivery and payment visible: progress, tickets, pending payment, settled cash.
- Default as a real but recoverable consequence remembered in reputation, not a silent wipe.
- Contract rows with status pill and days-to-deadline, a contract desk chore group, and Inbox/Deadline events.
- Signing wizard with production estimate, buyer reputation, type comparison, scenario strip and a review.
- Over-contract warning at 115% of expected harvest.
- Delivery ticket with deductions and a `Why this price?` drawer, payment receipt, default receipt.
- Records > Contracts grouped by status with filters and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contract row with status and deadline chip | partial | partial | no | Contracts are generic records (`records.ts` aliases `contracts` to `contract`) and appear in the Market/Settlement record lists (`market-desk.tsx:736-780`, `settlement-desk.tsx:450-490`); no deadline chip on the row |
| Plain-language terms and type | partial | partial | no | Raw fields render through `Facts` (`market-desk.tsx:75-97`); glossary defines HTA, basis and futures (`glossary.ts:281-321`) but no forward-type comparison exists in context |
| Signing review with worst case and default terms | no | no | no | `sign_marketing_contract` is a generic schema form with a dry-run Review (`markets.ts:425`, `action-dialog.tsx:133-151`); no scenario strip, no default line, no production estimate |
| Lock-now vs wait comparison | no | no | no | No UI compares the contract price to the forward curve or break-even; `StoreOrSellCard` is a separate storage heuristic (`market-desk.tsx:337-433`) |
| Delivery progress | partial | partial | no | Settlement desk prints `X delivered / Y remaining` from record fields (`settlement-desk.tsx:110-120`) and lists delivery bookings (`settlement-desk.tsx:386-430`); no per-contract progress bar |
| Delivery ticket with deductions | partial | partial | no | `SettlementTicketBoard` groups base, adjustments, fees and net (`market-depth.tsx:397-457`); it is fed by preview details, not a contract-specific ticket preview |
| Payment pending and settled cash | partial | partial | no | `contract:payment` deadline carries `receivableCents` and `get_contract_settlement` (`observe-alerts.ts:560-575`); `MarketingSignals` shows total settlement receipts (`market-depth.tsx:544-551`); no per-contract payment card |
| Default explained and remembered | partial | partial | no | `MarketingSignals` lists default markers and blacklisted buyers (`market-depth.tsx:552-560`); `appeal_contract_default` is curated (`action-catalog.ts:766-771`); no default receipt or next-season terms |
| Force majeure | no | no | no | No player-facing force-majeure contract action; the engine has `state.forceMajeure` only for compliance (`compliance.ts:452-456`) |
| Roll or extend | partial | partial | no | `roll_forward_contract` is curated as "Roll a contract" (`action-catalog.ts:773-778`, `advanced-systems.ts:1310`); fees and new terms are not previewed as a before/after |
| AI-cockpit contract book | no | no | no | No contract timeline beside the farm; decision trace is on the run page only (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- No contract detail: `MarketingSignals` aggregates receipts, defaults and fees (`market-depth.tsx:544-575`) but there is no per-contract status timeline, delivery progress bar or Terms/Delivery/Payments tabs.
- The signing form is generic: required inputs first, optional under `More options`, and a dry-run preview of raw engine details (`action-dialog.tsx:187-198`, `249-357`). It never states the delivery obligation or the default consequence before signature.
- No over-contract warning at 115% of expected harvest; production estimates exist on field records but are not compared with contracted quantity anywhere.
- `contract:delivery` and `contract:payment` deadlines appear only as text lines with the enabling tool appended (`finance-desk.tsx:73-81`, `journal-panel.tsx:364-388`); the payment deadline's receivable is never shown as a card with an expected date.
- Default is a marker string in a list (`market-depth.tsx:557-560`); there is no fallback price, cash difference, reputation note or next-season warning, and the appeal path is detached from the marker.
- No force-majeure request surface at all, so the prompt's `Manage` row has no counterpart in the game.
- The contract type list (forward, HTA, basis, min price) is supported by `sign_marketing_contract` (`markets.ts:425-434`) but not explained or differentiated in the UI.
- No delivery progress bar, no empty state, no `Records > Contracts` grouping by status, and no AI-cockpit contract book.

## Proposed UX

- **Money desk > Contracts section** and a **Contract desk chore group** when a delivery window is open. Each row: crop glyph, type pill (`Forward`, `HTA`, `Basis`, `Min price`), buyer, quantity, price or basis, status pill (`Open`, `Partly delivered`, `Pending payment`, `Settled`, `Defaulted`) and a `Nd to delivery` chip.
- **Contract detail sheet:** a horizontal status timeline with dates, a delivery progress bar labelled `620 of 1,000 bu delivered`, and `Terms` / `Delivery` / `Payments` tabs. Terms shows the locked price, the type in one sentence, and the default rule in plain words.
- **Signing wizard:** crop and quantity with the production estimate, buyer with reputation band, type comparison (one line each), then a scenario strip (`price rises`, `flat`, `falls`) and a review that always shows the delivery obligation, the fallback price rule and the force-majeure limits before `Sign`.
- **Over-contract warning:** a frank amber card, not a block: "You have contracted 115% of your expected harvest. If production is short you may have to buy grain to deliver."
- **Delivery ticket preview:** buyer, lot, bushels, grade, moisture/test deductions, price, net and a `Why this price?` drawer.
- **Payment card:** `Pending payment - $4,600 expected day 42` with a link to the receivable; on settlement, a `Paid` receipt with the cash line.
- **Default receipt:** what failed, the named fallback rule ("80% of the market"), the cash difference, the reputation effect and the next-season warning, plus an `Appeal` button that carries the contract id.
- **Empty state:** "No forward contracts. Locking a price can protect your margin, but you must deliver. See how contracts work."

## Data and server needs

- `ContractTermsView` (`protocol.ts:780-787`) needs per-contract rows: type, buyer, quantity, delivered quantity, locked price or basis, status, delivery day, payment day, receivable, default marker and fallback price.
- Expose the fallback price rule and reputation delta as structured details on default, and carry the contract id into `appeal_contract_default`.
- Surface `contract:delivery` / `contract:payment` on the Deadline tab with `amountCents` and an enabling action that opens the contract, not a raw tool name (`observe-alerts.ts:545-575`).
- Provide a read-only delivery-ticket preview for a chosen lot and contract so the wizard is not client-side arithmetic.
- Add a force-majeure decision tool or mark it explicitly out of scope; the UI cannot invent it.
- Project the contract lifecycle into the run transcript for the AI cockpit.

## Accessibility

- Status is a word plus an icon plus colour; the timeline has a text-list alternative.
- The progress bar has a numeric label; numbers carry units and separators; basis is explained with an example.
- The wizard groups required fields first, collapses advanced terms, and reaches Review in one action.
- Keyboard path through the wizard with focus on the step heading; reduced motion removes card transitions but keeps state changes readable.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale transfers grain for cash and that a contract can set the price early.
- **Likely misconception:** a forward is a free option to sell. The signing review must show the binding delivery obligation and the default terms before the signature.
- **First success:** sign one forward for corn, deliver a lot and receive the payment receipt.
- **Teaching order:** the contract card, the four types, delivery and ticket, payment, default and reputation, then force majeure.
- **Safe practice:** a small forward on grain already in the bin, with a practice default scenario shown safely.

## Usability risks

- **Over-contracting beyond expected harvest** - prevention: the wizard compares contracted quantity with the production estimate and shows the 115% warning; recovery: reduce quantity or accept with the risk stated.
- **Delivering a pledged lot** - prevention: the lot picker marks pledged grain; recovery: the block names the lien and links to release.
- **Expecting the market price after signing** - prevention: the detail shows the locked price and a scenario strip; recovery: the terms sheet shows what was locked and when.
- **Trust risk: reading a default as a wipe** - prevention: the fallback rule and reputation effect are on the review step; recovery: the default receipt shows the difference, the reputation note and next-season terms.

## Emotional experience and pacing

- **Before:** the satisfying risk of locking in certainty.
- **During:** attention on the delivery window and the progress bar.
- **After:** relief at payment, or a fair sting at a default.
- **Peak and ending:** the delivery ticket is the peak; the settled payment is the ending.

## Juice and feedback moments

- **Contract signed** (level 2): the row appears with its status timeline and the deadline entry lands; reduced motion: instant row; sound: pen scratch, opt-in.
- **Delivery ticket** (level 1): deductions and net show before confirm; reduced motion: same; sound: none.
- **Payment settled** (level 3, milestone only): the receivable clears and the cash line posts; reduced motion: final line; sound: none.
- **Default receipt** (level 2): the fallback price and reputation effect appear in one card; reduced motion: same; sound: none.

## Open questions

- Which contract type should a student see second: HTA or basis?
- Does the over-contract warning change behavior, or do students accept it every time?
- Is a buyer default memorable enough without being punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between forward, HTA, basis and minimum-price contracts.
- [ ] The signing review always shows the delivery obligation and the default consequence.
- [ ] Delivery progress, receivable and final payment are visible without opening a report.
- [ ] A buyer default is explained, priced and remembered, and a recovery path exists.
- [ ] A pledged lot is blocked with the reason and the release path.
- [ ] The AI cockpit can follow one contract from signing to settlement.

## Core dependencies (out of scope)

- Contract terms, fallback pricing, default and reputation effects are engine-owned; the UI can only present them.
- The delivery ticket and settlement amounts must be exposed by the engine, not recomputed in the browser.
- Cross-year delivery deadlines must be visible for open contracts.
- A force-majeure decision must be an engine decision with a structured result, or be explicitly out of scope.
- Buyer reputation and terms multipliers need a read-only view the player can understand.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - No contract detail: `MarketingSignals` aggregates receipts, defaults and fees (`market-depth.tsx:544-575`) but there is no per-contract status timeline, delivery progress bar or Terms/Delivery/Payments tabs. - still open
  - The signing form is generic: required inputs first, optional under `More options`, and a dry-run preview of raw engine details (`action-dialog.tsx:187-198`, `249-357`). It never states the delivery obligation or the default consequence before signature. - still open
  - No over-contract warning at 115% of expected harvest; production estimates exist on field records but are not compared with contracted quantity anywhere. - still open
  - `contract:delivery` and `contract:payment` deadlines appear only as text lines with the enabling tool appended (`finance-desk.tsx:73-81`, `journal-panel.tsx:364-388`); the payment deadline's receivable is never shown as a card with an expected date. - still open
  - Default is a marker string in a list (`market-depth.tsx:557-560`); there is no fallback price, cash difference, reputation note or next-season warning, and the appeal path is detached from the marker. - still open
  - No force-majeure request surface at all, so the prompt's `Manage` row has no counterpart in the game. - still open
  - The contract type list (forward, HTA, basis, min price) is supported by `sign_marketing_contract` (`markets.ts:425-434`) but not explained or differentiated in the UI. - still open
  - No delivery progress bar, no empty state, no `Records > Contracts` grouping by status, and no AI-cockpit contract book. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
