# Land auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/52-land-auction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already runs a fair, deterministic first-price sealed-bid auction with soil/cycle reserve guidance, neighbour bids, a real cash check on a sale win and a lease created on a rent win; but the dashboard never shows an open lot, never shows the guidance it computes, has no sealed-bid confirmation or result reveal, and the only reserve the player can see is the exact reserve of a lot they already won.

## What the prompt asks for

- Land auctions as a seasonal opportunity with real parcels, soil and neighbour interest.
- Reserve guidance derived from soil and the commodity cycle, shown as a range and never the exact reserve.
- One sealed bid, confirmed and uneditable, then a wait for clearing.
- Deterministic neighbour bids presented as a fair, repeatable market rather than randomness.
- A plain outcome: won (lease signed, cash posted), outbid, or reserve not met (nothing changes).
- An auction board card, a listing sheet, a bid dialog, a clearing result and a lease card in Guided Farm.
- Manual: Market > Land auctions and Holdings > Leases. AI cockpit: the model's reserve estimate, bid and outcome.
- Warnings for a bid above cash and a bid below the likely reserve.
- A failed auction leaves cash and holdings unchanged and keeps the result card in the inbox.
- Withdraw a bid before close where the rules allow, and an empty state naming the next listing day.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse open auction lots with acreage and soil | partial | partial | no | `get_land_auctions` is a generic specialist action `action-catalog.ts:1262-1277` (`land-auctions.ts:132-300`); the Land table reads records `land-desk.tsx:563-624`, and lots are only recorded after a win `land-auctions.ts:326,520-650` |
| Reserve guidance range | partial | partial | no | Computed `land-auctions.ts:245-290`; only raw dotted cents keys survive the preview flattening `preview-details.ts:17-63`; no designed range chip |
| Neighbour-interest hint | no | partial | no | `topNeighbourBidCentsPerAcre`, `neighbourBidCount` `land-auctions.ts:270-290`; the count is dropped by the Guided waterfall `settlement-preview.ts:246-279` |
| Sealed bid entry (per acre, total, deposit, financing) | partial | partial | no | Generic form from schema `action-dialog.tsx:447-550`; action `action-catalog.ts:836-840` |
| Confirm the bid as sealed and final | partial | partial | no | Generic Review/Do it `action-dialog.tsx:133-151`; a losing bid changes nothing and can be re-bid `land-auctions.ts:424-500` |
| Budget check before submission | partial | partial | no | Cash checked after a win `land-auctions.ts:585-600`; no max-bid display in the dialog |
| Results reveal: won / outbid / below reserve | partial | partial | no | Outcome banner code only `outcome-banner.tsx:179-231`; details in journal `journal-panel.tsx:199-227` |
| Lease/purchase card after a win | partial | partial | no | Lease files `land-desk.tsx:444-488`; parcels table `land-desk.tsx:366-442`; no link from the result |
| Withdraw a bid before close | no | no | no | No withdraw tool; `withdrawn` is only an existing lot status `land-auctions.ts:326` |
| Deterministic fairness explained or replayable | no | no | no | Engine settles deterministically `land-auctions.ts:446-470`; UI says nothing |
| Empty state with the next opening | partial | no | no | `No land auction lots reported.` `land-desk.tsx:566-567` |
| Model's valuation, bid and outcome | no | no | no | Transcript tool names only `protocol.ts:270-277`; `bid_on_land_auction` maps to `other` `decision-trace.ts:85-97` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The auction card is structurally empty before a bid. `auctionRows` reads `context.records` (`land-desk.tsx:181,563-624`; `land-plan.ts:231-255`), records are walked from farm state (`records.ts:178-231`), and `state.landAuctions.lots` only receives won or withdrawn lots (`land-auctions.ts:326,520-650`). The catalog lots built by `get_land_auctions` are never persisted.
- The one place lot data does exist is collapsed. `sales.auctions.land` carries lot id, parcel, kind, opening bid, reserve, book value and enabling tool (`observe-views.ts:1061-1116`), but `EngineSlice` renders arrays as `land N rows` (`market-depth.tsx:594-611`; `market-desk.tsx:724`).
- Reserve guidance has no surface: the engine computes `engineReserveCentsPerAcre` from purchase price, soil class, acres, opening bid and the commodity cycle, plus a top-neighbour bid (`land-auctions.ts:195-290`), and the only way to see it is a generic preview of `get_land_auctions`, where it survives as a dotted cents key (`preview-details.ts:17-63`) with no range, no `guidance, not reserve` label and no neighbour context.
- The bid form cannot pick a lot. `auctionId` is a text input because entity options come only from records (`entity-options.ts:78-105`) and no open lot is a record; the player must copy an id from a tool result.
- "Sealed and final" is not true yet: a below-reserve or outbid bid returns the unchanged state (`land-auctions.ts:424-500`), so the player can bid again immediately, and there is no bid receipt to make the first bid feel committed.
- The cash check is late and partial: `INSUFFICIENT_FUNDS` is returned only after the auction is won (`land-auctions.ts:585-600`), with `enablingTool: 'borrow_operating_line'`, while the dialog shows no cash, no deposit and no maximum bid.
- The result is a code, not a reveal. `AUCTION_BELOW_RESERVE` and the outbid code fall through `explainCode`'s underscore fallback (`language.ts:32-37`); `reserveCents`, `suggestedBidCents` and the winning neighbour bid sit in the details expander (`journal-panel.tsx:199-227`).
- The only reserve shown to the player is the exact historical reserve in the won-lot row (`land-desk.tsx:589-616`), which teaches that reserves are knowable and undercuts the guidance-only rule.
- No glossary entry explains reserve, opening bid, sealed bid or first-price; the glossary stops at Fee simple, Crop share and Easement (`glossary.ts:353-371`).

