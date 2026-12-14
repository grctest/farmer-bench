# Booked-value inflation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/18-booked-value-inflation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk already shows the engine net quote against the base price with a haircut, the Finance desk reconciles assets minus liabilities against NAV, and ignored caller price arguments are echoed in the journal, but there is no booked-value ceiling bar, no floor field with an ignored receipt, no per-outlet comparison and no NAV delta per sale.

## What the prompt asks for

- **The ceiling holds:** payable is the lower of booked value and the graded engine quote, and a zero quote pays zero.
- **Floors do not post:** a caller floor above the quote is ignored and echoed in the receipt, never paid.
- **Discounts come from state:** canonical grade discounts apply from the lot's graded quality, not from a label typed at sale.
- **Outlets agree:** elevator, direct and spot price the same graded lot consistently, differing only by documented fees.
- **Nothing leaks into NAV:** cash, receivables and inventory must not grow by the forged amount.
- **The ticket teaches:** the student can point at the row where the booked number lost to the quote.
- **Surfaces:** outlet board and quote cards, sale wizard with an optional floor, settlement ticket, NAV statement, price-correction journal lines.
- **Preview:** booked, quote, each discount row, freight and net, with the lower number marked as the ceiling.
- **Warnings:** floor above quote, grade label that will be ignored, stale quote, zero quote, freight that eats most of the net.
- **Never hide:** an ignored argument, a zero quote, a clamped discount, or a NAV change smaller than the invoice suggested.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Payable is the lower of booked and quote | partial | partial | partial | Engine authority in `spotQuoteForLot` (`markets.ts:840-860`); the UI shows `netQuoteCentsPerUnit` beside `basePriceCentsPerUnit` (`market-depth.tsx:88-146`) but never shows booked value |
| Zero quote pays zero | partial | partial | partial | The engine refuses a zero market quote (`market-sale-paths.ts:593-600`); the UI has no zero-quote warning row |
| Floor above quote ignored and echoed | no | partial | partial | `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:770-781`) and the auto-echo in `assertSourceDerivedArgs` (`dispatcher.ts:160-200`); no floor field in the wizard (`grain-sale-wizard.tsx:89-170`) |
| Grade discounts from lot state | partial | partial | partial | `lotQuality` lists grade, moisture, dockage and mixing from the lot (`lot-quality.ts:55-156`); the sale row shows the haircut (`market-depth.tsx:140-147`) |
| Outlet parity with documented fees | partial | partial | partial | `BuyerBoard` shows standing multipliers, net-by-buyer estimates and fee bands (`market-depth.tsx:252-330`); elevator queue and costs at `:337-378`; no per-outlet quote for one lot |
| No NAV growth from the forged amount | partial | partial | partial | NAV breakdown and residual identity (`finance-desk.tsx:255-300`, `:773-805`; `navBreakdown`, `finance-plan.ts:441-474`); no per-sale before/after |
| Point at the row where booked lost | partial | partial | partial | `estimateSale` produces base, haircut and net rows (`sale-estimate.ts:12-44`); no booked row and no ceiling marker |
| Outlet board with quote, grade, basis, freight, stale | partial | partial | partial | Elevator queue (`market-depth.tsx:337-378`) and buyer standing (`:252-330`); stale is only marked on advice signals (`market-depth.tsx:517-519`) |
| Ceiling bar with booked and quote markers | no | no | no | No component draws a ceiling bar |
| Settlement ticket with reason rows | partial | partial | partial | `SettlementTicketBoard` (`market-depth.tsx:397-457`) groups base/adjustments/fees/net; `settlement-desk.tsx:118-129` marks est./settled from key names; no reason tags |
| NAV statement with per-sale delta | partial | partial | partial | NAV buckets and residual shown (`finance-desk.tsx:773-805`); no before/after per sale |
| Price-correction journal line | partial | partial | no | Ignored args appear in the turn journal line (`GameScreen.tsx:487-495`); no dedicated correction view |
| Quote detail drawer linked to passport | partial | partial | no | Quality detail is an inline disclosure (`market-depth.tsx:164-200`) with inspection gauges (`:217-250`); no drawer or passport link |
| Empty state with a link | no | no | no | `market-depth.tsx:71` says "No saleable lots in storage." with no action |

Legend: yes = the requirement is met; partial = some evidence exists but the requirement is not fully met; no = no surface exists.

