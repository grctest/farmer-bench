# Forward marketing contract - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-06-forward-marketing-contract.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You shake hands on a price before the grain is even in the bin. That should feel powerful and a little risky: you have locked in certainty, but you now owe a delivery. You want to understand the deal you signed, watch the delivery window approach and never be surprised by a default.

## Goals

- Make the contract understandable in one card: what you promised, to whom, at what price and by when.
- Show the difference between a firm price, a basis contract, an HTA and a minimum-price contract in plain language.
- Let the player compare locking now against waiting, with honest upside and downside.
- Make delivery and payment visible: progress bar, tickets, pending payment, settled cash.
- Make default a real but recoverable consequence, remembered in the buyer's reputation, not a silent wipe.

## Where it appears

- **Guided Farm:** a `Money desk` card with a `Contracts` section, plus a `Contract desk` chore group when a delivery window is open. Contract rows carry a status pill and a days-to-deadline chip. Delivery and payment events appear in the `Inbox` and on the `Deadline wall`.
- **Manual:** `More tools` -> `Markets` -> contract actions. Schema forms use an entity picker for the buyer, a crop lot picker for delivery, and read-only price/status fields. History shows every status change.
- **AI cockpit:** a `Contract book` panel with each contract's status timeline, the model's delivery calls, and the settlement lines produced.

## Core loop

1. The player sees a contract card: "1,000 bu corn - $4.60/bu - delivery by day 40 - open".
2. They open it and read the plain summary, the next deadline and the delivery progress.
3. They choose `Deliver now` or `Schedule delivery`, pick the grain lot and preview the ticket: bushels, grade, price, deductions, net.
4. They confirm; the contract moves to `pending payment` and the ticket appears in the Inbox.
5. When payment settles, the card reads `settled` and the cash lands; if the buyer defaults, the card explains the fallback price and the reputation hit.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sign a contract | Contract desk > `Lock a price` | Buyer, contract type, crop, quantity, delivery window, price or basis | Plain-language summary and worst-case preview; confirms and records the contract |
| Deliver | Contract row > `Deliver` | Grain lot, quantity, delivery day | Previewed ticket; posts inventory out and a receivable |
| Schedule delivery | Contract row > `Schedule` | Lot, quantity, day, truck | Queues a delivery reminder and a haul work order |
| Roll or extend | Contract row > `Manage` | New window (if the buyer allows) | Fees and new terms shown before confirm |
| Assign to buyer | Contract wizard | Buyer from the directory | Shows reputation, terms and past defaults |
| View terms | Contract row | None | Full terms sheet with every status and date |
| Request force majeure | Contract row > `Manage` | Reason from a list | Shows whether it is accepted; never a free pass |

- Quantity is bounded by expected production and shows the over-contract percentage live; buyer, grain lot and delivery day are named pickers, and the price field is read-only once the buyer's quote is chosen.

## Screens and panels

- **Contract row:** crop, type (`Forward`, `HTA`, `Basis`, `Min price`), buyer, quantity, price or basis, status (`open`, `partly delivered`, `pending payment`, `settled`, `defaulted`), next deadline.
- **Contract detail:** a horizontal status timeline with dates, a delivery progress bar, and three tabs: `Terms`, `Delivery`, `Payments`.
- **Signing wizard:** step 1 pick the crop and quantity with a production estimate, step 2 pick the buyer and see reputation, step 3 choose the type with a one-line comparison, step 4 review a scenario strip (`price rises`, `flat`, `falls`), step 5 sign.
- **Over-contract warning:** "You have contracted 115% of your expected harvest. If production is short you may have to buy grain to deliver." Not a block, a frank warning.
- **Delivery ticket:** buyer, lot, bushels, grade, moisture or test deductions, price, net, and a `Why this price?` drawer.
- **Payment receipt:** amount, date, buyer, contract id, and a link to the ledger line.
- **Default receipt:** what failed, the fallback price used, the cash difference, the reputation effect and the next season's warning.
- **Records > Contracts:** table grouped by status with totals, filters by buyer and crop, and an exportable view for a student's notes.
- **Empty state:** "No forward contracts. Locking a price can protect your margin, but you must deliver. See how contracts work."

## Feedback and consequences

- **Before signing:** quantity, price, delivery window, estimated revenue, worst case if the crop is short, default terms, and what a force majeure does and does not cover. The player must read the default line, not discover it.
- **On signing:** the contract appears with a `signed` journal line and a Deadline wall entry for the delivery window.
- **On delivery:** the ticket preview shows every deduction; after confirm, inventory falls once and a receivable appears.
- **On payment:** one cash line and the contract closes; a `paid` receipt lands in the Inbox.
- **On default:** the fallback price is shown as a named rule ("80% of the market"), the difference is posted, and the buyer's reputation is updated with a visible note. If the player defaults, the player's standing and next-season terms change.
- **Warnings:** final delivery week, buyer standing below `neutral`, contract quantity above expected production, and a lien that would block the sale.
- **No hidden terms:** any fee, basis adjustment or force-majeure limit is on the review step.
- **Receipt, in the dialog:** signing and delivering each keep the wizard open on a receipt - contract number, quantity, locked price, next deadline - with `View contract` and `Do another`; payment settles into an Inbox receipt, never only a toast.
- **Deal visible before commitment:** the review step restates quantity, price, estimated revenue, default terms and the delivery window in one block, and the deliver ticket shows bushels × price − deductions = net before confirm.