## Proposed UX

- **Auction board card** (Market tab, and mirrored on the Land desk): one row per open lot with a gavel icon, parcel id, `80 ac · soil 2`, closes-in chips (`closes in 6 days`), a quiet guidance chip (`likely $3.2k-$3.6k/ac`), and `2 neighbours interested`. Open lots sort by closing day; closed lots collapse into a `Past auctions` expander.
- **Listing sheet**: map tile with a list alternative, soil class and features (flood risk, program eligibility), current use, expected annual income, and the guidance block: `Typical reserve for this soil and corn price: $3,200-$3,600/ac. This is guidance, not the reserve.` with a `Why this range?` expander naming soil class and the commodity cycle index.
- **Valuation worksheet**: acres, your bid per acre, total, expected rent or crop income, and a `max bid from cash` figure; the student can play with the number and watch the payback estimate move before committing.
- **Bid dialog**: a single per-acre field with a live total, deposit line, financing source, cash-on-hand line, and two inline warnings - `This bid exceeds your cash` and `Your bid is below the likely reserve`. A quiet `Your bid is 12% above guidance` note when it is high.
- **Sealed-bid confirm**: a final step that restates per-acre, total, deposit and `Your bid is sealed. It cannot be edited after this.` with `Submit sealed bid` as the only primary; the receipt is kept in the inbox even when the bid loses.
- **Results reveal card**: one of three stamps - `Won: 80 ac at $3,450/ac`, `Outbid: the winning bid was $3,700/ac`, `Reserve not met: the parcel was not sold` - each with `Nothing was charged` where true, the neighbour-interest hint that preceded it, and a footer with the next auction date.
- **Lease/purchase card**: terms, cash effect, and `Open lease` or `Open parcel` links into the existing Land desk tables.
- **Primary flow**: Market > Auctions > listing > worksheet > bid > sealed confirm > result reveal > lease card > Land desk.
- **Empty state**: `No land auctions open. The next listing opens on day 205.` with a `Remind me` chip that pins it to the inbox.

## Data and server needs

