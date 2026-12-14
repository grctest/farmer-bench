# Cull cow sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/45-cull-cow-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** `get_cull_quote`, `cull_livestock` and the live-sale path inside `manage_livestock action:sell` exist with a real class/lateness price curve, the shared sale gate and a transport-welfare multiplier, and the Herd page already has a Sell tab with a sale-block banner; but there is no cull candidate list, no quote factor breakdown, no gate row with clearing dates, no transport panel and no keep-versus-sell comparison.

## What the prompt asks for

- Culling framed as positive management skill: every cow has a reason to stay or go, and the recommendation carries that reason.
- The engine price curve (age, weight, condition, grade) shown as a readable quote with factor rows.
- Movement gates made real: withdrawal, standstill and disease controls block the sale with a reason and a date.
- Transport welfare affecting the outcome: a long hot haul costs money or is refused.
- A no-counterparty direct processor sale that settles cash without buyer negotiation.
- A Herd-screen "Cull candidates" card, a cull card per animal, a sale dialog and an inbox settlement.
- A ranked candidate list filterable by age, production and condition, each row with a reason and a quote.
- A keep action that dismisses a recommendation for N days with a reason.
- A settlement ticket (head, weight, grade, price, transport, net) that reconciles to the preview.
- An empty state that reassures: "No cull candidates. Your herd is young and productive."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cull candidate list with reasons | no | no | no | `slices.culls` carries class, reason and quote (`observe-views.ts:1119-1151`) but renders only as a flat `EngineSlice` count (`market-desk.tsx:725`, `market-depth.tsx:594-611`) |
| Per-animal cull card | partial | partial | no | Herd page Sell tab (`animals-desk.tsx:539-543`, `730-744`); no animal-level card, only herd rows (`animals-desk.tsx:937-994`) |
| Quote with factor rows | partial | partial | no | `get_cull_quote` returns multiplier and note (`quotes.ts:427-483`); no `*_plan.ts` reads it, so no factor table |
| Gate status with dates | partial | partial | no | `SaleBlockBanner` shows reason + days remaining (`animals-desk.tsx:299-313`); no clearing date, no standstill/TB cause link |
| Transport plan and welfare badge | no | no | no | Transport is fixed at standard 4 h and caller transport args are ignored (`animal-care.ts:1021-1054`) |
| Direct processor sale settles cash | yes | yes | partial | `cull_livestock` posts payout (`animal-care.ts:1064-1093`); `sellLivestock` uses engine cull value (`registry-livestock.ts:2720-2830`) |
| Keep instead / dismiss recommendation | no | no | no | No keep action in `action-catalog.ts` or the herd page |
| Sale preview (gross, transport, net) | partial | partial | no | `ActionDialog` renders engine preview details (`action-dialog.tsx:249-381`); no cull-specific preview |
| Settlement ticket | partial | partial | no | Generic `SettlementTicket` from preview details (`action-dialog.tsx:283-289`); no cull ticket with weight/grade |
| Empty state | no | no | no | No cull card exists to have an empty state |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The cull recommendation is invisible in the Herd page: `slices.culls` is published with `reason`, `cullClass` and `readQuoteCentsPerHead` (`observe-views.ts:1140-1150`), but the Market desk renders it as an anonymous engine slice beside "Auctions" and "Disposal" (`market-desk.tsx:724-726`), and `sliceFacts` collapses an array to "N rows" (`market-depth.tsx:601-603`).
- The Sell tab's "Cull quote" block filters raw records by `/sale|quote|cull|auction|listing/` (`herd-plan.ts:78`, `564-570`, `animals-desk.tsx:739-743`); no cull-quote entity is persisted, so it is normally empty and reads "No sale quote references this herd."
- The sale block only understands withdrawal clocks and a `withdrawal.blocked` flag (`herd-plan.ts:625-652`); standstill, quarantine, TB control zone, certificate and deadstock gates from the engine (`livestock-sale-gate.ts:672-688`, `123-143`) never appear on the card, and no date is shown even for withdrawal, though `currentDay` is available (`animals-desk.tsx:1044`).
- Sale action buttons disappear entirely when a block exists (`animals-desk.tsx:802-805`) instead of staying visible with a disabled reason, so the player cannot even see that selling is the next goal.
- There is no keep-versus-sell comparison: feed reserve and ration are on hand (`herd-plan.ts:163-179`, `557-562`), but no daily keep cost is computed or shown beside a quote.
- Transport welfare is settled silently: `payoutCents` multiplies by `transport.payoutMultiplier` (`animal-care.ts:1064-1067`) and the result echoes `transportCondition`/`transportHours` only after the fact (`animal-care.ts:1121-1122`).
- The cull reason vocabulary (`cullClassReason`) is returned in tool data (`animal-care.ts:1112-1113`) but never surfaced by `OutcomeBanner`, which prints headline, code sentence and code only (`outcome-banner.tsx:207-237`).

