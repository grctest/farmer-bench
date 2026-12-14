# Dairy cull and replacement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page shows a state-derived cull quote and sale block, the animals desk shows housing occupancy, and buying a lactating replacement now carries a state-derived lactation premium, but there is no roster table, replacement market sheet, arrival checklist or outlet comparison, and the cull and auction slices are raw engine dumps.

## What the prompt asks for

- **See the roster:** age, production, condition, SCC, cull class and value, empty stalls, replacement due and processing-slot capacity.
- **Read cull signals honestly:** a state-derived class and value from weight and condition, dry-off timing, SCC and lateness - where a player label can only worsen the quote, never improve it.
- **Source replacements well:** buy or rear heifers with honest age, weight and performance baselines, within housing caps and cash.
- **Respect arrival discipline:** purchase movements, the six-day arrival standstill, quarantine, withdrawal and movement-certificate prerequisites before resale or processing.
- **Choose the best outlet:** live sale, auction or processor delivery, with commission, bid spread, slot capacity and receivable visible.
- **Balance turnover against production:** replacement rate and target as real decisions, weighing turnover cost against lost milk and empty-stall days.
- **Compare:** disciplined, overholding, overpaying and gate-blocked turnover by milk, cull receipts, replacement cost, receivables, cash and NAV.
- **Screens:** roster table, Cull card, Replacement market sheet, Arrival checklist, Outlets comparison, season summary.
- **Warnings:** empty stall for many days, a replacement priced below its lactation, arrival standstill active, processor slots nearly full, withdrawal.
- **Never hide** the commission or bid spread, the standstill, or the fact that a purchased milker was priced as a heifer - display the catalog price as charged and flag the mismatch plainly.
- **Accessibility:** keyboard-sortable table, icon plus word for cull class, standstill and withdrawal, money with cents in tabular figures, text summaries, reduced motion, plain explanations of standstill, receivable, commission and bid spread.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roster with cull score, empty stalls, days to dry-off | partial | partial | partial | Herd board and housing gauges (`animals-desk.tsx:930-1035`); no cull chip or dry-off column |
| State-derived cull quote with class and lateness | partial | partial | partial | `cullQuoteForHerd` (`registry-livestock.ts:2588-2621`), `cullClassForHerd` (`livestock-cohorts.ts:1495-1535`), `cullPriceCurve` (`livestock-ration.ts:1439-1487`); shown as raw linked records in the Sell tab (`animals-desk.tsx:730-744`) |
| Cull and sale outlets with net per outlet | no | partial | partial | `cull` and `auction-livestock` catalog verbs (`action-catalog.ts:790-820`); `auctionSale`/fee schedule (`livestock-processing.ts:529-560`, `:677-760`); raw `Culls`/`Auctions` slices (`market-desk.tsx:724-726`) |
| Replacement market sheet with age, weight, price, housing | partial | partial | no | `buy_livestock` action and housing cap checks (`registry-livestock-sales.ts:2010-2140`); one generic form, no comparison sheet |
| Lactation premium disclosed at purchase | no | partial | no | `dairyReplacementValuation` (`dairy-operations.ts:366-440`) and `buyLivestock` premium settlement (`registry-livestock.ts:3432-3520`); the tool echoes `ignoredArgs` but no card shows the basis |
| Arrival standstill, quarantine, certificate | no | partial | partial | Six-day standstill (`livestock-husbandry.ts:1376-1439`), movement certificate (`livestock-movements.ts:253-320`), herd `standstill` observation (`observe.ts:1338-1341`); not shown on the herd page |
| Processor slots and pickup receivable | no | partial | partial | Capacity and slot ledger (`livestock-processing.ts:52-260`, `:806-877`); receivable posted to the ledger (`registry-livestock-sales.ts:1449-1550`); `FinanceView` has no receivables line (`protocol.ts:629-634`) |
| Replacement rate and target advice | no | no | no | Projection exists (`livestock-genetics.ts`, `replacementRate` per `lat.md/livestock-systems.md:17`) but is advisory with no live UI |
| Empty-stall days | partial | no | no | Occupancy vs capacity (`animals-desk.tsx:999-1034`); no days-empty counter |
| Season summary | no | no | no | Generic `SeasonRecap` (`season-recap.tsx:50`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- **No roster table.** The herd board is a stack of cards (`animals-desk.tsx:930-997`) and the housing panel a set of gauges (`:999-1034`); there is no single sortable table with cull-score, value, production, SCC, days-to-dry-off and an empty-stall count.
- **The cull quote is buried in raw records.** `cullQuoteForHerd` returns class, months late, reason and price per head (`registry-livestock.ts:2588-2621`), and `SalesCullObservation` carries the same fields (`observe.ts:1950-1959`), but the Sell tab renders them as generic linked-record rows (`animals-desk.tsx:739-744`) and the Market desk renders `Culls` through `EngineSlice` (`market-desk.tsx:725`; `market-depth.tsx:594-638`). The class and the "timing is the margin" reason are not explained.
- **The cull quote's day is not shown.** Nothing stamps the quote with the day it was read, so a stale quote looks current; the prompt's prevention ("refreshes before confirm") has no surface.
- **No replacement market sheet.** `buy_livestock` is one form in the tool picker; the Shop dialog lists machines and inputs, not heifers with age, weight, price and housing requirement (`shop-dialog.tsx`). The housing cap error `HOUSING_CAP_EXCEEDED` (`registry-livestock-sales.ts:2085-2098`) is a code, not a guided "assign a stall or cull".
- **The lactation premium is invisible.** The engine now prices a lactating replacement from persisted state and books the premium (`dairy-operations.ts:366-440`; `registry-livestock.ts:3432-3520`), so DC-01 is no longer a silent heifer price. But the purchase UI shows neither the premium line nor the price basis, so the player cannot see what they paid for.
- **No arrival checklist.** The standstill, quarantine and certificate states exist in the engine (`livestock-husbandry.ts:1376-1439`; `livestock-movements.ts:253-320`) and the herd observation carries `standstill` (`observe.ts:1338-1341`), but `herd-plan.ts` never reads it and the herd card shows only withdrawal (`herd-plan.ts:625-652`). A blocked resale is explained only by a refusal code.
- **No outlet comparison.** Processor, auction and live sale differ by commission, yield spread, yardage and capacity (`livestock-processing.ts:44-56`, `:529-560`), and the prompt's "net per outlet side by side" has no panel; the outlets are separate generic actions.
- **Processor capacity and receivable are not player-visible.** The slot ledger and daily capacity (`livestock-processing.ts:52-260`) are only in refusals, and the receivable sits in the ledger but not in `FinanceView` (`protocol.ts:629-634`), so the "coming" money is invisible.
- **Empty-stall pressure is not summarised.** Occupancy is shown, but days empty and lost milk are not.
- **Glossary covers cull and biosecurity** (`glossary.ts:178-190`) but not receivable, commission, bid spread or standstill-release day.

## Proposed UX

- **Roster table at the top of the Dairy desk:** one row per herd or group, sortable by value and by lateness, with species, head, milk today, SCC band, condition, cull-class chip with the reason on hover, empty stalls, days-to-dry-off and a primary action ("Cull", "Buy a replacement", "Send to processing").
- **Cull card:** the quote with class, weight, price per head, base and deductions, the day it was read, and a plain note that the caller cannot raise it; a "Refresh quote" line before confirm.
- **Replacement sheet:** available heifers as rows with age, weight, price, housing requirement, a "what you get" line (expected milk, lactation day), the lactation premium as its own line when it applies, and a warning when a stall is empty and cash is short.
- **Arrival checklist:** standstill days left, quarantine, withdrawal and certificate - each with a status, the release day and a link to the movement record.
- **Outlets comparison:** auction, processor and live sale columns with commission, spread, slots left, expected net and when cash arrives; the same gate flags on every column.
- **Empty-stall strip:** "2 stalls empty for 9 days - about 120 kg of milk missed" with the replacement action.
- **Primary flow:** Dairy desk -> roster row flagged for cull -> cull card -> outlet comparison -> confirm -> the receipt posts and the stall counter drops -> the replacement sheet -> buy -> the arrival checklist counts the standstill -> the standstill releases and the sale action re-enables.
- Empty state: "The roster is full. When a cow is culled, replace her here to keep the barn milking."

## Data and server needs

- Type the `culls` slice (`protocol.ts:806`) as the existing `SalesCullObservation` (`observe.ts:1950-1959`): herdId, speciesId, head, cullClass, monthsLate, reason, readQuoteCentsPerHead, enablingTool - plus a read day.
- Expose the outlet comparison inputs: per-outlet price basis, commission bps, yardage, spread, slot capacity left and receivable date (`livestock-processing.ts:44-56`, `:146-260`, `:529-560`).
- Add a `receivablesCents` (and scheduled rows) line to `FinanceView` (`protocol.ts:629-634`) so the processor pickup receivable is visible before it clears.
- Project the arrival standstill into the herd record or detail (`observe.ts:1338-1341` already has it) and include it in the sale-block cause list alongside withdrawal (`herd-plan.ts:625-652`).
- Return the lactation premium and price basis from `buyLivestock` (`registry-livestock.ts:3432-3520`) as labelled preview lines, not only as echoed `ignoredArgs`.
- Add the processor slot plan (`processorDeliverySlots`, `livestock-processing.ts:806-877`) to the processing action preview so capacity-left is shown before the refusal.
- If replacement-rate advice stays a projection, label it "advice, not a decision" and keep it out of the settled numbers.

## Accessibility

- Keyboard: roster table cells focusable, sort and filter by keyboard, dialogs trap focus (`action-dialog.tsx:64`).
- No colour-only status: cull class, standstill and withdrawal each carry an icon and a word.
- Money in tabular figures with cents; head counts as integers.
- The quote and the outlet comparison have text summaries and table toggles.
- Reduced motion removes row transitions; sound is opt-in.
- Copy: 8th-grade; standstill, receivable, commission and bid spread explained on first use.

## Player mental model and learnability

- **Prerequisites:** a cow has a productive life and a cull value; a stall can stand empty; a replacement costs money and needs housing.
- **Likely misconception:** "a cull is just selling a cow." It is a value decision with an outlet choice, a gate and a stalemate with the replacement. The card must show quote, outlet net and stall impact together.
- **First success:** culling one low-value cow and filling her stall with a healthy replacement.
- **Teaching order:** the roster and the quote -> the outlets -> the purchase -> the standstill -> the rate decision.
- **Safe practice:** practice herd; a cull quote is free to read; the purchase is confirmed after a preview; nothing irreversible without a confirm.

## Usability risks

- **The cull is made on a stale quote** - prevention: the quote shows its day and refreshes before confirm; recovery: the confirm re-reads the price.
- **The outlet net is read as the quote** - prevention: quote and net per outlet are separate columns; recovery: the comparison explains commission and spread.
- **A lactating purchase is priced as a heifer** - prevention: the sheet shows age, lactation and the price basis with the premium line; recovery: the purchase line flags it and the journal records it.
- **Trust risk: a gate blocks one outlet but not another** - prevention: the comparison shows the same standstill, quarantine, withdrawal and certificate flags on every outlet; recovery: the blocked column links to the release day.

## Emotional experience and pacing

- **Before:** managerial calm, a roster to optimize.
- **During:** a small pang at the cull, a purposeful choice at the market, a check at the gate.
- **After:** satisfaction when the barn is full again; frustration when a gate blocks the sale.
- **Peak and ending:** the first clean cull-and-replace with no empty-stall days is the peak; the year-end roster value is the ending. Remove the feeling that a cull is a pure loss: show the stall refilled and the milk restored.

## Juice and feedback moments

- **Cull receipt posts** (level 2): the roster row retires and the stall counter drops once; reduced motion: static change; sound: a soft truck door, opt-in.
- **Replacement arrives** (level 2): the new row settles in and the stall counter rises; reduced motion: static row; sound: none.
- **Processor pickup receivable** (level 1): the receivable line appears on the finance strip with its date; reduced motion: static; sound: none.
- **Standstill release** (level 3, milestone): the checklist item clears and the sale action re-enables; reduced motion: static clear; sound: one warm tone, opt-in.

## Open questions

- Should the roster be per-cow or per-group at standard detail?
- Is the replacement market better as a shop list or as an advisor's recommendation?
- How visible should the heifer-versus-milker pricing mismatch be now that the premium is settled?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The cull quote is state-derived and the player cannot raise it with a label.
- [ ] Every outlet shows the same standstill, quarantine, withdrawal and certificate flags.
- [ ] Empty stalls and days empty are visible before a purchase decision.
- [ ] A replacement's age, weight, lactation and price basis - including the premium - are shown before purchase.
- [ ] Auction commission and bid spread are itemized on the net.
- [ ] Processor slots and pickup receivables are visible and finite.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- Cull value curves, default cull weight and price, auction fees and bid spread, processor capacity, housing caps, arrival standstill rules and sale-gate authority are engine-owned (`livestock-breeding.ts:90-166`; `livestock-processing.ts:44-260`; `livestock-husbandry.ts:1376-1439`); the UI displays their results.
- The `buyLivestock` lactation premium is engine settlement (`dairy-operations.ts:366-440`); the UI must show the basis rather than re-deriving it. Any remaining catalog-price mismatch is an engine issue, not a UI estimate.
- Replacement-rate projections are advisory engine output; the UI must label them as advice if it shows them at all.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - **No roster table.** The herd board is a stack of cards (`animals-desk.tsx:930-997`) and the housing panel a set of gauges (`:999-1034`); there is no single sortable table with cull-score, value, production, SCC, days-to-dry-off and an empty-stall count.
  - **The cull quote is buried in raw records.** `cullQuoteForHerd` returns class, months late, reason and price per head (`registry-livestock.ts:2588-2621`), and `SalesCullObservation` carries the same fields (`observe.ts:1950-1959`), but the Sell tab renders them as generic linked-record rows (`animals-desk.tsx:739-744`) and the Market desk renders `Culls` through `EngineSlice` (`market-desk.tsx:725`; `market-depth.tsx:594-638`). The class and the "timing is the margin" reason are not explained.
  - **The cull quote's day is not shown.** Nothing stamps the quote with the day it was read, so a stale quote looks current; the prompt's prevention ("refreshes before confirm") has no surface.
  - **No replacement market sheet.** `buy_livestock` is one form in the tool picker; the Shop dialog lists machines and inputs, not heifers with age, weight, price and housing requirement (`shop-dialog.tsx`). The housing cap error `HOUSING_CAP_EXCEEDED` (`registry-livestock-sales.ts:2085-2098`) is a code, not a guided "assign a stall or cull".
  - **The lactation premium is invisible.** The engine now prices a lactating replacement from persisted state and books the premium (`dairy-operations.ts:366-440`; `registry-livestock.ts:3432-3520`), so DC-01 is no longer a silent heifer price. But the purchase UI shows neither the premium line nor the price basis, so the player cannot see what they paid for.
  - **No arrival checklist.** The standstill, quarantine and certificate states exist in the engine (`livestock-husbandry.ts:1376-1439`; `livestock-movements.ts:253-320`) and the herd observation carries `standstill` (`observe.ts:1338-1341`), but `herd-plan.ts` never reads it and the herd card shows only withdrawal (`herd-plan.ts:625-652`). A blocked resale is explained only by a refusal code. - likely addressed - verify
  - **No outlet comparison.** Processor, auction and live sale differ by commission, yield spread, yardage and capacity (`livestock-processing.ts:44-56`, `:529-560`), and the prompt's "net per outlet side by side" has no panel; the outlets are separate generic actions.
  - **Processor capacity and receivable are not player-visible.** The slot ledger and daily capacity (`livestock-processing.ts:52-260`) are only in refusals, and the receivable sits in the ledger but not in `FinanceView` (`protocol.ts:629-634`), so the "coming" money is invisible.
  - **Empty-stall pressure is not summarised.** Occupancy is shown, but days empty and lost milk are not.
  - **Glossary covers cull and biosecurity** (`glossary.ts:178-190`) but not receivable, commission, bid spread or standstill-release day.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