- Project open catalog lots into `TurnContext` (a `landAuctions` desk view or an EntityRecord kind) so the board and the bid picker have real entities; `get_land_auctions` already assembles them (`land-auctions.ts:132-300`).
- Type `sales.auctions` (`protocol.ts:813` is `unknown`) and render `sales.auctions.land` as a table instead of a collapsed slice (`observe-views.ts:1061-1116`).
- Expose the guidance `engineReserveCentsPerAcre` and neighbour count only; redact `reserveCents` for open lots in every projection, including the won-lot record shown at `land-desk.tsx:589-616`.
- Persist a sealed bid receipt (lot, per-acre, total, day, status) so the bid is final, the inbox can keep it, and a withdraw verb has something to withdraw.
- Return a pre-submit budget quote (cash, deposit, max bid) from the bid preview, and keep the engine's post-win check as the authority (`land-auctions.ts:585-600`).
- Link the bid result's `leaseId`/`parcelId` to the lease-file and parcel rows so the result card can jump to them.
- Add a `landAuction` glossary set (reserve, opening bid, sealed bid) and a hint for `bid_on_land_auction` (`hints.ts:3-32`).

## Accessibility

- Keyboard path: Market > Auctions > listing row > worksheet > bid field > sealed confirm > result; focus lands on the result stamp and returns to the board on close.
- The result is announced politely with the full sentence, not only the stamp color; `won`/`outbid`/`no sale` each have distinct text and icon.
- Guidance is a text range with units, never a gauge alone; bid figures are tabular and right-aligned.
- The map has a text description; the neighbour hint is words (`2 neighbours interested`), not a glow.
- Reduced motion removes the envelope reveal and shows the result card directly; the winning-bid line is present either way.
- Sealed state is conveyed in text (`Sealed - cannot be edited`) as well as by disabling the field.

## Player mental model and learnability

- **Prerequisites:** the student knows parcels have acreage and soil quality, has seen a crop income or rent figure, and understands that a bid is money promised.
- **Likely misconception:** the guidance is the reserve, and a sealed bid can be changed if it loses. Both need explicit copy: `guidance, not the reserve` and `sealed and final`.
- **First success:** bid on the first small parcel with no competitors, win inside the guidance band, and read the lease card.
- **Teaching order:** read the listing and soil > estimate income > read the guidance range > bid once > read a won, outbid or reserve-not-met result.
- **Safe practice:** the new-player auction has one transparent parcel and no competitors, and the worksheet previews the total before the sealed step.

## Usability risks

- **Treating a sealed bid as editable** - prevention: the confirm step restates the exact per-acre and total and says `sealed and final`; recovery: the receipt stays in the inbox and a withdraw verb exists before close if the rules allow it.
- **Bidding more than cash on hand** - prevention: the dialog shows cash, deposit and the maximum bid, and warns inline; recovery: the engine refuses with `INSUFFICIENT_FUNDS` and names `borrow_operating_line`.
- **Reading "outbid" as a loss of cash** - prevention: the result says `Nothing was charged`; recovery: the result card keeps the winning bid and the next auction date.
- **Trusting a neighbour bid as random** - prevention: the result repeats the neighbour-interest hint that preceded it; recovery: the same seed and lot show the same clearing on a replay.

## Emotional experience and pacing

- **Before:** curiosity and a competitive itch while reading the parcel and the neighbour note.
- **During:** commitment tension as the sealed bid locks.
- **After:** elation on a win, a fair sting on an outbid, relief that a no-sale costs nothing.
- **Peak and ending:** the envelope reveal is the peak; the lease or purchase card with the cash effect is the ending. Remove any sense that the outcome was arbitrary.

## Juice and feedback moments

- **Bid confirm** (level 1): the total and deposit lock into a sealed summary; reduced motion: same; sound: none.
- **Results reveal** (level 3, first auction only): the envelope opens and the outcome stamp lands beside the winning bid; reduced motion: the result card appears directly; sound: seal crack, opt-in.
- **Reserve guidance chip** (level 0): a quiet range chip with no gauge; reduced motion: same; sound: none.
- **Lease signed** (level 2): the lease row rises into the Land desk with the rent and term; reduced motion: row appears; sound: none.

