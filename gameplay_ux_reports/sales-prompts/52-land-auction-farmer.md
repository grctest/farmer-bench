# Land auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/52-land-auction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `bid_on_land_auction` clears deterministic neighbour bids and the Land desk already lists lots with opening bid and reserve, but the board is an id-first table, reserve guidance and neighbour hints are never surfaced, the exact reserve is shown instead, the auction is picked by typing an id, and a bid has no sealed-bid summary, no unit explanation and no lasting result card. The generic Review dry-run also reveals the deterministic clearing outcome before submission, which undercuts a sealed bid.

## What the prompt asks for

- Land auctions as a seasonal opportunity with real parcels, soil and neighbour interest.
- Reserve guidance derived from soil and the commodity cycle, labelled as guidance, with the exact reserve never revealed.
- A sealed bid submitted once, after a confirmation that restates per-acre bid, total, deposit and "sealed and final".
- Deterministic neighbour bids presented as a fair, repeatable market.
- A plain outcome: won (lease signed, cash posted), outbid (winning bid shown), or reserve not met (nothing changes).
- A listing sheet with map, soil, current use, structures, expected income, guidance and a neighbour-interest note.
- A bid form with per-acre field, stepper, quick chips (low/mid/high), cash bound and a listing maximum, with total and deposit updating live and the financing source defaulted.
- A results reveal and a lease or purchase card, plus an empty state naming the next listing day.
- Keyboard completion with a discard guard, tabular bid figures, a text map description, reduced motion, and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Auction board with acreage, soil, guidance and countdown | partial | partial | partial | The Land desk auction table shows lot id, parcel id, status, opening bid and reserve (`land-desk.tsx:573-634`), read from generic records (`land-plan.ts:236-261`); `get_land_auctions` computes soil, engine reserve, per-acre reserve, top neighbour bid, neighbour count, window and days-to-close (`land-auctions.ts:167-272`) but is only linked as an info-desk inspect action (`info-desk.tsx:622-625`); `bid_on_land_auction` has no trace domain (`decision-trace.ts:22-103`) |
| Listing sheet with soil, use, income, guidance, neighbour note | partial | partial | partial | Those values exist in the get tool (`land-auctions.ts:229-271`); none is rendered as a sheet; selecting the lot shows raw record fields (`land-desk.tsx:311-366`) |
| Bid form: per-acre, chips, bounds, total, cash after, max | partial | partial | no | The generated schema requires one of `auctionId`/`auction_id` and one of `bidCents`/`bidCentsPerAcre`/`bid` (`registry.ts:535-538`); no field overrides exist (`action-fields.ts` has no `bid_on_land_auction` entry) and no summary case (`action-summary.ts:445-485`) |
| Sealed confirm restating the bid as final | partial | partial | no | The generic Review/confirm exists (`action-dialog.tsx:470-490`); no copy says sealed and final; no withdraw verb exists (the `withdrawn` status at `land-auction-state.ts:22` is only read, `land-auctions.ts:316-325`) |
| Results reveal: won / outbid / reserve not met | partial | partial | partial | The tool returns the outcome, reserve, top neighbour bid and a suggested bid (`land-auctions.ts:457-484`, `:648-667`); the generic receipt shows settlement-shaped lines (`settlement-preview.ts:37-50`); there is no dedicated result card |
| Lease or purchase card after a win | partial | partial | no | A win writes the lease, parcel and field (`land-auctions.ts:494-572`, `:614-668`); the lease file table lists it afterwards (`land-desk.tsx:454-498`); nothing ties the receipt to it |
| Budget check before submitting | partial | partial | no | Cash is checked only on a sale win (`land-auctions.ts:575-588`); no maximum bid or cash-after is shown first |
| Neighbour bids shown as deterministic and fair | no | no | partial | Neighbours bid deterministically (`land-auctions.ts:207-221`, `:423-435`); the UI shows no hint and no replay explanation |
| Exact reserve never rendered | no | no | no | The reserve is a table column (`land-desk.tsx:622-625`) and a slice field (`observe-views.ts:1546`); the bid tool also echoes it when a bid is below reserve (`land-auctions.ts:404-421`) |
| Empty state naming the next listing | partial | partial | no | "No land auction lots reported." (`land-desk.tsx:576-577`); `lastAuctionDay` exists in state (`land-auction-state.ts:41-47`) but is not shown |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **Guidance is invisible while the exact reserve is visible.** `get_land_auctions` computes the soil/cycle quote (`land-auctions.ts:174-201`) but the table prints the reserve instead, which is the one number the prompt says to withhold.
- **The auction is typed, not picked.** `bid-land` has no target argument (`action-catalog.ts:1239-1245`) and `auctionId` has no entity option (`entity-options.ts:171-481`), so the player must know and type the auction id.
- **No bid summary.** Total (per-acre x acres), closing costs, cash after and maximum bid are never shown; the engine charges `priceCents + closingCostsCents` on a sale win (`land-auctions.ts:575-577`).
- **No sealed confirmation copy and no withdraw.** The Review step is generic; nothing says the bid cannot be edited, and no withdraw action is offered before close (`land-auction-state.ts:22` has the status but no writer).
- **No neighbour interest hint.** `topNeighbourBidCentsPerAcre` and `neighbourBidCount` exist in the listing data (`land-auctions.ts:253-265`) but are not rendered.
- **No result card.** Outbid and reserve-not-met are outcome banners; the winning bid now survives the receipt (no four-line cap, `settlement-preview.ts:37-50`) but is raw-labelled and mixed with per-acre and total money.
- **No countdown or next listing date.** `daysUntilClose` and `closesDay` exist (`land-auctions.ts:268-270`, `land-auction-state.ts:18-21`) but the table shows neither; the empty state has no date.
- **No deposit exists.** The core charges the full price plus closing costs on a win; the prompt's deposit line has nothing behind it and must not be faked.
- **No lease card.** A won rent lot creates a lease and a field, but the player sees a generic receipt.
- **The bid field's unit is ambiguous.** `bidCentsPerAcre` is multiplied by acres for a sale lot but taken as the rent rate for a rent lot; `bidCents` is a lot total for a sale but a per-acre rent for a rent lot, and `bidUnit` is returned but not shown (`land-auctions.ts:386-396`). The form exposes several alias spellings at once (`registry.ts:535-538`).
- **The sealed bid can be previewed.** Neighbours are deterministic, so the Review dry-run of `bid_on_land_auction` shows whether the bid wins before the player commits (`dry-run.ts:27-57`, `land-auctions.ts:423-435`).
- **The reserve can be probed.** A below-reserve bid is rejected with the reserve and a suggested bid (`land-auctions.ts:404-421`), so a player can binary-search the exact reserve the prompt wants hidden.
- **The suggested bid mixes units.** On a loss it takes `Math.max(reserveCents, topNeighbourBidCentsPerAcre)` (`land-auctions.ts:472-478`), where the first is a lot total for sale lots and the second is per acre.
- **Closed lots share the open table.** `auctionRows` reads every lot record with a bid or reserve (`land-plan.ts:245-249`), so won, lost and withdrawn lots sit in the same table with only a status word.