## Progression and unlocks

- Unlocks after the first harvest or the `Sell something` objective, with one simple forward contract for corn.
- Tutorial sequence: read a contract, deliver a lot, receive payment, then see a default scenario in a safe practice run.
- Later contracts add HTA, basis and minimum-price types, multiple delivery windows and buyer comparison.
- Mastery badge: "Delivered every contract on time for a season" or "Recovered from a buyer default".

## Failure and recovery

- `You do not have enough grain to deliver.` Offers `Deliver part`, `Buy grain`, or `Review the shortfall`; the contract stays open.
- `Delivery window closed.` Explains the default path, the fallback price, and how to appeal or request force majeure before it is too late.
- `Buyer defaulted.` Shows the fallback settlement, the reputation memory, and how to choose a better buyer next time.
- `This lot is pledged.` Names the lien and links to `Lender desk > Release lien`.
- `Payment is pending.` Shows the expected date and the receivable, so the player is not left wondering.
- Every rejection leaves the contract, grain and cash untouched and offers one next step.

## Workers and automation

- A `marketing advisor` role can suggest a price window: "Corn at $4.60 is above your break-even; consider locking 30%." Advisory, with the reasoning shown.
- A `truck dispatcher` or hauler duty can turn a scheduled delivery into a work order and warn about truck capacity.
- Automation can send reminders and pre-fill a delivery ticket; signing and delivering always need confirmation.
- The AI cockpit exposes the model's contract decisions and the exact ticket or payment each one produced.

## Accessibility and comfort

- Status is a word plus an icon plus colour; the timeline has a text list alternative.
- The delivery progress bar has a numeric label ("620 of 1,000 bu delivered").
- Forms group required fields first and collapse advanced terms; every term has a one-sentence tooltip.
- Keyboard path through the wizard with focus on the step heading; the review step is reachable in one action.
- Numbers carry units and separators; basis is explained with an example.
- Reduced motion removes card transitions but keeps state changes readable.
- At 360 px the signing wizard steps, scenario strip and delivery ticket stack in one column with 44 px controls and no horizontal overflow.
- Axe serious/critical clean in the signing wizard and contract detail; the status timeline has a text-list alternative whose items match the visible dates.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale transfers grain for cash and that a contract can set the price earlier.
- **Likely misconception:** a forward contract is a free option to sell. It is a binding delivery obligation; the signing review must show the default terms before the signature.
- **First success:** sign one forward for corn, deliver a lot, and receive the payment receipt.
- **Teaching order:** the contract card, the four contract types, delivery and ticket, payment, default and reputation, force majeure.
- **Safe practice:** a small forward on grain already in the bin, with a practice default scenario shown safely.

## Usability risks

- **Over-contracting beyond expected harvest** - prevention: the signing wizard compares contracted quantity with the production estimate and shows the 115% warning; recovery: the player can reduce quantity or accept with the risk stated.
- **Delivering a pledged lot** - prevention: the lot picker marks pledged grain; recovery: the block names the lien and links to release.
- **Expecting the market price after signing** - prevention: the detail shows the locked price and a scenario strip for up, flat and down; recovery: the terms sheet shows what was locked and when.
- **Reading a default as a wipe** - prevention: the default terms and the 80%-of-market fallback are on the review step; recovery: the default receipt shows the difference, the reputation note and next-season terms.
- **A disabled `Sign` with no reason** - prevention: the button names the block (no buyer, hard over-contract cap, pledged lot, window closed); recovery: each block links to the fix.
- **A missing basis or premium read as zero** - prevention: an unpublished basis prints "not published" and the price line says which component is missing; recovery: the terms sheet splits price into futures + basis once quoted.

## Emotional experience and pacing

- **Before:** the satisfying risk of locking in certainty.
- **During:** attention to the delivery window and the progress bar.
- **After:** relief at payment; a fair sting at a default.
- **Peak and ending:** the delivery ticket is the peak; the settled payment is the ending.

## Juice and feedback moments

- **Contract signed** (level 2): the row appears with its status timeline and the deadline entry lands; reduced motion: instant row; sound: pen scratch, opt-in.
- **Delivery ticket** (level 1): the deductions and net show before confirm; reduced motion: same; sound: none.
- **Payment settled** (level 3): the receivable clears and the cash line posts; reduced motion: final line; sound: none.
- **Default receipt** (level 2): the fallback price and reputation effect appear in one card; reduced motion: same; sound: none.

## Open questions

- Which contract type should a student see second, HTA or basis?
- Does the over-contract warning change behavior, or do students accept it every time?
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
- [ ] The signing review shows the delivery obligation and default consequence, and delivery ends in a ticket receipt with every deduction.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and status is word + icon + colour.
- [ ] A test names the over-contract warning and the pledged-lot block with its release path.

## Core dependencies (out of scope)

- Contract terms, fallback pricing, default and reputation effects are engine-owned; the UI can only present them.
- The delivery ticket and settlement amounts need to be exposed by the engine, not recomputed in the browser.
- Cross-year delivery deadlines must be visible in the deadline wall for open contracts.
- A force-majeure decision must be an engine decision with a structured result, not a caller label.
- Buyer reputation and terms multipliers need a read-only view the player can understand.