## Proposed UX

- **Cull candidates card** at the top of Herd page Home (replace the Sell-tab emptiness): each row shows tag, species, condition band (`herd-plan.ts:486-522`), the cull class and one plain reason ("8 years old, 3 low-production lactations"), the quote per head and a chip `Cull` / `Keep`. Sorted by quote-per-day-of-feed, filterable by class.
- **Cull card** opened from a row: animal header (tag, species, head, condition gauge), a quote table with factor rows - base schedule, class multiplier (`dairy_cow 0.6x`), months late, welfare multiplier, weight effect - then gross, transport deduction and net. Every row labeled; the total is the only bold number.
- **Gate row** under the quote: one chip per blocking gate with icon, gate name, cause and clearing date computed as `currentDay + daysRemaining` ("Movement standstill until day 214 - herd TB test"). Link each chip to the Health tab section that explains it. Include standstill, control zone, quarantine, withdrawal, certificate and deadstock.
- **Transport panel** in the card: distance/weather summary, a welfare badge (`good` / `marginal` / `poor`) with a written reason and its effect on net. Until the engine accepts transport inputs, show the settled standard haul as a labeled estimate ("Standard 4 h haul, engine-set") rather than a fake control.
- **Keep instead** secondary button with a reason select (still milking / pregnant / injury) that hides the recommendation for N days and journals the decision; the row stays with a `Kept` badge and the day it returns.
- **Sale confirmation**: animal + head, quote, transport, net, and the keep-cost line ("keeping her costs ~$3.20/day feed; quote is 260 days of feed"). Primary `Sell`, secondary `Keep`.
- **Settlement ticket**: tag(s), head, weight, grade, price per head, transport, net, posted-to cash; a `matches preview` badge when the net equals the preview.
- **Primary flow**: Herd -> cull candidate row -> cull card -> read factors -> read gate chips -> (blocked? schedule after the date) -> transport badge -> preview -> confirm -> ticket -> herd head decreases.

## Data and server needs

- Project the cull assessment into the herd observation per herd: `cullClass`, `monthsLate`, `reason` and the quote breakdown from `cullPriceCurve` (`livestock-ration.ts:1439-1477`), not just the sales-desk slice.
- Include `cullPriceCentsPerHead`, `welfareMultiplier` and `transportMultiplier` in the `cull_livestock` preview data so the card's rows are engine values, not client guesses (`animal-care.ts:1064-1067`).
- Publish each blocking gate's `code`, `reason`, `daysRemaining` and `enablingTool` from `livestockSaleGate` (`livestock-sale-gate.ts:123-143`, `672-688`) into the herd view; today only withdrawal is re-derived client-side.
- Accept `transportCondition`/`transportHours` in `cull_livestock` (currently echoed as ignored, `animal-care.ts:1021-1025`) or publish a fixed-haul label so the UI can be honest.
- Map the `slices.culls` rows into typed `desks.sales.culls` instead of `unknown` (`protocol.ts:808-810`).
- Add a keep/dismiss record (herd id, day, reason, until day) to state so the recommendation can hide and return.

## Accessibility

- Gate chips use icon + word + date, never colour alone; the welfare badge always carries its written reason.
- The quote table is a semantic table with a caption and row headers; money right-aligned and tabular; weights in lb and kg, prices per head and per cwt.
- Keyboard path: Herd board -> candidate row -> cull card -> gate chip (jumps to Health tab) -> Keep/Sell -> confirm; focus returns to the row after close.
- The keep-cost comparison is plain text as well as a bar ("$3.20/day feed vs $835 quote").
- Reduced motion removes the truck departure animation; the ticket still updates in place.

## Player mental model and learnability

- **Prerequisites:** the student owns a herd, can read a herd row (head, health, feed) and understands a withdrawal period from treating an animal.
- **Likely misconception:** culling is a failure or a punishment; the card must say keeping a low producer costs feed every day, with the number.
- **First success:** open a candidate, read why it is flagged, see one gate chip, sell one head with the ticket matching the preview.
- **Teaching order:** candidate + reason -> quote factors -> gate chips -> transport badge -> confirm + ticket -> keep-versus-sell.
- **Safe practice:** the first cull is guided on a herd with a clear low-production reason and no blocking gate; a blocked cull keeps the animal and names the first valid day.

## Usability risks

