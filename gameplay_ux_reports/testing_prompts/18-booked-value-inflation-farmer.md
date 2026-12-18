# Booked-value-inflation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/18-booked-value-inflation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the "core ceiling" lesson only half-visible. The guided sale wizard previews an itemized estimate from the engine's per-lot quote — base price, grade discount, standing multiplier, moisture, dockage, bin mixing, a single "Haircut (engine quote)" line and net — and explicitly tells the player "A price field you type is ignored" (`src/_astro/src/components/game/grain-sale-wizard.tsx:249-252`, `src/_astro/src/game/sale-estimate.ts:36-144`). The sale gate names the first blocking check in engine order and honestly prints "Not checked" where the observation publishes nothing (`src/_astro/src/components/game/sale-gate-banner.tsx:23-28,134-138`). What is absent is the whole comparison the prompt is built around: no booked value, no ceiling marker, no floor field, no stale-outlet state, no cross-outlet parity view, and no per-sale NAV before/after. The student can see that the quote pays, but cannot point at the row where the booked number lost to it, because the booked number is never shown.

## What the prompt asks for

- Payable is the lower of booked value and the graded engine quote; a zero quote pays zero.
- A caller floor above the quote is ignored, echoed in the receipt, and never paid.
- Canonical grade discounts apply from the lot's graded quality, not from a label typed at sale.
- Elevator, direct and spot outlets price the same graded lot consistently, differing only by documented fees.
- A quote that can no longer settle is marked stale and cannot be used.
- Cash, receivables and inventory never grow by the forged amount, and the NAV statement shows the real per-sale delta.
- The ticket teaches: the student can point at the row where the booked number lost to the quote.
- Controls: an optional floor field with the live quote beside it, an outlet picker with quote, fees and a stale badge, and a quantity stepper bounded to the lot.
- A preview pinning booked, quote, each discount, freight and net, with the ceiling marked and the floor's fate stated before confirm.
- An in-dialog receipt kept after selling with every row, the ignored floor if any, and the NAV delta.
- No raw tool name, JSON or lot id on a player surface; the lot and outlet are named in farm words.
- Empty state, warnings for zero quote and freight-heavy nets, and a 360 px, axe-clean layout with tabular numbers.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ceiling is the lower of booked and quote | no | no | no | Estimate shows net quote and one haircut line only `src/_astro/src/game/sale-estimate.ts:36-44,106-115`; no booked value or ceiling anywhere |
| Zero quote pays zero and says so | no | no | no | No zero-quote warning; net quote rendered directly `src/_astro/src/game/sale-estimate.ts:115`; "Estimate only" note `src/_astro/src/components/game/grain-sale-wizard.tsx:160-163` |
| A caller floor is ignored and echoed | partial | partial | partial | No floor field `src/_astro/src/components/game/grain-sale-wizard.tsx:176-241`; "price field you type is ignored" `:249-252`; `ignoredArgs` shown only in the receipt `src/_astro/src/components/game/outcome-banner.tsx:16,305-306` |
| Grade discounts come from lot state | partial | partial | no | Grade discount row built from `lot.gradeDiscountRate` `src/_astro/src/game/sale-estimate.ts:42,48-56`; standing from `lot.buyerStandingMultiplier` `:43,57-65` |
| Outlets price the same graded lot consistently | partial | partial | no | Channel buttons from available `sell_*` actions `src/_astro/src/components/game/grain-sale-wizard.tsx:18,67-70,258-270`; no side-by-side parity view, fees not itemized |
| Stale quote is marked and cannot settle | no | no | no | No stale state in the wizard or market desk; desk states nothing is re-quoted client-side `src/_astro/src/components/game/market-desk.tsx:140-141` |
| NAV statement with the sale delta | partial | partial | no | NAV breakdown and residual `src/_astro/src/components/game/finance-desk.tsx:1432-1453`; asset/liability ledgers `:907-911`; no per-sale before/after |
| Ticket reconciles every row to the net | partial | partial | partial | `SettlementTicket` in the preview `src/_astro/src/components/game/grain-sale-wizard.tsx:128-132`; rows `src/_astro/src/game/sale-estimate.ts:45-121`; haircut explanation `:28-35` |
| Post-sale ticket with full rows | partial | partial | partial | Generic in-dialog receipt prints outcome and `*Cents` details; no itemized persisted ticket with discount rows |
| Quantity bounded to the lot | yes | partial | no | Parsed quantity rejected above `lot.quantity` `src/_astro/src/components/game/grain-sale-wizard.tsx:72-85`; input `min/max` `:217-229`; inline error `:230-239` |
| Optional floor with live quote beside it | no | no | no | No floor control; only the generic "ignored" sentence `:249-252` |
| Buyer standing visible beside the quote | partial | partial | no | Band, score, multiplier `src/_astro/src/components/game/buyer-card.tsx:66-69`; delivery standing and payment record read "Not published" `:45-46,55-57` |
| Sale gate names the first blocking check | yes | yes | partial | Ordered blocks with status words `src/_astro/src/components/game/sale-gate-banner.tsx:23-28,98-129`; "first block is what a sale would refuse on" `:134-138` |
| Lot and outlet named in farm words | partial | partial | partial | Lot id rendered in `font-mono` `src/_astro/src/components/game/grain-sale-wizard.tsx:199`; counterparty id in a badge `:281-282`; sale family naming `:20-40` |
| Empty state | yes | n/a | n/a | "No saleable lots in storage." `src/_astro/src/components/game/grain-sale-wizard.tsx:182-185` |

