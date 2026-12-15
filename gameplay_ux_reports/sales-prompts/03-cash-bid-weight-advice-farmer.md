# Cash bid and weight advice - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already produces a seeded noisy cash bid with a spread, a weight-class assessment with sell/finish/wait advice and a fully itemized live-animal settlement (`market-rhythm.ts:268-309`, `registry-livestock.ts:2705-3035`), but the dashboard has no bid board, no weight-class band, no advice chip and no net preview: the only bid and weight surfaces are fields in the generic `manage_markets` form, and the sale is a generic action dialog.

## What the prompt asks for

- Make noisy cash bids readable: a bid is a quote with a spread, a time and a source, not a magic number.
- Teach weight classes in plain language: too light, still finishing, ready to go.
- Turn sell-or-wait advice into a visible, arguable recommendation with its reasoning, not an oracle.
- Anchor every bid to a real lot so comparisons are like with like (species, weight, grade, unit).
- Show the gap between a bid and the final check: fees, hauling, shrink, grade.
- Let the player act on a signal in one step: bid to sale or working order.
- Surfaces: Bid board, animal Weight card, advice chip, sale dialog; manual bid/weight reads, bid history; an AI decision card per bid or weight read.
- Bounded head counts, a buyer picker with unit and distance, a kg/lb weight alert, and full keyboard and 360 px support.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read a noisy cash bid | partial | partial | partial | `manage_markets` action `bid` returns `bidCents`, unit and `bidBasis` (`tools/registry/market-rhythm.ts:110-119`), or a lot quote with `spreadCentsPerUnit` (`:151-171`); the form is the only surface (`action-fields.ts:260-265,379-382`). |
| Anchor a bid to a real lot | partial | partial | no | The tool accepts `lotId` and refuses a crop mismatch (`tools/registry/market-rhythm.ts:121-151`); no UI locks a bid to a lot. |
| Bid freshness and time | no | no | no | `cashBidCents` returns a number only (`market-rhythm.ts:268-291`); no age or timestamp is published. |
| Weight classes in plain words | no | no | no | `WEIGHT_CLASSES` and `weightClassAdvice` exist in the engine (`market-rhythm.ts:39-49,294-309`) but nothing projects them; a repo-wide search finds no frontend use. |
| Sell-or-wait advice with a reason | no | no | no | The `weight` action returns `cls`, `advice` and `targetKg` (`tools/registry/market-rhythm.ts:249-266`); the Animals desk never shows it. |
| Animal weight card (band, days on feed, gain) | partial | partial | no | Average weight is printed only for feedlot/beef herds (`herd-plan.ts:1933-1937`); the batch tab hint says "Average weight, market readiness and pen conditions" (`herd-plan.ts:1009`); no class band or daily gain. |
| Compare buyers on net, not headline | partial | partial | no | `BuyerBoard` compares standing multipliers and estimates net per buyer (`market-depth.tsx:316-381`, `lot-quality.ts:342-363`); it never compares bids, hauling or shrink. |
| Show the gap between bid and check | partial | partial | partial | The sale settles price, commission and transport into a net (`registry-livestock.ts:2795-2810,2864-2900,3005-3025`); no pre-sale preview exists. |
| One-step bid to sale or order | partial | partial | partial | `sell-livestock` action maps to `manage_livestock` `sell` with `head` (`action-catalog.ts:510-518`); a `limit-order` form exists separately (`action-fields.ts:399-401`). |
| Head count bounded, live weight and net beside it | partial | partial | no | The form has a `head` field (`action-catalog.ts:516`); nothing shows live weight or net while typing. |
| Buyer picker with unit, distance, bid age | partial | partial | no | `BuyerCard` shows id, band, score and price terms (`buyer-card.tsx:118-165`); no unit, distance or bid age. |
| Weight or price alert | no | no | no | No alert tool exists; only market-rhythm alerts (`market-rhythm.ts:312-334`). |
| Bid history | no | no | no | No record kind or desk section stores bids; `cashBidCents` is stateless per day (`market-rhythm.ts:283-290`). |
| Itemized settlement ticket | yes | yes | partial | `SettlementTicketBoard` groups base, adjustments, memo, fees and net (`market-depth.tsx:468-528`) from `settlementPreview` (`settlement-preview.ts:175-217`). |
| Herd card updates after the sale | partial | partial | no | The desk refreshes from the next observation; the receipt stage does not update head count or weight in place (`action-dialog.tsx:883-979`). |
| Same seed, same bids and advice | yes | yes | yes | The bid cadence is a seeded `uniform` draw (`market-rhythm.ts:283-290`); advice is deterministic from weight and species (`:294-309`). |

