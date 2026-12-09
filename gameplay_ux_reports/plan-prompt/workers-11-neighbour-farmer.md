# Neighbour farmer (Hansen Family Farm) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-11-neighbour-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - neighbours, their standing and a trade tool exist in the session data and Manual tool browser, but there is no Neighbours directory, detail card, trade or lend dialog, complaint prompt or elevator slot board.

## What the prompt asks for

- Make a neighbour relationship legible as standing, history and current terms, not a hidden number.
- Turn good behaviour into better terms and bad behaviour into visible, repairable cost.
- Teach the difference between a neighbour relationship and a competing NPC farm.
- Make shared capacity (elevator slots) feel fair and negotiated.
- Keep lend/borrow honest: a machine leaves, comes back and is accounted for.
- Provide the Neighbours directory, neighbour detail card, trade and lend/borrow dialogs, complaint prompts and the elevator slot board.
- Show name, kind, acres, main crop, distance and bearing, standing band, "what this affects", and a history timeline.
- Give the competing NPC farm a separate visual treatment labelled "Competing farm" with acreage, crew, machines and contractor share.
- Preview standing-adjusted terms, inventory and cash movement, and return obligations.
- Show standing changes with a signed delta and reason; complaints escalate visibly.
- Support trade, lend, borrow, donate, notify and respond actions.
- Recover from hostile refusal, unreturned machines, standing collapse, lost elevator slots and invalid trades (rolled back).
- Keep automation off by default; every trade is confirmed.
- Keyboard-accessible timelines, number+band standing, distinct Hansen entities by name/icon/text, typed quantities with stock, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Open a neighbour directory | no | no | no | `neighbours` exists only inside `TurnContext.observation`; no component reads it |
| Neighbour detail with standing and history | no | no | no | `records-dialog.tsx` lists a neighbour id with a short detail string; no history |
| Trade with a neighbour | partial | partial | no | `trade_with_neighbour` is a Manual tool in `PlayScreen`'s tool browser; no Guided action |
| Donate | partial | partial | no | `donate` tool is Manual-only; no neighbour-scoped dialog |
| Lend / borrow equipment | no | no | no | No lend/borrow tool or obligation record is surfaced in the dashboard |
| Notify before spraying | no | no | no | No notify tool surface |
| File or respond to a complaint | no | no | no | Complaint records exist in state; `journal-panel.tsx` shows alerts as plain text |
| Shared elevator slot board | no | partial | no | `get_elevator_slots` is a Manual tool; no board |
| Standing-adjusted price preview | partial | partial | no | `PreviewResults` shows code/sections/details only |
| Neighbour vs competing NPC farm distinction | no | no | no | Competitor state is never rendered; both would appear as ids in Records |
| AI relationship view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/records-dialog.tsx` is the only place a neighbour id appears; there is no Neighbours directory, card, standing band or history.
- `src/_astro/src/game/action-catalog.ts` has no neighbour verbs (trade, donate, notify, respond, lend, borrow).
- `src/_elysia/app/src/sessions/observation.ts` puts neighbours in the untyped `observation` blob; `protocol.ts` has no `neighbour` view even though the fields (kind, name, distanceKm, bearing, sensitiveCrop, standing, lastInteractionDay, donations) already exist.
- `src/_astro/src/components/game/journal-panel.tsx` renders complaint alerts as text with no response action.
- `src/_astro/src/game/view-model.ts` has no neighbour or competitor model; the competing NPC farm is invisible.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot show standing-adjusted price or return obligations.

## Proposed UX

- **Neighbours directory (Guided, new card next to Crew):** a grid of cards - Hansen Family Farm (family farm icon), Orchard Ridge (orchard), Cedar Creek (water body), Milltown (town), Prairie Growers Co-op, Milltown Food Bank. Each card shows standing as a number plus band ("62 - Friendly") and last interaction. A separate "Competing farms" strip uses a distinct treatment labelled "Competing farm".
- **Neighbour detail:** name, kind, acres, main crop, distance and bearing ("1.2 km east"), standing band with "what this affects" ("Friendly: 3% better trade terms"), and a reverse-chronological history timeline of trades, donations, notifications, complaints and repairs.
- **Trade dialog:** good picker with available stock, quantity, standing-adjusted price and a compare line against spot. Preview states inventory and cash deltas; Confirm settles.
- **Lend/borrow sheet:** machine picker with condition, return date, and an outstanding-obligation banner that persists on the neighbour card until returned.
- **Complaint card:** kind in plain words, date, standing delta, and Respond / Donate / Adjust next spray buttons.
- **Elevator slot board:** available slots, who is queued, your position, and whether standing helped you. Booking is confirmed and cannot double-book.
- **Hostile refusal:** "Hansen won't deal at hostile standing. Respond to their complaint or donate to rebuild trust." with Respond, Donate.
- **Primary flow:** neighbour card shows a standing change -> open detail -> read the reason -> choose Trade or Respond -> preview terms -> Confirm -> standing delta with reason appears in the timeline -> journal line.

## Data and server needs

- Add a typed `neighbours` projection to `TurnContext` (id, kind, name, distanceKm, bearing, sensitiveCrop, standing, band, priceMultiplier, lastInteractionDay, donationCount, openComplaints, obligations) instead of leaving it inside `observation`.
- Add a `competitors` projection with a clear kind so the UI never conflates it with a neighbour.
- Add a neighbour history timeline (interactions with day, kind, delta, reason) sourced from state records; today `records` only carries id/label/detail.
- Extend `PreviewResult` for trades with inventory and cash deltas and for loans with return obligations.
- Surface open complaints and overdue returns as actionable alerts with a target and enabling tool.
- Add `GET /api/sessions/:sessionId/neighbours/:neighbourId`; reuse `/preview` for trade and lend previews.

## Accessibility

- Standing is always number, band word and a short reason list; color is never the only signal.
- The two Hansen entities are distinguished by name, icon and text label.
- Timelines are keyboard-scrollable and reverse chronological.
- Trade quantities accept typed values and show available stock.
- Reduced motion removes map pulse effects; the slot board remains a readable table.
- Complaint dialogs explain the complaint kind in plain words before response options.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can trade with a neighbour and see standing affect the price without reading JSON.
- [ ] The neighbour relationship and the competing NPC farm are never shown as the same entity.
- [ ] A complaint lowers standing visibly and offers an actionable repair path.
- [ ] Lend/borrow creates a return obligation that stays visible until the machine comes back.
- [ ] A shared elevator slot shows contention and fairness, and cannot be double-booked.
- [ ] A rejected trade leaves inventory and cash unchanged.

## Core dependencies (out of scope)

- Standing deltas, complaint magnitudes, drift risk, NPC behavior and elevator slot allocation are engine rules. The UX presents them.
- Neighbour catalog entries (acres, crop, distance, standing) are catalog data; the UX reads them.
- A durable lend/borrow obligation (machine leaves, returns, late penalty) needs an engine record if it is not already modelled; the UX only displays it.
- No home-life or social relationship is simulated, and the UX should not suggest one.
