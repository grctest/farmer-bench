# Forward marketing contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-06-forward-marketing-contract.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported, with the strongest contract data model in the dashboard.** The server projects a typed contract book, and `ContractBook` renders variant comparison, contract rows with crop, delivery day/slot, quantity delivered and left, price or basis, HTA flag, shortfall, receivable, settlement, max moisture and buyer capacity, plus settlement receipts, blacklisted buyers, default markers, fee bands and appeal-evidence readiness (`contract-book.tsx:40-297`). Curated actions cover signing, delivering, appealing a default, rolling and co-op delivery (`action-catalog.ts:781-803`, `:1172-1194`). Missing are the *decision* surfaces: no signing wizard with a scenario strip and default terms before signature, no over-contract warning, no delivery ticket with every deduction before confirm, no status timeline/progress bar, no default or force-majeure receipt, and raw contract ids are printed throughout.

## What the prompt asks for

- Make the contract understandable in one card: what was promised, to whom, at what price, by when.
- Explain firm price, basis, HTA and minimum-price contracts in plain language.
- Let the player compare locking now against waiting, with honest upside and downside.
- Make delivery and payment visible: progress bar, tickets, pending payment, settled cash.
- Make default a real but recoverable consequence remembered in buyer reputation.
- Guided Farm: Money desk Contracts section, Contract desk chore group, row status pill and days chip, Inbox/Deadline-wall events.
- Manual: More tools → Markets, buyer picker, lot picker, read-only price/status, status history.
- AI cockpit: Contract book with status timelines, model delivery calls and settlement lines.
- Quantity bounded by expected production with a live over-contract percentage, named pickers, read-only price, ticket receipt and deal visible before commitment.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contract rows with crop, buyer, quantity, price/basis, status | yes | yes | no | `ContractRow` with crop, buyer, variant, status and price (`contract-book.tsx:131-183`) |
| Delivery day/slot and delivered/remaining quantity | yes | yes | no | Delivery and `delivered/quantity … left` lines (`contract-book.tsx:164-175`) |
| Contract type comparison (Forward/HTA/Basis/Min price) | partial | partial | no | `VariantComparison` of the signed book (`contract-book.tsx:40-80`); no plain-language teaching |
| HTA priced, shortfall, receivable, settlement | yes | yes | no | Labeled rows in `ContractRow` (`contract-book.tsx:183-208`) |
| Max moisture and buyer capacity | yes | yes | no | Labeled rows (`contract-book.tsx:209-224`) |
| Settlement receipts, defaults, blacklist, fee bands | yes | yes | no | Contracts tab footer (`contract-book.tsx:267-295`) |
| Appeal evidence readiness | yes | yes | no | "Appeal evidence ready/missing" (`contract-book.tsx:292-295`) |
| Sign / deliver / roll / appeal actions | partial | partial | no | Curated actions (`action-catalog.ts:781-803`, `:1172-1194`) |
| Receivables ledger | yes | yes | no | `ReceivablesTab` with status column (`contract-book.tsx:309-404`) |
| Negotiation room | yes | yes | no | `NegotiationTab` with transcript and offer composer (`contract-book.tsx:627-784`) |
| Signing wizard with scenario strip and default terms | no | partial | no | No wizard; sign action opens a generic form (`action-dialog.tsx:471-505`) |
| Over-contract warning | no | no | no | No production estimate comparison in the frontend |
| Delivery ticket with deductions before confirm | no | partial | no | Settlement ticket exists for sales (`game-flows.tsx`) but not wired to contract delivery |
| Status timeline and progress bar | no | no | no | Rows show status word, not a timeline or bar |
| Force majeure / default receipt | no | partial | no | Default markers and appeal evidence only (`contract-book.tsx:279-283`) |
| No raw contract id on player surfaces | no | no | no | `contract.id` in `font-mono` (`contract-book.tsx:147`, `:128`) |
| AI replay of one contract | no | no | partial | `sign_marketing`, `deliver_to_coop`, `roll_forward_contract` → generic `market` (`decision-trace.ts:80-92`) |

## Gaps

