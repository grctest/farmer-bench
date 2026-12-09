# Cash bid and weight advice - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine can quote noisy cash bids, anchor them to a lot and advise by weight class, and the dashboard can reach those reads through `manage_markets` and sell livestock through the guided chores, but there is no bid board, weight card, buyer comparison or settlement ticket.

## What the prompt asks for

- Noisy cash bids presented as quotes with a spread, a time and a source.
- Weight classes in plain language: too light, still finishing, ready to go.
- Sell-or-wait advice shown as an arguable recommendation with its reasoning, not an oracle.
- Every bid anchored to a real lot (species, weight, grade, unit).
- The gap between a bid and a final check: fees, hauling, shrink, grade.
- One-step action from a signal to a sale or a working order.
- A bid board, an animal weight card, a lot quote card, a buyer comparison table, a settlement ticket and an advice explainer.
- Stale or mismatched bids that can never settle a sale.
- Confirmation that the same seed produces the same bids and advice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read cash bids with time and spread | no | partial | no | `manage_markets` `bid` returns bid, unit, spread and basis (`tools/registry/market-rhythm.ts`), but only as Inbox text. |
| Anchor a bid to a lot | no | partial | no | `bid` accepts `lotId`; the form is a generic `SchemaForm` with an id field. |
| Weight advice with reason | no | partial | no | `manage_markets` `weight` returns the assessment for cattle/hogs; the herd card shows species and head only (`components/game/selected-entity.tsx#summaryFor`). |
| Compare buyers net of hauling/fees | no | no | no | No buyer table or net computation exists in the UI. |
| Sell animals with preview | partial | partial | partial | Guided `sell-livestock` chore (`game/action-catalog.ts#DEFINITIONS`) and `send_to_processing` specialist; preview is `PreviewResults`, not a ticket. |
| Working order on a lot | no | partial | partial | `place_limit_order` is a generic tool form (`tools/registry/markets.ts`). |
| Alert on price or weight | no | no | no | `AlertList` is read-only. |
| Bid history | no | no | no | No market history view; `RecordsDialog` shows entity ids only. |

## Gaps

- `TurnContext.herds` carries whatever the observation slice emits, and the UI reads only species and head; average weight, days on feed and daily gain are never shown.
- `manage_markets` is a single generic tool form with an `action` enum; the player must know that `bid`/`weight` exist and type a lot id.
- The Inbox entry for a bid is `describeData` text (key: value lines) with a raw JSON expander, not a quote card with freshness.
- There is no link from a bid card to the lot it refers to, and no lot quote card that pins species, weight, grade and unit together.
- The sale preview shows tool envelope data (code, changed sections, flat details), not head × weight × price with grade, shrink, hauling, commission and net.
- Buyer comparison does not exist anywhere, and the engine's channel list is only visible as raw records.
- No stale-bid guard is presented to the player; the engine may reject it, but the UI cannot explain before submission.

## Proposed UX

- **Market desk → Bid board** (new tab in `MarketDeskDialog`, also a compact `BidBoardCard` in Guided Farm): rows per buyer with species, unit, bid, spread, freshness ("good 4h"), standing star, and a filter "Only bids I can settle". A row action `Use my lot` opens the lot picker.
- **Lot quote card**: the exact lot (head, live weight, grade, unit, expected shrink), the settleable quote, the bid age and a primary `Sell` / `Place order` pair.
- **Animal weight card** in Holdings (Animals section): average weight, weight-class band with light/target/heavy markers, days on feed, daily gain and the advice sentence with its one-line reason and a `Sell anyway` option.
- **Buyer comparison**: small table with headline bid, hauling, fees, shrink, net, distance and reliability, sorted by net.
- **Sell dialog**: preview lines head × weight × price, grade adjustment, shrink, hauling, commission, net; on confirm show a settlement ticket and journal entry.
- **Advice explainer**: expandable "Why this advice?" with the numbers; confidence as a word ("strong", "mixed", "thin market").
- Stale bid state: the card shows age and disables settlement with "This bid is 6 hours old and no longer valid" plus `Refresh`.

Primary flow: notice a bid line → open bid board → anchor to a herd/lot → read advice and net comparison → preview sale → confirm → read ticket and updated herd card.

## Data and server needs

- Project per-herd marketing fields in `TurnContext.herds`: `avgWeightKg`, `daysOnFeed`, `dailyGainKg`, `speciesId`, `head`, `grade` if available.
- Add `cashBids` to `TurnContext` (buyer, species, unit, bid cents, spread, quoted day/age, standing) sourced from `cashBidCents` and the market channels; or expose `manage_markets` bid results as structured data.
- Add `buyerChannels` and hauling/fee inputs so the client can compute or display net comparisons.
- Extend `PreviewResult` in `protocol.ts` with a typed settlement breakdown (`grossCents`, `gradeAdjustmentCents`, `shrinkCents`, `haulingCents`, `commissionCents`, `netCents`) for livestock sales.
- Make `manage_markets` a first-class guided chore with sub-verbs (Read bids, Read weight advice) instead of an opaque enum form.
- Add an alert creation route/tool if the engine supports it; otherwise keep the control hidden.

## Accessibility

- Weight classes are text labels plus a band, never colour alone; advice is a sentence, not an icon.
- All prices show the unit ($/lb, $/cwt, $/head) and weights show kg or lb with a consistent setting.
- The bid table is keyboard navigable with row actions reachable by Enter; the comparison table has headers and a card view on narrow screens.
- Reduced motion turns the ticker into a static list.
- Stale/fresh status is a word plus an age, not a colour.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A bid always shows its age, spread, unit and buyer before it can be used.
- [ ] Weight advice states its thresholds and reason, and can be ignored.
- [ ] Net after hauling, fees and shrink is shown before the sale.
- [ ] A stale or mismatched bid can never settle a sale.
- [ ] The same seed produces the same bids and advice for the same lots.

## Core dependencies (out of scope)

- The seeded noisy bid generation and the weight-class advice engine (`engine/market-rhythm.ts`).
- A real order executor that converts an accepted bid or working order into cash or a receivable; the UI can show intent and status but cannot settle.
- Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight.
- Buyer standing data and its pricing effects.
