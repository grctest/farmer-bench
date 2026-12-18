# Cash bid and weight advice - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already produces a seeded noisy cash bid with a spread, a weight-class assessment with sell/finish/wait advice and a fully itemized live-animal settlement (`market-rhythm.ts:268-309`, `registry-livestock.ts:2872-3026`), and the Animals desk now shows an average weight for any herd that publishes one. But there is no bid board, no weight-class band, no advice chip and no net preview: the only bid and weight surfaces are fields in the generic `manage_markets` form, which does not even expose the lot or herd arguments the tool accepts.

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
| Read a noisy cash bid | partial | partial | partial | `manage_markets action=bid` returns `bidCents`, unit and `bidBasis` (`tools/registry/market-rhythm.ts:110-119`), or a lot quote with `spreadCentsPerUnit` (`:151-171`); the generic form is the only surface (`action-fields.ts:264-269,736-740`). |
| Anchor a bid to a real lot | partial | partial | no | The tool accepts `lotId` and refuses a crop mismatch (`tools/registry/market-rhythm.ts:121-151`), but the form declares no `lotId`, so only the crop bid is reachable without the JSON editor (`action-fields.ts:736-740`). |
| Bid freshness and time | no | no | no | `cashBidCents` returns a number only (`market-rhythm.ts:268-291`); no age, timestamp, buyer or source is published. |
| Weight classes in plain words | no | no | no | `WEIGHT_CLASSES` and `weightClassAdvice` exist in the engine (`market-rhythm.ts:39-42,294-309`) but nothing projects them; no frontend file mentions `targetKg` or `WEIGHT_CLASSES`. |
| Sell-or-wait advice with a reason | no | no | no | The `weight` action returns `cls`, `advice` and `targetKg` (`tools/registry/market-rhythm.ts:249-266`); the Animals desk never shows it. |
| Animal weight card (band, days on feed, gain) | partial | partial | no | Average weight is now shown for any herd that publishes it (`animals-desk.tsx:1341-1385`, `herd-plan.ts:459-469`); there is no class band, target, days on feed or daily gain. |
| Compare buyers on net, not headline | partial | partial | no | `BuyerBoard` compares standing multipliers and estimates net per buyer (`market-depth.tsx:523-620`, `lot-quality.ts:345-367`); it never compares bids, hauling or shrink. |
| Show the gap between bid and check | partial | partial | partial | The sale settles price, commission and transport into a net (`registry-livestock.ts:2872-3026`); there is no pre-sale preview. |
| One-step bid to sale or order | partial | partial | partial | `sell-livestock` maps to `manage_livestock sell` with `head` (`action-catalog.ts:512-522`); a separate `limit-order` form exists (`action-fields.ts:405-408`). |
| Head count bounded, live weight and net beside it | partial | partial | no | The form has `head` with `min: 1` and no max (`action-fields.ts:846-849`); nothing shows live weight or net while typing. |
| Buyer picker with unit, distance, bid age | partial | partial | no | `BuyerCard` shows id, band, score and price terms (`buyer-card.tsx:120-166`); no unit, distance or bid age. |
| Weight or price alert | no | no | no | No alert tool exists; the only market alert is the report reminder (`market-rhythm.ts:312-334`). |
| Bid history | no | no | no | No record kind or desk section stores bids; `cashBidCents` is stateless per day (`market-rhythm.ts:283-290`). |
| Itemized settlement ticket | yes | yes | partial | `SettlementTicketBoard` groups base, adjustments, memo, fees and net (`market-depth.tsx:776-836`) from `settlementPreview` (`settlement-preview.ts:201-243`). |
| Herd card updates after the sale | partial | partial | no | The action dialog has a receipt stage (`action-dialog.tsx:1043-1090`), but the receipt does not update head count or weight in place; the desk refreshes from the next observation. |
| Same seed, same bids and advice | yes | yes | yes | The bid cadence is a seeded `uniform` draw (`market-rhythm.ts:283-290`); advice is deterministic from weight and species (`:294-309`). |

## Gaps

- No bid surface exists: `bid` appears nowhere in `animals-desk.tsx`, `market-depth.tsx` or `market-desk.tsx`; the only route is the `manage_markets` form with an `action` dropdown.
- The form omits the arguments that make the tool useful: `lotId` for an anchored bid and `herdId` for a herd-anchored weight read are accepted by the tool (`tools/registry/market-rhythm.ts:86,121-151,176-180`) but not declared in `action-fields.ts:736-740`. The lot bid and herd read are effectively expert-JSON-only.
- The bid is anonymous and undated: the tool returns a price and a spread but no buyer, time or source, so "bid good 4h" cannot be shown (`tools/registry/market-rhythm.ts:151-171`).
- `BuyerBoard` ranks standing multipliers, not cash bids, and its net estimate is `lot.netQuote x relative standing` (`lot-quality.ts:345-367`), excluding hauling, commission, shrink and transport.
- Weight-class advice is invisible: no light/target/heavy band, target, days on feed or daily gain is rendered. Average weight is the only weight fact (`animals-desk.tsx:1341-1385`).
- No kg/lb toggle exists anywhere in the dashboard; weights are always kg.
- The advice carries no confidence word or threshold sentence; the engine's `targetKg` and class bounds never reach the player.
- A typed weight is still accepted: when no herd is selected the tool assesses `weightKg` from the form (`tools/registry/market-rhythm.ts:230-233`), so the advice can be based on a made-up animal rather than the persisted herd.
- When the advice is "sell", the only enabling tool offered is `send_to_processing` (`tools/registry/market-rhythm.ts:263-265`), not the live-animal sale the player is deciding about.
- A null bid is possible (`cashBidCents` returns null without a close, `market-rhythm.ts:274-282`; the tool returns `bidCents: null`, `spreadCentsPerUnit: null`, `tools/registry/market-rhythm.ts:166-167`) and no surface says "no bid today".
- The sale form asks for a head count with no live weight, no estimated net and no deduction preview; commission is only computed at settlement (`registry-livestock.ts:2816-2820`).
- Caller commission/shrink marks are echoed as ignored (`registry-livestock.ts:2821-2823`), which is correct but explained nowhere on the form.
- No stale-bid handling and no bid history.
- The buyer card still leads with the raw counterparty id (`buyer-card.tsx:136`) and ends with a paragraph of unpublished facts (`:159-163`) instead of leading with what is known.
- No "ready to sell" queue; the Sell tab exists inside each herd card (`animals-desk.tsx:2116-2129`) but nothing ranks animals across herds.