- **No signing review.** The prompt wants one block with quantity, price, estimated revenue, default terms and delivery window before signature. `ContractBook` shows the signed book only (`contract-book.tsx:230-297`), and the "Sign a marketing contract" action opens the generic wizard (`action-catalog.ts:794-803`, `action-dialog.tsx:471-505`), whose preview reports changed sections and a state digest (`:530-549`).
- **No type teaching.** `VariantComparison` compares the *signed book* (`contract-book.tsx:72`), not the four contract types in plain language with a scenario strip.
- **No over-contract guard.** Nothing in the tree compares contracted quantity with expected production or shows a 115% warning; a student can discover a shortfall only after it appears as a `shortfallQuantity` row (`contract-book.tsx:189-196`).
- **Delivery is an action, not a ticket.** "Deliver a specialty contract" (`action-catalog.ts:781-788`) opens a generic form; there is no preview of bushels × price − deductions = net before confirm. `grainSaleGate` explicitly marks contract requirements `not-published` at the lot level (`sale-estimate.ts:195-201`), so the sale screen cannot explain a contract block either.
- **No status timeline or default story.** Status is a single badge (`contract-book.tsx:150`); defaults appear as a comma list of ids (`:279-283`) with no fallback price, cash difference, reputation note or recovery path.
- **Raw ids.** `contract.id` is `font-mono` in rows and comparison keys (`contract-book.tsx:147`, `:128`), and enabling tools are printed raw by the panel's `Contract terms` button (`:155-158`).
- **Cross-year deadlines are not on a wall.** Open contracts carry `deliveryYearIndex`/`deliveryDay` (`contract-book.tsx:164-170`) but the obligations rail is generic (`finance-desk.tsx:1679-1747`).
- **No dedicated AI contract domain.** Contract tools map to generic `market` (`decision-trace.ts:80-92`).

## Proposed UX

- **Contract card (reuse `ContractBook`):** name by crop, buyer and delivery window, not by id. Keep the existing rows and add a status timeline with dates, a delivery progress bar with a numeric label ("620 of 1,000 bu delivered") and a days-to-deadline chip. Move the id into a details disclosure.
- **Signing wizard (new dialog, not a new desk):** five steps — crop and quantity with a production estimate; buyer with reputation and past defaults; contract type with a one-line comparison; a scenario strip (`price rises / flat / falls`); review. The review block restates quantity, locked price, estimated revenue, delivery window and **default terms** before `Sign`, with a confirm button carrying the action ("Sign 1,000 bu at $4.60").
- **Over-contract warning:** show contracted vs expected harvest live; a 115% state is a frank warning, not a silent block, with `Reduce quantity` and `Accept the risk` actions.
- **Delivery ticket (reuse `ActionDialog`):** lot picker with grade and pledge state, quantity, delivery day and a preview listing bushels, grade, moisture/test deductions, price and net before confirm. The contract appears once as a receivable; the panel stays open on a ticket receipt with `View contract` and `Do another`.
- **Payment and default:** payment receipt with amount, date, buyer and a ledger link; default receipt naming the fallback rule, the cash difference, the reputation effect and next-season terms. Force majeure is a listed reason with an accepted/denied result, never a free pass.
- **Sale gate:** wire `SaleGateBanner` into contract delivery with a "contract" block that names the required contract and its enabling tool (`sale-gate-banner.tsx:48-141`); today `sale-estimate.ts:195-201` says "not published".
- **Modes:** Guided Farm gets the wizard and a level-2 signed-row beat; Manual gets the contract table and negotiation room; AI cockpit gets a contract timeline with `AI`/`Human` labels (`PlayScreen.tsx:485`).
- **Never:** a typed price after the buyer quote, a bare `Confirm`, or an id as the only contract name.

## Data and server needs