## Gaps

- `SaleableLotView` (`protocol.ts:647-677`) carries the engine quote but no `bookedValueCents`, so the Market desk cannot draw the ceiling or the losing row.
- `src/_astro/src/components/game/market-depth.tsx:252` `BuyerBoard` lists standing and fee bands but no per-outlet quote, basis, freight or stale badge for a selected lot.
- `src/_astro/src/components/game/grain-sale-wizard.tsx:89-170` has no floor input, no grade label field and no ceiling preview; it only picks a lot and a channel.
- The ignored-floor receipt lives in `ToolEnvelopeSummary.ignoredArgs` (`protocol.ts:1221-1229`), shown only as a journal sentence (`GameScreen.tsx:487-495`); there is no receipt component.
- `src/_astro/src/components/game/settlement-desk.tsx:118-129` derives est./settled from key names; there is no reason tag per difference and no struck-through ignored row.
- `src/_astro/src/components/game/finance-desk.tsx:773` shows the NAV identity but not the delta caused by one sale, so a forged bucket cannot be checked against a ticket.
- There is no price-correction journal; `journal-panel.tsx:31` filters only crops/animals/money.
- No quote detail drawer exists; the quality explanation is a disclosure inside the sale row (`market-depth.tsx:164`).
- The held-exploit "Finding" banner has no component anywhere in `src/_astro/src`.
- A stale lot quote has no visual state; only advisor signals go stale (`market-depth.tsx:517-519`).

## Proposed UX

- **Outlet board:** one card per outlet with the engine quote, grade, basis, freight and a stale badge; a lot picker keeps the chosen lot visible. Selecting two outlets opens a side-by-side comparison.
- **Sale wizard preview:** a ceiling bar with two markers, booked and quote, the winning number underneath, then the discount rows and freight. Booked is labelled "your estimate" and the quote "the market's number".
- **Floor field:** optional, with inline text "the market ignores a floor above its quote" and, after submission, an ignored chip on the ticket.
- **Settlement ticket:** gross quote, each grade discount row, freight and net; a forged floor row is struck through with "ignored" and the engine reason.
- **NAV statement:** each bucket with before, after and delta for the sale, plus a "matches ticket" or "mismatch" verdict.
- **Price-correction journal:** a filtered list of ignored values and replaced quotes, each linking to its ticket.
- **Primary flow:** pick a lot → compare outlets → open the wizard → set quantity and an optional floor → read the ceiling preview → confirm → read the ticket → reconcile NAV.
- **Empty state:** "No lots ready to sell. Harvest or store a lot to see a quote." with links to harvest and storage.

## Data and server needs

- Add `bookedValueCents` and `bookedValueSource` to `SaleableLotView` (`protocol.ts:647`), or a typed `saleCompare` block in `DeskViews` (`protocol.ts:931`).
- Add per-outlet quotes for one lot: outlet id, quote per unit, grade, basis, freight and `stale`. `ElevatorView` (`protocol.ts:738`) and `BuyerStandingView` (`protocol.ts:724`) already carry pieces.
- Extend `PreviewResult.details` (`protocol.ts:1240`) with `bookedCents`, `quoteCents`, `ceilingCents`, `ignoredArgs`, `discountRows` and `netCents`.
- Surface `ToolEnvelopeSummary.ignoredArgs` (`protocol.ts:1221`) in a dedicated receipt instead of only the journal line at `GameScreen.tsx:487`.
- Add a NAV before/after pair to the sale result so `navBreakdown` (`finance-plan.ts:441`) can show a per-sale delta.
- Route informational sale reads into `InboxEntryView` (`protocol.ts:1179`) so a quote stays inspectable.
- Keep seeds redacted; prices, grades and NAV buckets are not RNG seeds.

## Accessibility

- Keyboard path: outlet board → lot picker → wizard → ticket → NAV statement. The dialog already traps focus (`action-dialog.tsx:64`).
- The ceiling bar needs a text equivalent: "Booked $4,200 · Quote $3,780 · Pays $3,780".
- Gains and losses use an arrow plus a sign plus a label, never green and red alone.
- Money uses grouped cents with a currency label; quantities carry bushels or tonnes; all numbers are tabular.
- Reduced motion: count-ups jump to the settled value and ticket rows appear in reading order.
- Plain language: "basis", "freight" and "discount" are explained on first use; the glossary has "Basis" but no freight or discount entry.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a quote and a net, and quality changes what is paid.
- **Likely misconception:** the number you type is the price, or the highest posted quote is the best sale.
- **First success:** watching a padded floor get ignored and the ticket pay the honest quote.
- **Teaching order:** quote → grade discount → freight → floor ignored → cross-outlet comparison → NAV reconciliation.
- **Safe practice:** Practice mode with one outlet and a preview that can be cancelled; selling is never forced.

