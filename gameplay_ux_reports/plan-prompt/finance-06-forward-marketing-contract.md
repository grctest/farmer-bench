# Forward marketing contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-06-forward-marketing-contract.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Contract book already lists every forward, HTA, basis and min-price contract with buyer, status, delivery window, delivered quantity, price, basis, shortfall, receivable and settlement, and signing, pricing, rolling, delivery and default are real engine paths; but there is no signing wizard, no status timeline or progress bar, no over-contract warning, no force-majeure action, and the default notice tells the player the buyer defaulted even when the player was the one short.

## What the prompt asks for

- One card that says what was promised, to whom, at what price and by when.
- A plain-language comparison of firm price, basis, HTA and minimum price.
- A compare-locking-now-against-waiting preview with honest upside and downside.
- Delivery and payment visible as a progress bar, tickets, pending payment and settled cash.
- Default as a real but recoverable consequence, remembered in buyer reputation rather than a silent wipe.
- Guided Farm: a Money desk `Contracts` section, a `Contract desk` chore group while a window is open, status pills, days-to-deadline chips, Inbox and Deadline wall events.
- Manual: contract actions with a buyer picker, a crop-lot picker and read-only price/status fields, plus a full status history.
- AI cockpit: a contract book with each contract's status timeline, the model's delivery calls and the settlement lines they produced.
- A signing wizard that ends in a receipt, an over-contract warning, a delivery ticket with deductions, a payment receipt and a default receipt.
- Accessibility: status as word + icon + colour, a numeric progress label, grouped forms, a keyboard path, units, reduced motion, 360 px stacking and an axe-clean wizard.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contract list with buyer, type, status, window, delivered/remaining, price | partial | partial | no | `ContractBook` contracts tab (`contract-book.tsx:113-251`); typed rows from `ContractCardView` (`protocol.ts:1295-1332`) |
| Contract detail with a status timeline and progress bar | no | no | no | Only a definition list per row (`contract-book.tsx:148-230`); `deliveredQuantity/quantity` is a text line (`:159-166`), no timeline exists |
| Sign a contract with a scenario review | partial | partial | no | `sign_marketing_contract` (`markets.ts:426-668`); catalog `action-catalog.ts:790-796`; the generic dialog renders the schema form, not a five-step wizard |
| Four contract types explained | partial | partial | no | Variants appear as badges and a comparison table (`contract-book.tsx:31-108`); one note says the engine publishes no live per-variant quote (`:106-108`) |
| Delivery ticket with deductions before confirm | partial | partial | no | `settle_elevator` (`logistics.ts:1420-1520`); the dialog's `SettlementDetails` renders a ticket and line items (`action-dialog.tsx:1005-1090`); no contract-linked preview |
| Payment and receivables visible | partial | yes | no | Receivables tab with total and due day (`contract-book.tsx:253-295`); `ReceivableView` (`protocol.ts:1334-1342`); settlement receipts board (`market-desk.tsx:1105`) |
| Over-contract warning | no | no | no | `signForwardContract` validates quantity > 0 and the delivery date only (`marketing-contracts.ts:420-440`); no expected-production input exists |
| Default explained and recoverable | partial | partial | no | Shortfall buyback, 5% penalty, payable lien and reputation hit (`marketing-contracts.ts:1373-1449`); appeal tool (`market-channels.ts:268`); notice copy says "The buyer defaulted on this contract" (`language.ts:344`) even for a seller shortfall |
| Force majeure request | no | partial | no | Engine record and status exist (`marketing-contracts.ts:239-307,1655`); tools `claim_force_majeure` (`advanced-systems.ts:1904`) and `get_force_majeure` (`compliance.ts:804`) are not in the action catalog |
| Roll or extend a window | partial | partial | no | `roll_forward_contract` (`advanced-systems.ts:1387-1520`); catalog `action-catalog.ts:1174-1180` |
| AI contract book and timeline | no | no | partial | Trace groups `sign_marketing` into market (`decision-trace.ts:83`); no contract identity, delivery or settlement line |
| Empty state | partial | yes | yes | "No forward, basis, HTA or min-price contracts" (`contract-book.tsx:125`); no teaching about what a contract is |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **No signing wizard.** The generic action dialog renders the form fields (`action-dialog.tsx:429-600`); there is no production estimate, buyer reputation step, type comparison, scenario strip or final review block.
- **No over-contract warning.** Nothing compares contracted quantity with expected harvest, so a student can promise grain that will never exist and only learn at delivery via the buyback path (`marketing-contracts.ts:1373-1449`).
- **No status timeline or progress bar.** The row prints delivered/contracted as text (`contract-book.tsx:159-166`); `pending payment`, `settled` and `defaulted` have no dated timeline.
- **The four types are badges, not lessons.** The comparison table aggregates signed contracts (`contract-book.tsx:31-108`) but never explains what a basis or HTA does in one sentence; the note even says no live per-variant quote is published (`:106-108`).
- **The default copy blames the wrong party.** The engine emits `CONTRACT_DEFAULT` for a seller shortfall (`marketing-contracts.ts:1434`) and `language.ts:344` translates it as "The buyer defaulted on this contract."
- **No default receipt.** `defaultMarkers` render as a red string list (`contract-book.tsx:232-236`); the penalty, lien, reputation change and next-season warning are not assembled anywhere.
- **Force majeure is unreachable from the game.** The engine and two tools exist, but the catalog has no entry (`action-catalog.ts` has no force-majeure action), and the contract row has no `Manage` menu.
- **Delivery is not contract-aware.** `settle_elevator` settles a hauled lot (`logistics.ts:1420-1520`) without showing which contract the load satisfies, how much remains, or what the next deadline is.
- **Payment is a receivable table, not a contract moment.** A paid contract closes in the receivables tab; no receipt lands in the Inbox with the amount and date.
- **Buyer reputation is not beside the signature.** `BuyerBoard` exists in the market desk (`market-depth.tsx:255-...`) but the signing form does not surface the chosen buyer's standing, defaults or blacklist state.
- **No contract-linked Inbox thread or Deadline wall item beyond the engine feed.** `finance.ts:293-299` pushes contract delivery for open contracts, but there is no grouped contract story.
- **AI cockpit sees only a tool name.** `sign_marketing_contract` is one market line (`decision-trace.ts:83`); no ticket, payment or default is replayed.