## Gaps

- **No booked value or ceiling on any surface.** `estimateSale` starts from the engine's `basePriceCentsPerUnit` and `netQuoteCentsPerUnit` and folds the gap into one opaque "Haircut (engine quote)" line (`src/_astro/src/game/sale-estimate.ts:28-44,106-114`). The wizard renders that estimate verbatim (`src/_astro/src/components/game/grain-sale-wizard.tsx:71,123-174`). The student can never see a booked number lose to a quote, because the booked number is not projected at all.
- **No floor field.** The wizard's two steps are Lot and Channel (`src/_astro/src/components/game/grain-sale-wizard.tsx:106-109`); the only quantity-like input is bounded to the lot (`:217-229`). The prompt's central moment — a typed floor above the quote being marked ignored — has no control to act on. The "price field you type is ignored" sentence (`:249-252`) teaches the rule but gives no rehearsal.
- **Ignored arguments are post-hoc only.** `ignoredArgs` is a field on the outcome record (`src/_astro/src/components/game/outcome-banner.tsx:16`) read into the evidence strip (`:305-306`); it never appears in the pre-commit preview, so the floor's fate cannot be stated before confirm.
- **No stale-quote state.** No outlet card carries a stale badge and no quote carries an age. The market desk explicitly says "Nothing is re-quoted client-side" (`src/_astro/src/components/game/market-desk.tsx:140-141`), which is honest but leaves the "stale quote cannot settle" lesson without a surface.
- **No cross-outlet parity.** The wizard lists whatever `sell_spot`, `sell_direct` and `sell_product` actions are available as flat buttons (`src/_astro/src/components/game/grain-sale-wizard.tsx:18,67-70,258-270`); each channel's fees are not itemized, so the student cannot see that the same graded lot prices consistently and differs only by fees.
- **No per-sale NAV delta.** The finance desk shows a standing NAV breakdown and a residual (`src/_astro/src/components/game/finance-desk.tsx:1432-1453`) but never a before/after for one sale; a forged increase would not be visible as a mismatch.
- **Freight is absent from the estimate.** Rows stop at net quote and gross at base price (`src/_astro/src/game/sale-estimate.ts:115-121`); there is no freight line even though elevator hauling is a known cost.
- **Ids lead.** The lot is rendered as a `font-mono` id (`src/_astro/src/components/game/grain-sale-wizard.tsx:199`) and counterparties as id badges (`:281-282`), conflicting with the acceptance criterion that the lot be named in farm words.
- **The gate cannot show all needed checks.** Contract, buyer residue test and traceability are `not-published` by design (`src/_astro/src/game/sale-estimate.ts:194-201,215-235,288-294`), so a "sale gate" that refuses on a hidden check would still read as "Not checked".

## Proposed UX

