# Florist direct bunch sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/59-florist-direct-bunch-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the `florist_direct` channel, grade gate, capacity, labour and standing logic all exist in the engine and are reachable through the generic `sell_direct` form, but the dashboard shows none of the breakdown, capacity or standing UX the prompt requires.

## What the prompt asks for

- A Florist buyer card with standing, headline premium, today's capacity, accepted grades, labour rate and next delivery slot.
- A sale dialog with a receipt-style breakdown: base, grade adjustment, standing premium, subtotal, bunching labour and net.
- A daily bunch-capacity meter that fills on sale and resets each day, with the quantity capped at the smaller of lot and capacity.
- An off-grade block with a named reason and a next action (route to compost / see other buyers).
- A standing tab with score, band, trend and delivery outcomes (on-time, late, missed), and standing changes explained after each sale.
- A Bunch Lot detail with stems, bunches, grade badge, vase-life days, storage condition and grade reasons.
- A player-entered price that is ignored, with the UI saying so, and exactly one settlement per sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sell bunches to the florist | partial | partial | no | `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:458`); `florist_direct` channel (`src/farmbench/catalog/data/markets/markets.json`) |
| Price breakdown before sale | no | no | no | Generic `SchemaForm` (`src/_astro/src/components/forms/schema-form.tsx:830`); no quote projection |
| Daily capacity meter | no | no | no | Capacity exists in the channel catalog; not projected to the client |
| Grade acceptance / off-grade block | partial | partial | no | Engine gate in `market-channels.ts:171`; UI shows only a raw code in `journal-panel.tsx` |
| Standing view and delta | no | no | no | `get_market_standing` is a read tool only; no widget |
| Bunch Lot detail (grade, vase life, reasons) | no | no | no | Inventory is aggregated in `src/_elysia/app/src/sessions/observation.ts:113` |
| Labour charge shown | no | no | no | `labour_minutes_per_unit` is catalog data, never rendered |
| Settlement receipt | partial | partial | partial | `TurnResultView` envelope (`protocol.ts:681`); AI transcript lists tool names |

## Gaps

- `action-catalog.ts` maps no flower or direct-sale action; `sell_direct`, `get_market_channels`, `get_market_standing` and `hold_flowers` exist only in "More tools" (`tool-index-dialog.tsx`) or the Manual tool list.
- The generic form cannot show the price breakdown because `TurnContext` carries no per-channel quote, capacity, accepted grades, labour rate or standing (`src/_elysia/app/src/protocol.ts:647`).
- `TurnContext.inventory` (`observation.ts:113`) has no lot id, grade, vase-life or storage condition, so the lot picker and the Bunch Lot screen have no data.
- After a sale the player sees only a code and message in `journal-panel.tsx`; there is no standing delta, no capacity change and no receipt. The server inbox excludes sale tools (`manager.ts:205`).
- No empty state ("No florist in town yet") and no blocked-sale card with a redirect button.

## Proposed UX

- **Florist buyer card** in the Guided Market board: shop name, standing stars plus band text, headline premium, a capacity bar with "1,240 / 2,400 bunches", accepted-grade chips (A, B, C), labour rate and the next delivery slot.
- **Sale dialog**: receipt layout (base, grade adjustment, standing premium, subtotal, bunching labour, net), quantity capped at `min(lot, capacityRemaining)` with a Max chip, and a footer note "Price comes from the market and the florist; a typed price is ignored".
- **Bunch Lot drawer**: grade badge, stems/bunches, vase-life days left, storage condition and a "Why this grade" expander.
- **Standing tab**: score out of 100, band, sparkline with a table alternative and the last five delivery outcomes.
- **Blocked-sale card**: "The florist only accepts A, B or C. This lot is cull." with "Route to compost" and "See other buyers".
- **Primary flow**: notice capacity and standing -> choose a lot -> quantity -> read breakdown -> Preview -> Sell -> capacity bar and standing update -> journal receipt.
- **Plan chip**: "Sell tomorrow's cut when capacity resets" in `PlanTray`.

## Data and server needs

- Add `DirectBuyerView` to `TurnContext`: `channelId`, `name`, `standingScore`, `standingBand`, `premiumPct`, `capacityToday`, `capacityRemaining`, `acceptedGrades`, `unit`, `labourMinutesPerUnit`, `nextSlotDay`, `nextSlotPhase`.
- Add `BunchLotView`: `lotId`, `cropId`, `grade`, `stems`, `bunches`, `vaseDaysLeft`, `storageCondition`, `gradeReasons`, `quoteCentsPerUnit`, `blockedReason`.
- Return a `SettlementView` with the breakdown (`baseCents`, `gradeAdjustmentCents`, `standingPremiumCents`, `labourCents`, `netCents`) and `standingDelta` with a reason, either on `TurnResultView` or as an inbox receipt.
- Expose reads through `GET /api/sessions/:id` (`TurnContext`) or a new `GET /api/sessions/:id/market`; keep `sell_direct` as the only write path.
- Redact seed material as today (`observation.ts:22`); never let `price` arguments from the client reach the breakdown.

## Accessibility

- Keyboard path: Market board -> Florist card -> lot -> sale dialog -> Preview -> Confirm, with focus trapping (`useFocusTrap` in `action-dialog.tsx`).
- Standing, capacity and grade use text plus icon, never colour alone; capacity is both a bar and a number.
- Currency uses tabular figures; the standing chart has a text summary and a table option.
- Reduced motion stops the bunch animation; all copy stays at an 8th-grade reading level.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The price breakdown (base, grade, standing, labour) is visible before confirming.
- [ ] An off-grade bunch is blocked with a named reason and a next action.
- [ ] Capacity before and after the sale is visible, and the quantity cannot exceed it.
- [ ] Standing changes are shown together with the delivery outcome that caused them.
- [ ] A typed price has no effect and the UI says so.

## Core dependencies (out of scope)

- The standing-to-premium formula, labour minutes per bunch and daily capacity values are engine calibration.
- Accepted grades per florist and the florist catalog entry are catalog truth.
- Standing derivation from persisted misses and bookings is an engine rule; the UI displays the outcome.
- Storage decay and vase life come from the postharvest systems.