## Proposed UX

- **Money desk > Contracts:** compact rows with a crop glyph, type pill (`Forward`, `HTA`, `Basis`, `Min price`), buyer, `620/1,000 bu` progress, a `delivery in 6d` chip and a worded status (`Open`, `Partly delivered`, `Pending payment`, `Settled`, `Defaulted`). A `Contract desk` chore group appears while a window is open.
- **Contract detail sheet:** a horizontal status timeline with dates, a numeric progress label ("620 of 1,000 bu delivered"), and tabs `Terms`, `Delivery`, `Payments`. Each figure links to the engine field it came from.
- **Signing wizard:** (1) crop and quantity with a production estimate and a live over-contract percentage; (2) buyer with standing, defaults and terms; (3) type with a one-line comparison; (4) a rise/flat/fall scenario strip and the default terms; (5) sign, with a receipt naming contract number, quantity, locked price and next deadline.
- **Delivery flow:** pick a grain lot (pledged lots marked), preview the ticket (bushels, grade, moisture, deductions, net), confirm, then show the contract's remaining quantity and next deadline in the same sheet.
- **Payment and default receipts:** a payment card with amount, date, buyer and ledger link; a default card with the failed term, the fallback rule, the cash difference, the reputation note and the appeal path.
- **Manage menu on the row:** `Roll window`, `Request force majeure`, `Appeal a default`, `View terms`, each with the engine's real gate and reason.
- **Empty state:** "No forward contracts. Locking a price can protect your margin, but you must deliver. See how contracts work."

## Data and server needs

- Add `expectedProduction` (or a season estimate) to the signing context so the over-contract warning can be computed from engine data, not guessed.
- Extend `ContractCardView` (`protocol.ts:1295-1332`) with `defaultTerms`, `penaltyCents`, `buyerStanding`, `nextDeadlineDay`, `daysToDeadline`, `ticketPreview` and `enablingTools`.
- Project a status history per contract (signed, delivered, pending payment, settled, defaulted, appealed) so the timeline is not reconstructed by the browser.
- Expose the delivery ticket and settlement amounts from the engine (`logistics.ts:1420-1520`) rather than recomputing in the wizard.
- Return the buyer-default and seller-shortfall outcomes as distinct structured reasons so copy can name the right party.
- Put force majeure (`advanced-systems.ts:1904`, `compliance.ts:804`) into the contract action set with a structured result and the acceptance rule.
- Keep cross-year delivery deadlines in the deadline feed and group them by contract in the Inbox.

