# Cash bid and weight advice - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine can quote a noisy cash bid anchored to a real lot and can assess cattle and hog live weight against target classes through `manage_markets`, and the herd page already shows average weight, but there is no bid board, no weight-class band or advice, no net-after-deductions buyer comparison and no working orders from a bid.

## What the prompt asks for

- Noisy cash bids made readable: a quote with a spread, a time, a source and a buyer, not a magic number.
- Weight classes in plain language: too light to sell, still finishing, ready to go.
- "Sell or wait" advice as a visible, arguable recommendation with its reasoning, not an oracle.
- Every bid anchored to a real lot so the player compares like with like (species, weight, grade, unit).
- The gap between a bid and a final check: fees, hauling, shrink, grade.
- One-step action from a signal: bid to sale or to a working order.
- A bid board, an animal weight card, a lot quote card, a buyer comparison, an itemized settlement ticket and an advice explainer.
- Advice always labelled as advice, with thresholds stated, and stale bids that cannot settle.
- Honest empty states: "No bids for sheep today" with a call-the-buyer action; "No animals ready to sell".
- After the sale: the ticket, the cash entry and a "vs. last week" comparison.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`), Manual (`/play`), AI cockpit (`/ai`).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Noisy bid list with spread, freshness, standing | no | partial | partial | `manage_markets` action `bid` returns `bidCents`, `spreadCentsPerUnit`, unit and basis (`tools/registry/market-rhythm.ts:166`); `BuyerBoard` lists counterparties and multipliers but no bids (`market-depth.tsx:252`). |
| Anchor a bid to a lot | no | partial | partial | The `bid` action accepts `lotId`, validates the crop, and returns the lot quote plus spread (`registry/market-rhythm.ts:79`); no UI offers it. |
| Weight card: class band, days on feed, gain, advice | partial | partial | no | Herd Production card shows only `Avg weight` (`animals-desk.tsx:586`); `weightClassAdvice` is tool-only (`farmbench/engine/market-rhythm.ts:294`, `registry/market-rhythm.ts:173`); `daysSinceBirth` and `nutrition.readyForMarket` exist in the observation (`observe.ts:1266`, `:1315`). |
| Compare buyers on net after hauling, fees, shrink | no | no | no | `buyerComparison` is grain-lot only (`market-depth.tsx:261`); its note admits standing is the only modelled buyer difference (`:315`). |
| Sell dialog previews weight × price, grade, shrink, hauling, net | partial | partial | no | `sell-livestock` opens the generic `ActionDialog` (`action-catalog.ts:283`); engine details are itemized when returned (`action-dialog.tsx:265`); no dedicated ticket. |
| Advice labelled as a recommendation, thresholds in words | no | partial | partial | The `weight` action returns `cls`, `advice` and `targetKg` (`registry/market-rhythm.ts:249`); no screen renders it. |
| Stale bid can never settle | no | no | no | Bids are computed fresh on each call (`cashBidCents`, `market-rhythm.ts:268`); nothing is persisted with an age. |
| Alerts for target weight or price | no | no | no | `AlertsTab` is read-only (`journal-panel.tsx:346`); no alert action in the catalog. |
| Units always shown ($/lb, $/cwt, $/head; kg/lb) | partial | partial | no | `marketPriceUnit` resolves a unit (`markets.ts:324`) but `MarketPriceView` carries none (`protocol.ts:1011`); the herd card prints raw kg (`animals-desk.tsx:586`). |
| Working order with status | partial | partial | partial | `place_limit_order` exists and `parkedOrders` is projected (`market-desk.tsx:722`), but nothing creates one from a bid and the slice is engine-shaped. |

## Gaps

- No bid board anywhere. The only bid read is a `manage_markets` form field reached through the "Market reports and bids" chore (`action-catalog.ts:542`); the output lands in the Inbox as text.
- Bids have no identity, age or expiry: `cashBidCents` recomputes a ±2% noisy quote from the day's seed on every call (`market-rhythm.ts:268`). A "stale bid" badge or settlement refusal cannot be built honestly until bids are persisted.
- The herd page shows average weight but not the class band, target, days to market or advice. `weightClassAdvice` and `WEIGHT_CLASSES` (`market-rhythm.ts:39`, `:294`) are reachable only through the tool, and only for cattle and hogs.
- `cohortStatus` already computes `targetWeightKg`, `dailyGainKg`, `daysToMarket` and `readyForMarket` (`livestock-health.ts:305`) but the herd detail projects only `nutrition.readyForMarket` (`observe.ts:1315`).
- The sell-livestock form is generic; there is no weight prefill from the herd, no unit line, no shrink or hauling preview, and no ticket that names each deduction.
- Buyer comparison for livestock does not exist; the grain comparison scales one lot quote by standing only (`market-depth.tsx:315`).
- The advice is never phrased as a recommendation with thresholds ("Heavy: over 145 kg; buyers discount"), so the "you can sell anyway" contract is absent.
- No kg/lb preference, no per-species unit in the market board, and no bid history.

## Proposed UX

- Two surfaces, no new screens: a **Marketing section** on the herd page (Home tab) and a **Bids card** in the Market desk. Everything else is a drawer opened from those.
- **Weight ladder** on the herd page: a horizontal band with light / target / heavy zones and named markers ("Light < 450 kg · Target 620 kg · Heavy > 800 kg"), the herd marker, days on feed, average daily gain and one advice line: "Sell: at target weight and the bid is above the 30-day average." Under it: "This is a recommendation, not a guarantee. You can sell anyway." Buttons: "Sell animals" and "Watch this weight".
- **Bid row** in the Bids card: buyer, species, unit, bid, spread, age ("quoted 2h ago"), standing star, and a `Use my lot` action. A filter "Only bids I can settle" is on by default.
- **Lot quote card** (drawer): the exact lot the bid applies to - head, live weight, grade, unit, expected shrink, settleable quote - and never two lots mixed. If the bid's crop/species does not match, it refuses with the reason.
- **Compare drawer:** two or three buyers side by side - headline bid, hauling, fees, shrink, net, distance, reliability. Net is the emphasized column; the headline bid is muted.
- **Sell dialog:** weight × price, grade adjustment, shrink, hauling, commission, net; a quantity/head field locked to the chosen lot; a warning if animals fall into different weight classes, offering to split into groups.
- **Ticket and after:** the settlement ticket with every line, the cash entry, and "vs. last week" - no second-guessing when the advice was ignored.
- **Empty states:** "No bids for sheep today" with "Call the buyer" and "No animals are ready to sell - the heaviest herd is 14 days from target."
- **Order path:** from a bid, "Work an order at this price" opens the limit-order form prefilled; the order card shows working / filled / cancelled with a plain reason.

## Data and server needs

- Persist cash bids with `buyerId`, `productId`/`speciesId`, `unit`, `bidCents`, `spreadCents`, `issuedTick`, `expiresTick` and `settleableLotId`, then project a bounded list; today `cashBidCents` is stateless (`market-rhythm.ts:268`). This is the prerequisite for age, stale refusal and history.
- Project `weightClassAdvice` plus `WEIGHT_CLASSES` thresholds into the herd detail (`protocol.ts` `HerdDetailView`): class, advice, target, light/target/heavy kg, and a reason string built from the same numbers.
- Project `cohortStatus.daysToMarket`, `dailyGainKg` and `targetWeightKg` (`livestock-health.ts:305`) into the herd card; they are already computed.
- Add a unit to `MarketPriceView` (`protocol.ts:1011`) and a per-species sale unit to the herd marketing slice; persist a kg/lb preference in `ui-state.ts`.
- The buyer comparison needs per-buyer net: hauling cost and distance, commission, shrink assumptions. If the engine only models standing, the UI must say "only standing is modelled" instead of inventing a freight table.
- Add an alert entity and create/cancel tools for target weight and target price; project into `context.alerts`.
- Expose the working-order status as a typed view rather than the bounded `parkedOrders` blob (`market-desk.tsx:722`).

## Accessibility

- Weight classes are text labels plus a band, never colour alone; the marker also carries the class name.
- The advice is a full sentence, not an icon, and the reason names the numbers.
- Every price shows its unit ($/lb, $/cwt, $/head) and every weight its kg or lb; a single unit toggle applies everywhere and is announced.
- The bid table is keyboard navigable with Enter activating the row action; focus returns to the row after the drawer closes.
- Reduced motion turns the ticker into a static list and disables band-marker tweens; the numbers update in place.

## Player mental model and learnability

- **Prerequisites:** the student owns livestock and can read a herd card with head, weight and days on feed.
- **Likely misconception:** the headline bid is what the check pays. The comparison must put net after hauling, fees and shrink first, and the advice must be labelled a recommendation.
- **First success:** anchor a bid to a lot, see the net after deductions, and sell one animal group at target weight with a ticket.
- **Teaching order:** read a bid, anchor it to a lot, compare two buyers on net, sell, then read weight advice and set an alert.
- **Safe practice:** bids and advice are read-only until the sale, and the sell dialog previews every deduction before confirmation.

## Usability risks

- **Selling on a stale bid** - prevention: each bid shows its age and a stale bid cannot settle; recovery: refresh the bid or pick another buyer.
- **Comparing headline prices across units** - prevention: every bid shows species, unit and weight basis, and the comparison normalizes them; recovery: the lot quote card repeats the exact unit.
- **Mixing two lots or weight classes in one sale** - prevention: the sell dialog locks to one lot and refuses a mixed class; recovery: grouping offers to split the animals.
- **Reading advice as an oracle** - prevention: the advice sentence, its thresholds and "you can sell anyway"; recovery: the ticket and the "vs. last week" line carry the outcome without blame.

## Emotional experience and pacing

- **Before:** a barn-office feeling - the phone is ringing and the animals are still gaining.
- **During:** concentration while comparing net, not headline, numbers.
- **After:** confidence in the ticket, with no second-guessing when the advice was ignored.
- **Peak and ending:** the settlement ticket with every line is the peak; the herd card updating head count and average weight is the ending.

## Juice and feedback moments

- **Bid ticker line** (level 1): the new bid enters with buyer, unit and age; reduced motion: static list; sound: none.
- **Weight band marker** (level 1): the herd marker moves into target with the class named; reduced motion: the number updates; sound: none.
- **Sale settled** (level 2): the ticket lines reveal and the herd count drops; reduced motion: final ticket; sound: one auction gavel, opt-in.

## Open questions

- Is advice more useful as a one-line reason or as a full explainer with thresholds?
- Do students understand shrink before their first livestock sale, or is it a first-ticket lesson?
- Should a stale bid be hidden entirely or shown greyed to teach market timing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A bid always shows its age, spread, unit and buyer before it can be used.
- [ ] Weight advice states its thresholds and its reason, and can be ignored.
- [ ] The net after hauling, fees and shrink is shown before the sale.
- [ ] A stale or mismatched bid can never settle a sale.
- [ ] The same seed produces the same bids and the same advice for the same lots.

## Core dependencies (out of scope)

- The seeded noisy bid generation and the weight-class advice engine behind the recommendation (`market-rhythm.ts:268`, `:294`).
- A real order executor that turns an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle.
- Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight.
- Buyer standing data and its pricing effects.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No bid board anywhere. The only bid read is a `manage_markets` form field reached through the "Market reports and bids" chore (`action-catalog.ts:542`); the output lands in the Inbox as text.
  - Bids have no identity, age or expiry: `cashBidCents` recomputes a ±2% noisy quote from the day's seed on every call (`market-rhythm.ts:268`). A "stale bid" badge or settlement refusal cannot be built honestly until bids are persisted.
  - The herd page shows average weight but not the class band, target, days to market or advice. `weightClassAdvice` and `WEIGHT_CLASSES` (`market-rhythm.ts:39`, `:294`) are reachable only through the tool, and only for cattle and hogs.
  - `cohortStatus` already computes `targetWeightKg`, `dailyGainKg`, `daysToMarket` and `readyForMarket` (`livestock-health.ts:305`) but the herd detail projects only `nutrition.readyForMarket` (`observe.ts:1315`).
  - The sell-livestock form is generic; there is no weight prefill from the herd, no unit line, no shrink or hauling preview, and no ticket that names each deduction.
  - Buyer comparison for livestock does not exist; the grain comparison scales one lot quote by standing only (`market-depth.tsx:315`).
  - The advice is never phrased as a recommendation with thresholds ("Heavy: over 145 kg; buyers discount"), so the "you can sell anyway" contract is absent.
  - No kg/lb preference, no per-species unit in the market board, and no bid history. - likely addressed - verify (matches delivered: market board)
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