## Proposed UX

- **Auction board** in the Land desk: one card per open lot, titled by parcel label and acreage, with soil grade, kind chip (sale, rent, renewal), a guidance chip ("typical reserve $3,200-$3,600/ac - guidance, not the reserve"), a neighbour note ("2 neighbours have bid before on this soil") and "closes in N days"; a closed lot stays with a result chip.
- **Listing sheet** opened from a card: parcel summary, soil, current use, structures, expected annual income, the same guidance range with a one-line derivation ("from soil quality and the corn cycle"), and the opening bid. The exact reserve is not rendered on this sheet.
- **Bid dialog:** one dollar field whose unit changes with the lot kind and is stated ("bid per acre" for rent, "total bid" for a sale), with a stepper and three chips (guidance low, midpoint, high), a live summary of bid total, closing costs, cash after and maximum bid (bounded by cash and the listing maximum), a financing select defaulted to cash, and a warning when the bid is far above guidance or below the likely reserve.
- **Sealed confirm step:** "Your bid is $276,000 ($3,450/ac plus $X closing). It cannot be changed after submit." with one Submit button naming the total, and a Withdraw action while the lot is open if the rules allow.
- **Result card** kept in place: "Won P-22 at $3,450/ac" with cash posted, or "Outbid - the winning bid was $3,700/ac" with your bid beside it and "Nothing was charged", or "Reserve not met - nothing charged", each with "Back to the board".
- **Lease or purchase card** after a win: acres, annual rent or purchase price, closing costs, the new field and a link to the parcel.
- **Primary flow:** board -> listing -> bid -> sealed confirm -> result -> lease card. Three layers maximum, one dialog deep.
- **Withholding is deliberate:** guidance in Guided Farm; the exact reserve stays in evidence and in the AI cockpit only if the observability setting shows it, labelled as such. The dry-run preview should be disabled for the sealed bid, or should show the range and not the clearing outcome.