## Accessibility

- Status is a word plus an icon plus colour; the timeline has a text list alternative whose dates match the visible timeline.
- The progress bar carries a numeric label, not only a fill.
- Forms group required fields first and collapse advanced terms; every term has a one-sentence tooltip.
- The keyboard path moves step to step with focus on the step heading, and the review step is reachable in one action.
- Reduced motion removes card transitions but keeps every state change readable.
- At 360 px the wizard steps, scenario strip and ticket stack in one column with 44 px controls and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale transfers grain for cash and that a contract can set the price earlier.
- **Likely misconception:** a forward contract is a free option to sell; the signing review must show the binding delivery obligation and the default terms before the signature.
- **First success:** sign one forward for corn, deliver a lot and receive the payment receipt.
- **Teaching order:** the contract card, the four types, delivery and ticket, payment, default and reputation, then force majeure.
- **Safe practice:** a small forward on grain already in the bin, with a practice default scenario shown safely.

## Usability risks

- **Over-contracting beyond expected harvest** - prevention: the live contracted-versus-estimate percentage and a 115% warning; recovery: reduce the quantity or accept with the risk stated.
- **Delivering a pledged lot** - prevention: the lot picker marks pledged grain; recovery: the block names the lien and links to release.
- **Expecting the market price after signing** - prevention: the detail shows the locked price and a scenario strip; recovery: the terms sheet shows what was locked and when.
- **Reading a default as a wipe** - prevention: default terms on the review step; recovery: the default receipt shows the difference, the reputation note and next-season terms.
- **A disabled `Sign` with no reason** - prevention: the button names the block (no buyer, quantity over the hard cap, pledged lot, window closed); recovery: each block links to its fix.

## Emotional experience and pacing

- **Before:** the satisfying risk of locking in certainty.
- **During:** attention to the delivery window and the progress bar.
- **After:** relief at payment; a fair sting at a default.
- **Peak and ending:** the delivery ticket is the peak; the settled payment is the ending.

## Juice and feedback moments

- **Contract signed** (level 2): the row appears with its timeline and the deadline entry lands; reduced motion: instant row; sound: pen scratch, opt-in.
- **Delivery ticket** (level 1): deductions and net show before confirm; reduced motion: same; sound: none.
- **Payment settled** (level 3, earned milestone): the receivable clears and the cash line posts; reduced motion: final line; sound: none.
- **Default receipt** (level 2): the penalty, lien and reputation effect appear in one card; reduced motion: same; sound: none.

## Open questions

- Which contract type should a student see second, HTA or basis?
- Does the over-contract warning change behaviour, or do students accept it every time?
- Is a buyer default memorable enough without being punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between a forward, an HTA, a basis contract and a minimum-price contract.
- [ ] The signing review always shows the delivery obligation and the default consequence.
- [ ] Delivery progress, receivable and final payment are visible without opening a report.
- [ ] A buyer default is explained, priced and remembered, and the player has a recovery path.
- [ ] A pledged lot is blocked with the reason and the release path.
- [ ] The AI cockpit can follow one contract from signing to settlement.
- [ ] No raw tool name, JSON or contract id appears on the desk, wizard or receipt; the contract is named by crop, buyer and window.
- [ ] Every number is bounded and unit-labelled (bu, $/bu, days), the quantity defaults below expected production, and the price is read-only.
- [ ] The default notice names the correct party, and a test pins the seller-shortfall copy against the buyer-default copy.

## Core dependencies (out of scope)

- Contract terms, fallback pricing, default and reputation effects are engine-owned; the UI can only present them.
- The delivery ticket and settlement amounts need to be exposed by the engine, not recomputed in the browser.
- Cross-year delivery deadlines must be visible in the deadline wall for open contracts.
- A force-majeure decision must be an engine decision with a structured result, not a caller label.
- Buyer reputation and terms multipliers need a read-only view the player can understand.