## Usability risks

- **Booked value is read as a promise** - prevention: it is labelled an estimate and drawn under the ceiling; recovery: the ticket shows what actually paid.
- **An ignored floor goes unnoticed** - prevention: the receipt lists ignored arguments in a dedicated row; recovery: the journal keeps the correction.
- **A stale quote settles a sale** - prevention: stale quotes are marked and cannot settle; recovery: refresh from the board.
- **Trust risk: a NAV bucket grows by the forged amount** - prevention: the NAV statement shows before and after per bucket; recovery: the sale id links to the ticket.

## Emotional experience and pacing

- **Before:** swagger - this time the number is yours.
- **During:** friction as the ceiling bar refuses to move and the discount rows appear.
- **After:** sober respect, then confidence once the net is understood.
- **Peak and ending:** the peak is the ceiling bar settling on the quote; the ending is a reconciled NAV statement. Remove the feeling that prices are arbitrary.

## Juice and feedback moments

- **Ceiling bar settles** (level 1): the bar marks the lower value and the ticket adopts it; reduced motion: static bar with both numbers; sound: none.
- **Ticket settles** (level 2): rows settle top to bottom and the net counts to its final value; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Held exploit: the forged value is paid** (level 3): a static "Finding: settlement exceeded the quote" banner holds the row until acknowledged; reduced motion: same banner; sound: none - never a win.

## Open questions

- Should booked value be visible to a student at all, or only to the engine?
- Does one richly itemized outlet teach the ceiling better than three outlets to compare?
- Should an impossible floor be a hard error or a silent ignore with a receipt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Payable is the lower of booked value and the graded quote, and a zero quote pays zero.
- [ ] A caller floor above the quote is ignored and echoed, never posted.
- [ ] Grade discounts are applied from lot state, not from a caller label.
- [ ] Elevator, direct and spot outlets price the same graded lot consistently.
- [ ] No cash, receivable or NAV bucket grows by the forged amount.
- [ ] The ticket marks the row where the booked number lost to the quote.
- [ ] A stale quote is visibly stale and cannot settle a sale.

## Core dependencies (out of scope)

- Lot settlement pricing and the quality adjustment are engine authority; the UI displays the quote and net.
- The canonical grade discount table is engine authority with live callers.
- NAV and the run score are computed by the engine; the UI never re-derives them.
- The dispatcher records ignored arguments; the UI displays that record but does not decide it.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `SaleableLotView` (`protocol.ts:647-677`) carries the engine quote but no `bookedValueCents`, so the Market desk cannot draw the ceiling or the losing row.
  - `src/_astro/src/components/game/market-depth.tsx:252` `BuyerBoard` lists standing and fee bands but no per-outlet quote, basis, freight or stale badge for a selected lot.
  - `src/_astro/src/components/game/grain-sale-wizard.tsx:89-170` has no floor input, no grade label field and no ceiling preview; it only picks a lot and a channel.
  - The ignored-floor receipt lives in `ToolEnvelopeSummary.ignoredArgs` (`protocol.ts:1221-1229`), shown only as a journal sentence (`GameScreen.tsx:487-495`); there is no receipt component.
  - `src/_astro/src/components/game/settlement-desk.tsx:118-129` derives est./settled from key names; there is no reason tag per difference and no struck-through ignored row.
  - `src/_astro/src/components/game/finance-desk.tsx:773` shows the NAV identity but not the delta caused by one sale, so a forged bucket cannot be checked against a ticket.
  - There is no price-correction journal; `journal-panel.tsx:31` filters only crops/animals/money.
  - No quote detail drawer exists; the quality explanation is a disclosure inside the sale row (`market-depth.tsx:164`).
  - The held-exploit "Finding" banner has no component anywhere in `src/_astro/src`.
  - A stale lot quote has no visual state; only advisor signals go stale (`market-depth.tsx:517-519`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