## Data and server needs

- Extend the `auctions.land` slice (`observe-views.ts:1530-1550`) with `acres`, `soilClass`, `kind`, `openingBidCents`, `engineReserveCentsPerAcre`, `topNeighbourBidCentsPerAcre`, `neighbourBidCount`, `daysUntilClose`, `closesDay` and `windowCode`; the get tool already computes most of these (`land-auctions.ts:229-271`).
- Decide the reserve redaction: either drop `reserveCents` from the player projection (`observe-views.ts:1546`) and keep it in evidence, or relabel it explicitly as the actual reserve and drop the guidance story.
- Bind `auctionId` to a picker over the land auction lots (`entity-options.ts:171-481`) instead of a free-text id.
- Add `action-fields` metadata for the bid: dollar unit, min from opening bid, max from cash, step and quick chips; add an `action-summary` case showing total, closing costs, cash after and maximum bid.
- The failure data already returns `reserveCents`, `reserveCentsPerAcre`, `engineQuoteCentsPerAcre`, `suggestedBidCents`, `topNeighbourBidCentsPerAcre` and the clearing result (`land-auctions.ts:457-484`); surface them in a result card with explicit units.
- Show `bidUnit` beside every bid figure (`land-auctions.ts:396`).
- Keep the receipt's money lines (already whole) and add outcome words ("won", "outbid", "reserve not met") and "nothing charged" for the two no-win paths.
- Add the next listing date to the empty state from `lastAuctionDay` or the catalog's opening days.

## Accessibility

- Keyboard: board -> listing -> bid field -> chips -> stepper -> summary -> Submit; Escape closes the bid dialog with a discard guard once a bid is typed and returns focus to the listing card.
- Results are words ("won", "outbid", "reserve not met") plus numbers; bid figures are tabular with `$` per acre and total.
- Guidance is a text range, never a gauge alone; the map has a text description.
- Reduced motion removes the envelope reveal and shows the result card directly.
- At 360 px the listing sheet and bid summary stack in one column with no horizontal overflow; chips and stepper keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows parcels have acreage and soil quality and has seen a crop income estimate.
- **Likely misconception:** guidance is the reserve. It is a range derived from soil and the commodity cycle, so the chip must say "guidance, not the reserve" and no exact reserve should be shown.
- **First success:** bid on the first small parcel with no competitors, win inside the guidance band, and see the lease card.
- **Teaching order:** read the listing and soil -> estimate income -> read guidance -> bid once -> read a won, outbid or reserve-not-met result.
- **Safe practice:** the new-player auction has one transparent parcel and no competitors, so a sealed bid is learned without a loss.

## Usability risks

