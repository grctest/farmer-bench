# Live animal auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/43-live-animal-auction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a sealed-bid livestock auction with a deterministic ladder, ring fees, shrink and yardage exists inside `manage_livestock action=auction`, but it has no auction sheet, reserve guidance, bid reveal or itemized deductions, and an unsold lot currently costs nothing.

## What the prompt asks for

- An auction day as a market event with species, date and bid climate.
- Consigning animals singly or as a lot, with transport and listing fees posted.
- A reserve with a guidance band and an explanation of what happens if it is not met.
- A reserve failure that is a real, recorded loss (fees plus transport), not a free retry.
- A sealed-bid reveal, highest first, with a reserve line.
- A results panel itemizing hammer, commission, shrink, yardage, trucking and net, or `UNSOLD`.
- A next-step card: re-consign, sell privately or keep.
- Deterministic bids for the same seed, and no editable price field.
- An empty state: "No auction scheduled. The next livestock auction is on day 218."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Auction day card with species and date | no | no | no | No auction calendar for livestock; `alerts`/`deadlines` text only |
| Consign animals as a lot | partial | partial | no | `auction-livestock` (`action-catalog.ts:797-804`) maps to `manage_livestock` with `herd_id`; the `auction` action lives in `registry-livestock-depth.ts:268` |
| Set a reserve with guidance | no | no | no | Reserve is engine-set at `AUCTION_RESERVE_FRACTION` 0.85 (`registry-livestock-depth.ts:89`); a caller reserve is echoed as ignored |
| Bid reveal | no | no | no | `auctionBidsForState` (`livestock-processing.ts:1191`) computes the ladder; nothing renders it |
| Itemized deductions | no | partial | no | `AuctionResult` carries commission, shrink, fee and net (`livestock-processing.ts:658-675`); the inbox flattens them to text |
| Unsold card with recorded loss | no | partial | no | `AUCTION_UNSOLD` returns before any ledger posting (`registry-livestock-depth.ts:432-438`); no card persists |
| Compare auction with cull or direct | no | partial | no | Cull quote appears on the herd Sell tab (`animals-desk.tsx:730-744`); no comparison |
| Empty state | no | no | no | No auction surface exists |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form or a flat result; no = nothing in the dashboard.

## Gaps

- The auction is a raw action, not an event: `action-catalog.ts:797-804` exposes `manage_livestock` with a herd target and no `action: 'auction'` fixed argument, so the player must edit the action in Manual mode (`registry-livestock-depth.ts:268`).
- No consignment sheet: head count, transport condition and hours are schema fields; the transport welfare outcome and fee schedule are computed server-side (`registry-livestock-depth.ts:360-430`).
- No reserve guidance. The reserve is not the player's at all: it is fixed at 85% of the welfare-adjusted base (`:89`, `:419-422`), and `reserveCentsPerHead` is listed in `ignoredArgs` (`:395-402`). The prompt's "set a reserve" fantasy cannot be told without a design decision about whether the player may set it.
- No bid reveal: the ladder (`auctionBidsForState`, `livestock-processing.ts:1191`) is internal, and only the winning summary returns.
- Deductions are not itemized in a panel: the result has `grossCents`, `commissionCents`, `shrinkCents`, `feeCents`, `spreadCents`, `netCents` and `settlement` (`livestock-processing.ts:658-675`), but `OutcomeBanner` shows a flat details list and the journal keeps one line.
- An unsold auction is a free retry: `auctionSale` returns zero fees when the reserve is not met (`livestock-processing.ts:735-745`) and the handler returns `AUCTION_UNSOLD` without posting a cost (`registry-livestock-depth.ts:432-438`). There is nothing to record and nothing to learn from.
- No next-step card: after `AUCTION_UNSOLD` the animal simply stays in the herd with no `re-consign at a lower reserve` or `sell privately` offer.
- `suggestions.ts:97-341` never suggests an auction when animals are at market weight; `glossary.ts` has `cull` (`:178`) but no hammer, shrink, yardage or reserve.

## Proposed UX