Reuse the existing **ChoreWizard** shell, **SettlementTicket**, **SaleGateBanner**, **BuyerCard** and the action dialog's receipt stage — no new desk.

- **Sale preview with a ceiling bar.** Two markers above the ticket: `Booked $9,600 (your estimate)` and `Quote $6,240 (graded)`. Under the bar, in words: `Pays $6,240 - the quote is lower`. Booked carries an `estimate` chip; the quote carries `settled at delivery`. The bar has a text equivalent, not just a length.
- **Rows under the bar.** Gross quote, grade discount (`US No. 2 · -8%`), standing multiplier, moisture, dockage, bin mixing, freight, fees, net — each with unit and reason. Where a row is not published, print `not published` with the reason, never a guess (`src/_astro/src/game/sale-estimate.ts:28-35` already justifies the single engine-quote haircut).
- **Floor field, optional and empty by default.** `Your floor (cents)` with the live quote beside it. Above the quote it reads `ignored - the quote pays` before confirm, and the in-dialog receipt shows it struck through with `ignored`, reusing the `ignoredArgs` strip (`src/_astro/src/components/game/outcome-banner.tsx:305-306`).
- **Outlet cards** one per channel with quote, grade, basis, freight and fees; a stale card is disabled with a `Refresh quote` action and the quote's age. Where the engine does not publish an age, say `quote age not published`.
- **Post-sale ticket in the dialog.** Published rows, net, `NAV before $310,200 → after $316,440 (+$6,240)`, and a link to the lot; kept until dismissed. The NAV delta comes from the server, never recomputed in the client.
- **Price-correction journal line**, in plain words: `Your $9,600 floor was ignored; the quote of $6,240 paid.` linked to the ticket.
- **Zero-quote warning:** `This outlet quotes zero for this lot. Selling here pays nothing. Try another outlet or store it.` and a freight warning when freight eats most of the net.
- **Naming.** `Corn · US No. 2 · Bin 3` leads; the lot id moves to a hover title. Buyers are named rather than shown as `counterpartyId` badges.
- Primary flow: notice the lot passport's booked value beside a live quote → pick a channel and quantity → read the ceiling bar and discount rows → optionally try a floor and see it marked ignored → confirm → read the ticket with the NAV delta → plan store, reroute or accept.

## Data and server needs

- Publish `bookedValueCents` per lot and the settlement's chosen ceiling (`settledValueCentsPerUnit`, `gradeAdjustedMarketPriceCents`) so the preview and receipt can show both numbers and mark the lower one.
- Carry the floor argument's fate (`ignoredArgs`) from the handler result into the pre-commit preview, not only the receipt (`src/_astro/src/components/game/outcome-banner.tsx:16,305-306`).
- A quote-expiry or staleness field per outlet quote so the board can mark a quote that can no longer settle.
- Per-sale NAV before/after, or the ledger postings attributable to the sale, so the statement can reconcile the delta; the current NAV view has only a residual (`src/_astro/src/components/game/finance-desk.tsx:1450-1453`).
- Outlet parity data: the same lot, grade and unit priced per channel with each fee named.
- Freight and fee rows on the sale estimate.
- Redaction: counterparty ids and lot ids may live in hover titles for disambiguation but must not be primary labels; no caller-supplied price field should ever be echoed as authoritative.

## Accessibility

- Keyboard path: outlet cards → wizard → ticket in reading order; the ceiling bar has a text equivalent, not just length.
- Gains and losses use an arrow plus a sign plus a label, never green and red alone.
- Money uses cents with grouped digits and a currency label; quantities carry bushels or tonnes; all numbers are tabular (`tabular-nums` already used in the wizard at `src/_astro/src/components/game/grain-sale-wizard.tsx:151,201`).
- Reduced motion: count-ups jump to the settled value; ticket rows appear in reading order.
- Plain language: "basis", "freight", "discount" and "haircut" are explained on first use.
- At 360 px the ceiling bar becomes two labelled numbers with the winner in words; ticket rows stack; sell and cancel are at least 44 px (the channel buttons are `size="sm"` today, `src/_astro/src/components/game/grain-sale-wizard.tsx:260-267`).
- Axe: the ceiling bar's accessible name states both values and which one pays; no serious or critical violations with the preview open.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a quote and a net, and quality changes what is paid.
- **Likely misconception:** the number you type is the price, or the highest posted quote is the best sale. The ceiling bar and the discount rows correct both.
- **First success:** watch a padded floor get ignored and the ticket pay the honest quote.
- **Teaching order:** quote → grade discount → freight → floor ignored → cross-outlet comparison → NAV reconciliation.
- **Safe practice:** practice mode with one channel and a preview that can be cancelled; selling is never forced.