## Gaps

- No bid surface exists: `bid` appears nowhere in `animals-desk.tsx`, `market-depth.tsx` or `market-desk.tsx`; the only route is the `manage_markets` form with an `action` dropdown.
- The bid is anonymous and undated: the tool returns a price and a spread but no buyer, time or source, so "bid good 4h" cannot be shown (`tools/registry/market-rhythm.ts:151-171`).
- `BuyerBoard` ranks standing multipliers, not cash bids, and its net estimate is `lot.netQuote × relative standing` (`lot-quality.ts:350-359`), excluding hauling, commission, shrink and transport.
- Weight-class advice is invisible: the Animals desk prints `Avg weight` only for feedlot/beef (`herd-plan.ts:1933-1937`), never a light/target/heavy band, target, days on feed or daily gain; hogs get no weight row.
- No kg/lb toggle exists anywhere in the dashboard.
- The advice carries no confidence word or threshold sentence; the engine's `targetKg` and class bounds never reach the player.
- The sale form asks for a head count with no live weight, no estimated net and no deduction preview; commission is only computed at settlement (`registry-livestock.ts:2795-2810`).
- A `priceCentsPerHead` typed by the player is ignored (`registry-livestock.ts:2721-2729`), which is correct but never explained on the form.
- No stale-bid handling, no "no bid today" state, and no bid history.
- The buyer card spends a paragraph on unpublished facts (`buyer-card.tsx:158-162`) instead of leading with what is known.
- The sale is buried among the herd actions; the Animals desk has no "ready to sell" queue.

## Proposed UX

- **Bid board** in the Market desk: rows per buyer and species with plain buyer name, `$2.41/lb`, spread, age ("4h old"), standing star and distance when published; a filter `Only bids I can settle`. One compact table, no new tab.
- **Anchor a bid.** `Use my lot` locks the row to one herd lot and opens a lot quote card: head, live weight, grade, unit, expected shrink and the settleable quote. It never mixes two lots.
- **Animal weight card** in the Animals desk: current average weight, a class band with light/target/heavy markers, days on feed, daily gain and the advice chip with one line of reason ("Sell: hogs are at target weight and the bid is above the 30-day average").
- **Advice explainer.** Expandable, with the thresholds in words ("Heavy: over 145 kg. At heavy weight, buyers discount.") and a `recommendation, you can sell anyway` footer.
- **Buyer comparison.** A small table per lot: headline bid, hauling, fees, shrink, net, distance and reliability, sorted by net.
- **Sell dialog.** Head stepper bounded by the herd, with live weight and estimated net updating beside it; a deductions block (grade, shrink, hauling, commission); the receipt repeats the same numbers and offers `Do another`; the herd card updates in place.
- **Alerts.** A target-weight or target-price alert creates a Deadline row; the weight alert uses a kg/lb toggle with the class name for the chosen value.
- **Empty states.** "No bids for sheep today" with a `Call the buyer` action; "No animals ready to sell" links to the weight card.
- **Primary flow.** Bid ticker → anchor lot → compare buyers on net → read advice → sell or set an alert → ticket → herd card update.

## Data and server needs

- Project bid rows (buyer, species, unit, price, spread, age) into the sales desk instead of returning one anonymous number from `manage_markets` (`tools/registry/market-rhythm.ts:110-171`).
- Project `weightClassAdvice` output with `WEIGHT_CLASSES` bounds and the herd's average weight into the Animals desk (`market-rhythm.ts:39-49,294-309`).
- Publish a sale preview (price per head, commission, shrink, transport multiplier, net) from the same values the sale settles (`registry-livestock.ts:2795-2900`), so the preview equals the receipt.
- Unit metadata and a kg/lb preference for weights; the herd observation today carries `avgWeightKg` only (`herd-plan.ts:1933-1937`).
- A bid history record and a target-weight/price alert record with a tool.
- Buyer distance and reliability if the catalog holds them; otherwise state them as not published on the row.
- Per-delivery outcomes and payment history are not persisted (`buyer-card.tsx:104-116`); the engine gap stays out of scope.

## Accessibility