- **Treating a sealed bid as editable** - prevention: the confirm step says sealed and final with the exact per-acre and total; recovery: a withdraw action before close where the rules allow.
- **Entering the bid in the wrong unit** - prevention: the field states "per acre" or "total" for this lot and shows the derived other figure; recovery: the summary shows both and the engine's `bidUnit`.
- **Bidding more than cash on hand** - prevention: the dialog shows max bid and caps the field; recovery: the engine names required and available cash.
- **Reading "outbid" as lost cash** - prevention: the result card leads with "Nothing was charged"; recovery: it keeps the winning bid and the next auction date.
- **Guidance read as the reserve** - prevention: the chip label and the listing sentence; recovery: the result says whether the reserve was met and at what level.
- **Trust risk - the exact reserve shown while the copy calls it guidance** - prevention: render one or the other, never both; recovery: relabel the column if the reserve is deliberately public.
- **Trust risk - the preview spoils the sealed outcome** - prevention: no clearing preview for this action; recovery: the result card explains the deterministic bids after the fact.
- **A no-sale read as a charge** - prevention: both no-win outcomes lead with nothing charged; recovery: the cash line confirms the unchanged balance.

## Emotional experience and pacing

- **Before:** curiosity and a competitive itch while reading the parcel and the neighbour note.
- **During:** commitment tension as the sealed bid is entered and cannot be edited.
- **After:** elation on a win, a fair sting on an outbid, relief that a no-sale costs nothing.
- **Peak and ending:** the envelope reveal is the peak; the lease or purchase card with the cash effect is the ending. Remove any sense that the outcome was arbitrary by naming the deterministic neighbour bids.

## Juice and feedback moments

- **Bid confirm** (level 1): the total and summary lock into a sealed-bid block that cannot be edited; reduced motion: same; sound: none.
- **Results reveal** (level 3): the envelope opens and the outcome stamp lands with the winning bid beside yours; reduced motion: direct result card; sound: seal crack, opt-in.
- **Reserve guidance badge** (level 0): a quiet range chip on the listing with no gauge; reduced motion: same; sound: none.
- **Lease signed** (level 2): the new parcel appears in Holdings while cash settles; reduced motion: static card; sound: none.

## Open questions

- Does showing neighbour interest hints make the auction feel fairer or more like a tease?
- What is the right first parcel value so a win feels earned but not trivial?
- Should losing bidders see the whole bid ladder or only the winning bid?
- Is the reserve deliberately public in this game, or should it be withheld from the player and kept in evidence?
- Should a sealed-bid action ever expose a dry-run clearing preview?

## Acceptance criteria

- [ ] A student can find a land auction, read it and bid without JSON.
- [ ] Reserve guidance is shown as guidance, and the exact reserve is either withheld or explicitly labelled.
- [ ] A winning bid posts cash and records the lease or parcel; an outbid or reserve-not-met bid changes nothing.
- [ ] Neighbour bids are deterministic for the same seed and are presented as a fair result.
- [ ] A sealed bid is confirmed as final before submission and cannot be previewed to its outcome.
- [ ] Insufficient cash is caught before submission with a maximum bid shown.
- [ ] The result card explains the outcome in plain language and keeps the winning bid beside the player's.
- [ ] No listing id is typed by hand; the auction is opened from a named parcel card.
- [ ] The bid field states its unit, is bounded, dollar-labelled and defaulted, with total, closing costs, cash after and max shown before Submit.
- [ ] The confirm step restates the bid as sealed and final, and Submit names the total.
- [ ] The clearing result is an in-dialog receipt with the outcome word and the cash effect.
- [ ] The bid flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Reserve derivation from soil and the commodity cycle, and neighbour bid generation, are engine logic (`land-auctions.ts:174-221`, `lease-engine.ts`).
- Auction scheduling and listing supply come from the market/land engine and catalog.
- Lease and purchase accounting come from the land/finance systems (`land-auctions.ts:494-668`).
- Financing options depend on the lender system; there is no deposit path in the core today.
- A withdraw verb does not exist in the core; the `withdrawn` status is only read.