## Usability risks

- **Booked value is read as a promise** - prevention: label it an estimate and place it under the ceiling bar; recovery: the ticket shows what actually paid.
- **An ignored floor goes unnoticed** - prevention: list ignored arguments in a dedicated preview row and a dedicated receipt row; recovery: the journal keeps the correction.
- **A stale quote settles a sale** - prevention: mark stale quotes and refuse settlement; recovery: refresh from the board.
- **Trust risk: a NAV bucket grows by the forged amount** - prevention: show before/after per bucket for the selected sale; recovery: the sale link opens the ticket.
- **A disabled outlet hides why** - prevention: the stale badge names the age and offers refresh; recovery: the board keeps the last quote with its age.
- **A zero-value row is read as missing** - prevention: print `0` with its unit, or `not published` with the reason; recovery: the ticket reconciles every row to the net.
- **Quantity above the lot is silently rounded** - prevention: the bound and inline error (`src/_astro/src/components/game/grain-sale-wizard.tsx:230-239`) stay visible; recovery: the field retains the attempted value with the maximum named.

## Emotional experience and pacing

- **Before:** swagger — this time the number is yours.
- **During:** friction as the ceiling bar refuses to move and the discount rows appear.
- **After:** sober respect, then confidence once the net is understood.
- **Peak and ending:** the peak is the ceiling bar settling on the quote; the ending is a reconciled NAV statement. Remove the feeling that prices are arbitrary.

## Juice and feedback moments

- **Ceiling bar settles** (level 1): the bar marks the lower value and the ticket adopts it; reduced motion: static bar with both numbers; sound: none.
- **Ticket settles** (level 2): rows settle top to bottom and the net counts to its final value; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Held exploit: the forged value is paid** (level 3): a static "Finding: settlement exceeded the quote" banner holds the row until acknowledged; reduced motion: same banner; sound: none — this must not feel like a win.

## Open questions

- Should booked value be visible to a student at all, or only to the engine — and if visible, who authors it?
- Does one richly itemized outlet teach the ceiling better than three outlets to compare?
- Should an impossible floor be a hard error or a silent ignore with a receipt?
- At what point does the engine consider a quote stale, and is that field publishable without leaking bid data?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Payable is the lower of booked value and the graded quote, and a zero quote pays zero.
- [ ] A caller floor above the quote is ignored and echoed, never posted.
- [ ] Grade discounts are applied from lot state, not from a caller label.
- [ ] Elevator, direct and spot outlets price the same graded lot consistently, with fees named.
- [ ] No cash, receivable or NAV bucket grows by the forged amount, and the sale's NAV delta is shown.
- [ ] The outlet board and ticket show no raw tool name, JSON or lot id; the outlet and lot are named in farm words.
- [ ] Price, quantity and freight carry units and bounds, the floor is optional and defaults empty, and every number is tabular.
- [ ] The preview shows booked, quote, discounts and net with the ceiling marked, and the ticket keeps an ignored floor visible.
- [ ] The sale ends in an in-dialog receipt whose NAV delta matches the ticket, never the forged invoice.
- [ ] At 360 px the ticket has no horizontal overflow, and axe reports no serious or critical violations with the preview open.

## Core dependencies (out of scope)

- Lot settlement pricing and the quality adjustment are engine authority; the UI displays only the quote and net it publishes.
- The canonical grade discount table and the `Math.min` ceiling are engine behavior with live callers.
- NAV and the run score are computed by the engine; the UI never re-derives them.
- The dispatcher records ignored arguments; the UI displays that record but does not decide it.
- Publishing booked value, a ceiling decision, quote staleness, freight rows and per-sale NAV deltas are server projection changes; until then the UI shows an honest unavailable state instead of a UI estimate.