- **Auction day card** (Animals desk, above the herd board): `Livestock auction - day 218 - cattle, sheep` with a bid-climate line and `Consign`. When no auction is scheduled, the empty state names the next date.
- **Auction sheet** (one panel): the ring header (house, date, species, demand note), a lot list of eligible herds with head, weight and grade, and two actions: `Consign animals` and `Compare with cull sale`.
- **Consignment sheet**: herd picker, head count with a max, transport condition and hours, then a preview: `8 head - est. hammer 195¢/lb - commission 2.0% - shrink 2.5% - yardage $1.50/head - net estimate $X`. The reserve row shows the engine reserve with a guidance band (`recent similar lots cleared 180-210¢/lb`) and the plain sentence `At this reserve, roughly 1 in 5 similar lots go unsold`.
- **Bid reveal** in the results panel: sealed bids as rows (`Bidder A - 192¢`, `Bidder B - 198¢`), the highest highlighted, and a `your reserve` line so the outcome is obvious at a glance. A `Replay` control re-renders the same rows.
- **Results panel**: hammer, commission, shrink, yardage, trucking, net - one line each - or `UNSOLD - reserve not met` with `Re-consign at a lower reserve` / `Sell privately` / `Keep the animal`.
- **Unsold card** stays in the inbox with the numbers and the animal's feed cost until the next decision.
- Primary flow: Animals -> auction card -> sheet -> consign -> preview -> confirm -> bid reveal -> results -> next step.

## Data and server needs

- An `auctions.livestock` slice in `SalesObservation` (`observe.ts:1980-2008` currently lists machines and land only): next auction day, species, eligible herds, recent clearing range, reserve fraction and a `enablingTool` per row.
- Return the bid ladder and the fee schedule (`livestock-processing.ts:540-563`, `:1178-1215`) as structured data in the result details, not only the winning summary.
- Surface `AuctionResult` lines (`grossCents`, `commissionCents`, `shrinkCents`, `yardageCents`, `feeCents`, `netCents`) into `ToolEnvelopeSummary.details` (`protocol.ts:1231-1238`) so the ticket can itemize.
- Persist an unsold auction outcome (herd, day, reserve, best bid, fees) as a record or inbox card; today nothing survives the turn.
- If the player is to set a reserve, accept it as a bounded, engine-validated input rather than ignoring `reserveCentsPerHead` (`registry-livestock-depth.ts:395-402`); the guidance band would come from recent engine clears.
- Redaction: keep bidder identities and the spread derivation server-side; show the ordered bids and the reserve line.

## Accessibility

- The bid reveal can be skipped or replayed; reduced motion removes the gavel and stamp animations and shows the final table.
- Deductions are a table with a total, ordered for screen readers (label, value, direction).
- Prices show `¢/lb` and total dollars; weights show `lb` and `kg`.
- Reserve guidance is a table with a text summary, never chart-only.
- Keyboard path: auction card -> sheet -> consignment -> preview -> confirm -> results, with focus trapped in the consignment sheet.

## Player mental model and learnability

- **Prerequisites:** the student has a saleable animal and can read a weight and a price per pound.
- **Likely misconception:** the hammer price is what the seller receives. The result panel must itemize commission, shrink, yardage and trucking before the net.
- **First success:** consign one animal, read the reserve band, watch the bid reveal and read the net after deductions.
- **Teaching order:** auction day -> consignment -> reserve guidance -> bid reveal -> deductions -> unsold loss -> re-consign or sell privately.
- **Safe practice:** the first auction is a single animal with the suggested reserve visible and a clear `keep the animal` exit; the fee schedule is shown before confirming.

## Usability risks

- **Setting the reserve too high** - prevention: guidance shows a plausible range and the unsold odds; recovery: `Re-consign at a lower reserve` or `Sell privately` from the results panel.
- **Expecting hammer price as net** - prevention: the preview and result itemize every deduction; recovery: the journal repeats gross, commission, shrink, yardage and net.
- **Forgetting the animal still costs feed if unsold** - prevention: the consignment sheet shows the downside including feed until resale; recovery: the unsold card stays in the inbox with those numbers.
- **Trust risk - reading the bid reveal as rigged** - prevention: the reveal states that the same seed reproduces the same bids and lists them in order with the reserve line; recovery: a replay shows identical rows.