- Weight classes are text labels plus a band, never colour alone; the band marker's accessible name includes the class word and kilos.
- Advice is a full sentence, not only an icon or a tone.
- All prices show the unit ($/lb, $/cwt, $/head) and weights show kg or lb from a settings toggle.
- The bid table is keyboard navigable with row actions reachable by Enter.
- Reduced motion stops ticker scrolling; the ticker becomes a static list.
- Keyboard path: bid row → lot quote → compare → sell dialog → receipt; Escape closes with a discard guard and focus returns to the anchored lot.
- At 360 px the bid table and animal card stack as labelled rows with no horizontal overflow, the kg/lb toggle and steppers keep 44 px targets, and axe is clean for serious/critical.

## Player mental model and learnability

- **Prerequisites:** the student owns livestock and can read an animal card with weight and days on feed.
- **Likely misconception:** the headline bid is what the check pays. The comparison must show net after hauling, fees and shrink, and the advice must be labelled a recommendation.
- **First success:** anchor a bid to a lot, see the net after deductions, and sell one animal group at target weight with a ticket.
- **Teaching order:** read a bid, anchor it to a lot, compare two buyers on net, sell, then use weight advice and set an alert.
- **Safe practice:** bids and advice are read-only until the sale, and the sell dialog previews every deduction before confirmation.

## Usability risks

- **Selling on a stale bid** - prevention: each bid shows its age and a stale bid cannot settle; recovery: refresh the bid or pick another buyer.
- **Comparing headline prices across units** - prevention: every bid shows species, unit and weight basis, and the comparison normalizes them; recovery: the lot quote card repeats the exact unit.
- **Mixing two lots in one sale** - prevention: the sell dialog locks to one lot and refuses a mixed weight class; recovery: grouping offers to split the animals into lots.
- **A missing bid shown as $0.00** - prevention: a buyer with no bid reads "no bid today" and is greyed with that reason, and the comparison excludes it instead of ranking it last as cheapest; recovery: `Call the buyer` and notify.
- **Trust risk - the advice read as an order** - prevention: every advice chip ends with "recommendation, you can sell anyway"; recovery: the receipt and history record what the player did against what the advice said.

## Emotional experience and pacing

- **Before:** a barn-office feeling - the phone is ringing and the animals are still gaining.
- **During:** concentration while comparing net, not headline, numbers.
- **After:** confidence in the ticket, with no second-guessing when the advice was ignored.
- **Peak and ending:** the settlement ticket with every line is the peak; the herd card updating head count and average weight is the ending.

## Juice and feedback moments

- **Bid ticker line** (level 1): the new bid enters with buyer, unit and time; reduced motion: static list; sound: none.
- **Weight band marker** (level 1): the herd marker moves into target with the class named; reduced motion: number updates; sound: none.
- **Sale settled** (level 2 in Guided Farm, level 1 in Manual, 0-1 in the cockpit): the ticket lines reveal and the herd count drops; reduced motion: final ticket; sound: one auction gavel, opt-in.

## Open questions

- Is advice more useful as a one-line reason or as a full explainer with thresholds?
- Do students understand shrink before their first livestock sale, or is it a first-ticket lesson?
- Should a stale bid be hidden entirely or shown greyed to teach market timing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A bid always shows its age, spread, unit and buyer before it can be used.
- [ ] Weight advice states its thresholds and reason, and can be ignored.
- [ ] The net after hauling, fees and shrink is shown before the sale.
- [ ] A stale or mismatched bid can never settle a sale.
- [ ] The same seed produces the same bids and advice for the same lots.
- [ ] No raw tool name, JSON or buyer id appears on the bid board or sale dialog; each buyer shows a name, unit and distance.
- [ ] The sell dialog shows the anchored bid, its age and every deduction next to the head-count choice, and the previewed net equals the receipted net.
- [ ] Head count is bounded by the lot, weight inputs are unit-labelled with a kg/lb toggle, and a buyer with no bid reads "no bid today", not $0.00.
- [ ] The advice is visibly a recommendation, and the history records the player's choice against it.
- [ ] At 360 px the bid board and sale dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded noisy bid generation and the weight-class advice engine (`market-rhythm.ts:39-49,268-309`).
- A real order executor that converts an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle.
- Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight.
- Buyer standing data and its pricing effects.
- Per-delivery outcomes and payment history, which the engine does not persist (`buyer-card.tsx:104-116`).