- **Selling during a standstill or withdrawal** - prevention: gate chips list every gate with its clearing date before the Sell button; recovery: `Schedule after standstill` prefills the first valid day.
- **Trusting the quote as a guess** - prevention: factor rows are labeled engine values and the total is stamped `Engine quote`; recovery: the ticket reconciles to the preview with a matches badge.
- **Culling a productive cow by accident** - prevention: the reason line and the `prime` class warning (`animal-care.ts:1114-1119`) appear on the card; recovery: the confirm dialog repeats it and `Keep` is available.
- **Ignoring the keep cost** - prevention: keep cost per day sits beside the quote before confirm; recovery: `Keep instead` records the reason and returns the recommendation on a stated day.

## Emotional experience and pacing

- **Before:** a matter-of-fact scan of the herd, with a mild worry about doing right by the animal.
- **During:** thoughtful weighing - the reason, the gates, the cost of keeping - all numbers visible.
- **After:** a clean sale with no guilt; a blocked sale is informative, not punitive.
- **Peak and ending:** the confirm is the peak; the settlement ticket is the ending. Remove callousness: every recommendation has a reason and a keep alternative.

## Juice and feedback moments

- **Cull recommendation** (level 1): the badge appears on the row with its reason and quote; reduced motion: same; sound: none.
- **Gate chip** (level 1): the blocked chip shows icon, gate word and date; reduced motion: same; sound: none.
- **Sale settlement** (level 3): the factor rows resolve into the net on the ticket; reduced motion: final table; sound: a truck engine fading, opt-in.
- **Transport welfare badge** (level 1): the badge shows good/marginal/poor with its net effect; reduced motion: text only; sound: none.

## Open questions

- Do students check gates before selling, or only after a refusal?
- Does showing keep cost per day change cull timing, or does it paralyze the decision?
- Is the welfare badge legible as a money effect, or only as a warning?

## Acceptance criteria

- [ ] A student can find a cull candidate, understand why, check gates and sell without JSON or a tool name.
- [ ] The quote shows its factors and is the price that settles.
- [ ] A standstill or withdrawal blocks the sale with the reason and the date it clears.
- [ ] Transport welfare either changes the quote or refuses the sale, with an explanation.
- [ ] The animal leaves the herd only when cash is posted.
- [ ] A keep-instead comparison shows the daily cost of keeping the animal.
- [ ] A blocked sale leaves the farm unchanged and offers the next valid action.
- [ ] The settlement ticket reconciles to the quote preview.

## Core dependencies (out of scope)

- The cull price curve, class multipliers and base price are engine values (`livestock-ration.ts:1439-1477`); the UI only displays them.
- Standstill, quarantine, control-zone and certificate gates come from the herd-health and movement systems (`livestock-sale-gate.ts:123-143`).
- Transport welfare coefficients and the fixed haul profile come from the livestock engine (`animal-care.ts:1027-1033`).
- Processor demand by grade and the keep/dismiss record need engine and state work.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The cull recommendation is invisible in the Herd page: `slices.culls` is published with `reason`, `cullClass` and `readQuoteCentsPerHead` (`observe-views.ts:1140-1150`), but the Market desk renders it as an anonymous engine slice beside "Auctions" and "Disposal" (`market-desk.tsx:724-726`), and `sliceFacts` collapses an array to "N rows" (`market-depth.tsx:601-603`).
  - The Sell tab's "Cull quote" block filters raw records by `/sale|quote|cull|auction|listing/` (`herd-plan.ts:78`, `564-570`, `animals-desk.tsx:739-743`); no cull-quote entity is persisted, so it is normally empty and reads "No sale quote references this herd."
  - The sale block only understands withdrawal clocks and a `withdrawal.blocked` flag (`herd-plan.ts:625-652`); standstill, quarantine, TB control zone, certificate and deadstock gates from the engine (`livestock-sale-gate.ts:672-688`, `123-143`) never appear on the card, and no date is shown even for withdrawal, though `currentDay` is available (`animals-desk.tsx:1044`).
  - Sale action buttons disappear entirely when a block exists (`animals-desk.tsx:802-805`) instead of staying visible with a disabled reason, so the player cannot even see that selling is the next goal.
  - There is no keep-versus-sell comparison: feed reserve and ration are on hand (`herd-plan.ts:163-179`, `557-562`), but no daily keep cost is computed or shown beside a quote.
  - Transport welfare is settled silently: `payoutCents` multiplies by `transport.payoutMultiplier` (`animal-care.ts:1064-1067`) and the result echoes `transportCondition`/`transportHours` only after the fact (`animal-care.ts:1121-1122`).
  - The cull reason vocabulary (`cullClassReason`) is returned in tool data (`animal-care.ts:1112-1113`) but never surfaced by `OutcomeBanner`, which prints headline, code sentence and code only (`outcome-banner.tsx:207-237`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