## Emotional experience and pacing

- **Before:** anticipation on sale day.
- **During:** tension at the bid reveal, especially when a bid sits near the reserve.
- **After:** elation when the hammer falls your way; a fair, recorded loss when unsold.
- **Peak and ending:** the bid reveal is the peak; the net-to-you results panel is the ending. Remove mystery: every deduction has a line.

## Juice and feedback moments

- **Bid reveal** (level 3, milestone): sealed bids flip in order with the highest highlighted and the reserve line drawn; reduced motion: static list; sound: an auctioneer murmur, opt-in.
- **Hammer falls** (level 3): the gavel drops and the net counts down through the deductions; reduced motion: final table; sound: a gavel, opt-in.
- **Reserve failed** (level 2): `UNSOLD - reserve not met` appears with the numbers, never a silent return; reduced motion: static card; sound: none.
- **Reserve guidance** (level 1, decision surface): the marker moves against recent clearing prices and the odds note updates; reduced motion: table; sound: none.

## Open questions

- Do students read the reserve guidance, or ignore it on the first try?
- Is the unsold loss felt better with the animal's feed cost shown?
- Does replaying the same seed actually help a student learn the reserve decision?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An auction can be reached from the Animals desk without editing a raw action.
- [ ] Commission, shrink, yardage and transport are itemized before and after the sale.
- [ ] A reserve-met sale posts net cash after deductions and the ticket reconciles.
- [ ] A reserve-failed sale keeps the animal, shows the numbers and offers the next step.
- [ ] The animal leaves the herd only when the sale actually settles.
- [ ] The same seed produces the same bids on replay.
- [ ] No caller-supplied price is editable in the UI.

## Core dependencies (out of scope)

- Bid generation from price, reserve fraction and commission rates are engine values; the UI displays the resulting bids and deductions.
- Whether an unsold auction charges fees at all is an engine decision; today `auctionSale` reports zero fees on `RESERVE_NOT_MET` (`livestock-processing.ts:735-745`), so the "recorded loss" story needs engine work.
- Shrink and yardage rates, and transport welfare rules, come from the livestock/logistics systems.
- Auction scheduling and buyer demand events come from the market calendar.
- Premium sale tiers and buyer standing effects depend on the core auction model.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The auction is a raw action, not an event: `action-catalog.ts:797-804` exposes `manage_livestock` with a herd target and no `action: 'auction'` fixed argument, so the player must edit the action in Manual mode (`registry-livestock-depth.ts:268`).
  - No consignment sheet: head count, transport condition and hours are schema fields; the transport welfare outcome and fee schedule are computed server-side (`registry-livestock-depth.ts:360-430`).
  - No reserve guidance. The reserve is not the player's at all: it is fixed at 85% of the welfare-adjusted base (`:89`, `:419-422`), and `reserveCentsPerHead` is listed in `ignoredArgs` (`:395-402`). The prompt's "set a reserve" fantasy cannot be told without a design decision about whether the player may set it.
  - No bid reveal: the ladder (`auctionBidsForState`, `livestock-processing.ts:1191`) is internal, and only the winning summary returns.
  - Deductions are not itemized in a panel: the result has `grossCents`, `commissionCents`, `shrinkCents`, `feeCents`, `spreadCents`, `netCents` and `settlement` (`livestock-processing.ts:658-675`), but `OutcomeBanner` shows a flat details list and the journal keeps one line.
  - An unsold auction is a free retry: `auctionSale` returns zero fees when the reserve is not met (`livestock-processing.ts:735-745`) and the handler returns `AUCTION_UNSOLD` without posting a cost (`registry-livestock-depth.ts:432-438`). There is nothing to record and nothing to learn from.
  - No next-step card: after `AUCTION_UNSOLD` the animal simply stays in the herd with no `re-consign at a lower reserve` or `sell privately` offer.
  - `suggestions.ts:97-341` never suggests an auction when animals are at market weight; `glossary.ts` has `cull` (`:178`) but no hammer, shrink, yardage or reserve.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