## Proposed UX

- **Bid board** in the Market desk: rows per buyer and species with plain buyer name, `$2.41/lb`, spread, age ("4h old"), standing star and distance when published; a filter `Only bids I can settle`. One compact table, no new tab.
- **Anchor a bid.** `Use my lot` locks the row to one herd lot and opens a lot quote card: head, live weight, grade, unit, expected shrink and the settleable quote. It never mixes two lots.
- **Animal weight card** in the Animals desk: current average weight, a class band with light/target/heavy markers, days on feed, daily gain and the advice chip with one line of reason ("Sell: hogs are at target weight and the bid is above the 30-day average").
- **Advice explainer.** Expandable, with the thresholds in words ("Heavy: over 145 kg. At heavy weight, buyers discount.") and a `recommendation, you can sell anyway` footer.
- **Buyer comparison.** A small table per lot: headline bid, hauling, fees, shrink, net, distance and reliability, sorted by net.
- **Sell dialog.** Head stepper bounded by the herd, with live weight and estimated net updating beside it; a deductions block (grade, shrink, hauling, commission); the receipt repeats the same numbers and offers `Do another`; the herd card updates in place.
- **Alerts.** A target-weight or target-price alert creates a Deadline row; the weight alert uses a kg/lb toggle with the class name for the chosen value.
- **Empty states.** "No bids for sheep today" with a `Call the buyer` action; "No animals ready to sell" links to the weight card.
- **Primary flow.** Bid ticker -> anchor lot -> compare buyers on net -> read advice -> sell or set an alert -> ticket -> herd card update.

## Data and server needs

- Project bid rows (buyer, species, unit, price, spread, age) into the sales desk instead of returning one anonymous number from `manage_markets` (`tools/registry/market-rhythm.ts:110-171`).
- Project `weightClassAdvice` output with `WEIGHT_CLASSES` bounds and the herd's average weight into the Animals desk (`market-rhythm.ts:39-42,294-309`).
- Publish a sale preview (price per head, commission, shrink, transport multiplier, net) from the same values the sale settles (`registry-livestock.ts:2872-3026`), so the preview equals the receipt.
- Unit metadata and a kg/lb preference for weights; the herd observation today carries `avgWeightKg` only (`herd-plan.ts:459-469`).
- A bid history record and a target-weight/price alert record with a tool.
- Buyer distance and reliability if the catalog holds them; otherwise state them as not published on the row.
- Declare `lotId` and `herdId` on the `manage_markets` form so the lot bid and herd read are reachable without the JSON editor (`action-fields.ts:736-740`).
- Per-delivery outcomes and payment history are not persisted (`buyer-card.tsx:105-117`); the engine gap stays out of scope.

## Accessibility

- Weight classes are text labels plus a band, never colour alone; the band marker's accessible name includes the class word and kilos.
- Advice is a full sentence, not only an icon or a tone.
- All prices show the unit ($/lb, $/cwt, $/head) and weights show kg or lb from a settings toggle.
- The bid table is keyboard navigable with row actions reachable by Enter.
- Reduced motion stops ticker scrolling; the ticker becomes a static list.
- Keyboard path: bid row -> lot quote -> compare -> sell dialog -> receipt; Escape closes with a discard guard and focus returns to the anchored lot.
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
- **Advice on a typed weight** - prevention: the weight read is anchored to a herd id from the picker, never a free number; recovery: the card names the herd and its recorded average weight.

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
- [ ] Head count is bounded by the lot, weight inputs are unit-labelled with a kg/lb toggle, a herd-anchored read is the default, and a buyer with no bid reads "no bid today", not $0.00.
- [ ] The advice is visibly a recommendation, and the history records the player's choice against it.
- [ ] At 360 px the bid board and sale dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded noisy bid generation and the weight-class advice engine (`market-rhythm.ts:39-42,268-309`).
- A real order executor that converts an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle.
- Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight.
- Buyer standing data and its pricing effects.
- Per-delivery outcomes and payment history, which the engine does not persist (`buyer-card.tsx:105-117`).