- The contract book is already typed and projected; reuse it (`contract-book.tsx:40-297`). Add plain-language type descriptions and a production estimate so the signing review can compute the over-contract percentage.
- Publish a dry-run signing preview with estimated revenue, default terms and delivery window, and a dry-run delivery ticket with every deduction. The current preview only reports changed sections (`action-dialog.tsx:530-549`).
- Publish a structured contract sale-block reason with an enabling tool for `SaleGateBanner` (`sale-estimate.ts:195-201` currently marks it not published).
- Publish a default receipt with fallback rule, cash difference, reputation effect and a force-majeure structured result.
- Put cross-year delivery deadlines on the Deadline wall; add a `contract` domain to `domainOfTool` (`decision-trace.ts:94-103`).
- Privacy: buyers are game entities; the turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`).

## Accessibility

- Status is word + icon + colour; the timeline has a text-list alternative and the progress bar has a numeric label (`contract-book.tsx:150` supplies the word, not the list).
- Forms group required fields first and collapse advanced terms; every term has a one-sentence tooltip; basis is explained with an example.
- Keyboard path through the wizard with focus on the step heading; the review step is reachable in one action; focus returns to the contract row on close.
- Numbers carry units and separators (`bu`, `$/bu`, days). Reduced motion removes card transitions but keeps state changes readable.
- 360 px: wizard steps, scenario strip and delivery ticket stack in one column with 44 px controls, no horizontal overflow; axe serious/critical clean with the status text-list matching visible dates.

## Player mental model and learnability

- **Prerequisites:** a sale transfers grain for cash and a contract can set the price earlier.
- **Likely misconception:** a forward contract is a free option to sell. It is a binding delivery obligation; the signing review must show default terms before the signature.
- **First success:** sign one forward for corn, deliver a lot and receive the payment receipt.
- **Teaching order:** contract card → four contract types → delivery and ticket → payment → default and reputation → force majeure.
- **Safe practice:** a small forward on grain already in the bin, with a practice default scenario shown safely; the dry-run ticket confirms before delivery.

## Usability risks

- **Over-contracting beyond expected harvest** - prevention: live contracted-vs-production comparison with the 115% warning; recovery: reduce quantity or accept the stated risk.
- **Delivering a pledged lot** - prevention: lot picker marks pledged grain; recovery: the block names the lien and links to release (`sale-gate-banner.tsx:48-141`).
- **Trust risk: expecting the market price after signing** - prevention: detail shows the locked price and a scenario strip; recovery: terms sheet states what was locked and when.
- **Disabled option with an invisible reason** - prevention: `Sign` names the block (no buyer, hard over-contract cap, pledged lot, window closed) beside the button rather than only in `title` (`action-dock.tsx:57-92`); recovery: each block links to the fix.
- **Reading a default as a wipe** - prevention: default terms and fallback rule on the review step; recovery: the receipt shows the difference, reputation note and next-season terms.
- **A missing basis read as zero** - prevention: "not published" copy and a price line naming the missing component; recovery: the terms sheet splits futures + basis once quoted.

## Emotional experience and pacing

- **Before:** the satisfying risk of locking in certainty.
- **During:** attention to the delivery window and the progress bar.
- **After:** relief at payment; a fair sting at a default.
- **Peak and ending:** the delivery ticket is the peak; the settled payment is the ending.

## Juice and feedback moments

- **Contract signed** (level 2): row appears with its status timeline and deadline entry; reduced motion: instant row; sound: pen scratch, opt-in.
- **Delivery ticket** (level 1): deductions and net show before confirm; reduced motion: same; sound: none.
- **Payment settled** (level 3): receivable clears and the cash line posts; reduced motion: final line; sound: none.
- **Default receipt** (level 2): fallback price and reputation effect appear in one card; reduced motion: same; sound: none.

## Open questions

- Which contract type should a student see second: HTA or basis?
- Does the over-contract warning change behaviour, or do students accept it every time?
- Is a buyer default memorable enough without being punishing?

## Acceptance criteria

- [ ] A student can sign, deliver and settle a contract without JSON or a tool name.
- [ ] A student can explain forward, HTA, basis and minimum-price contracts.
- [ ] The signing review always shows the delivery obligation and default consequence.
- [ ] Delivery progress, receivable and final payment are visible without opening a report.
- [ ] A buyer default is explained, priced and remembered, with a recovery path.
- [ ] A pledged lot is blocked with the reason and release path.
- [ ] No raw tool name, JSON or contract id appears on the desk, wizard or receipt.
- [ ] Quantity is bounded and defaults below expected production; price is read-only.
- [ ] Delivery ends in a ticket receipt with every deduction and a staying-open dialog.
- [ ] The AI cockpit can follow one contract from signing to settlement.
- [ ] At 360 px no overflow, 44 px targets, axe serious/critical clean, status word + icon + colour.
- [ ] A test names the over-contract warning and the pledged-lot block with its release path.

## Core dependencies (out of scope)

- Contract terms, fallback pricing, default and reputation effects are engine-owned; the UI only presents them.
- Delivery ticket and settlement amounts must be exposed by the engine, not recomputed in the browser.
- Cross-year delivery deadlines must be visible in the Deadline wall; force majeure must be an engine decision with a structured result.
- Buyer reputation and terms multipliers need a read-only view (`protocol.ts:1243-1259` already types standing data).
- A dry-run signing/delivery preview is an engine dependency; the current preview only reports changed sections (`action-dialog.tsx:530-549`).