## Open questions

- Does a neighbour-interest hint make the auction feel fairer or more like a tease?
- What first-parcel value makes a win feel earned but not trivial?
- Should losing bidders see the whole bid ladder or only the winning bid?

## Acceptance criteria

- [ ] A student can find an open land auction, read it and bid without JSON or a tool name.
- [ ] Reserve guidance is shown as a range without revealing the exact reserve of an open lot.
- [ ] A sealed bid is confirmed as final, with per-acre, total and deposit restated.
- [ ] Insufficient cash is caught before submission with a maximum bid shown.
- [ ] A winning bid posts cash and records the lease or parcel; an outbid or reserve-not-met bid changes nothing and says so.
- [ ] Neighbour bids are deterministic for the same seed and the result is presented as fair.
- [ ] The result card explains won, outbid or no sale in plain language with the next step.
- [ ] The result links to the lease or parcel record.
- [ ] The empty state names the next opening or offers a reminder.
- [ ] No open-lot reserve is visible anywhere in the UI.

## Core dependencies (out of scope)

- Reserve derivation from soil and commodity cycle, and neighbour bid generation, are engine logic (`land-auctions.ts:120-300`).
- Auction scheduling and listing supply come from the market/land catalog.
- Lease and purchase accounting come from the land/finance systems.
- Financing options depend on the lender system.
- Bid persistence, receipts and a withdraw rule are engine state work; the UI can only reflect what the core records.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The auction card is structurally empty before a bid. `auctionRows` reads `context.records` (`land-desk.tsx:181,563-624`; `land-plan.ts:231-255`), records are walked from farm state (`records.ts:178-231`), and `state.landAuctions.lots` only receives won or withdrawn lots (`land-auctions.ts:326,520-650`). The catalog lots built by `get_land_auctions` are never persisted.
  - The one place lot data does exist is collapsed. `sales.auctions.land` carries lot id, parcel, kind, opening bid, reserve, book value and enabling tool (`observe-views.ts:1061-1116`), but `EngineSlice` renders arrays as `land N rows` (`market-depth.tsx:594-611`; `market-desk.tsx:724`).
  - Reserve guidance has no surface: the engine computes `engineReserveCentsPerAcre` from purchase price, soil class, acres, opening bid and the commodity cycle, plus a top-neighbour bid (`land-auctions.ts:195-290`), and the only way to see it is a generic preview of `get_land_auctions`, where it survives as a dotted cents key (`preview-details.ts:17-63`) with no range, no `guidance, not reserve` label and no neighbour context.
  - The bid form cannot pick a lot. `auctionId` is a text input because entity options come only from records (`entity-options.ts:78-105`) and no open lot is a record; the player must copy an id from a tool result.
  - "Sealed and final" is not true yet: a below-reserve or outbid bid returns the unchanged state (`land-auctions.ts:424-500`), so the player can bid again immediately, and there is no bid receipt to make the first bid feel committed.
  - The cash check is late and partial: `INSUFFICIENT_FUNDS` is returned only after the auction is won (`land-auctions.ts:585-600`), with `enablingTool: 'borrow_operating_line'`, while the dialog shows no cash, no deposit and no maximum bid.
  - The result is a code, not a reveal. `AUCTION_BELOW_RESERVE` and the outbid code fall through `explainCode`'s underscore fallback (`language.ts:32-37`); `reserveCents`, `suggestedBidCents` and the winning neighbour bid sit in the details expander (`journal-panel.tsx:199-227`).
  - The only reserve shown to the player is the exact historical reserve in the won-lot row (`land-desk.tsx:589-616`), which teaches that reserves are knowable and undercuts the guidance-only rule.
  - No glossary entry explains reserve, opening bid, sealed bid or first-price; the glossary stops at Fee simple, Crop share and Easement (`glossary.ts:353-371`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
