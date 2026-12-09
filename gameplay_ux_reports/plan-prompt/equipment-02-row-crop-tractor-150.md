# Row-crop tractor (150 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-02-row-crop-tractor-150.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the 150-hp tractor is just another `buy_machine` form and Holdings row, so a student can acquire and run it, but the upgrade comparison, the 7-day lead and the T2 implement story are invisible.

## What the prompt asks for

- Make the upgrade decision clear: what 150 hp unlocks that 75 hp cannot pull.
- Show the cost of waiting: a 7-day lead means ordering before the season.
- Teach the operating rhythm on a bigger machine: 250 L tank, 14 L/h, wear, service, calibration.
- Make field conditions and implement pairing matter.
- Keep resale and NAV honest on a high-value asset.
- Show the delivery date prominently at purchase and in Holdings.
- Refuse over-tier implements with a Shop link, not a dead end.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Acquire new / used / lease | partial | partial | no | `shop-dialog.tsx` equipment tab -> `buy_machine`; `lease_machine` specialist form |
| 75 vs 150 hp upgrade compare | no | no | no | No compare component; both are the same generic tool |
| Delivery lead visible and tracked | no | no | no | `cancel_machine_order` exists server-side, but no "on order" card is rendered |
| Machine card (fuel, hours, service) | no | partial | no | `holdings-card.tsx#machineRows` shows condition/down only; `TurnContext.machines` has five fields (`observation.ts:83-94`) |
| T2 implement pairing | partial | partial | no | `configure_machine` form; server errors explained by `language.ts` |
| Mud / frost job warnings | no | no | no | Weather days exist; no job preview |
| Repair and auction net preview | partial | partial | no | Generic `repair_machine`, `sell_machine`, auction tools |
| State persists | yes | yes | partial | Session persistence in `manager.ts`; the cockpit shows job logs, not machine state |

## Gaps

- There is no tier ladder: the Shop shows one undifferentiated "Buy machinery" button and the Records directory is the only place to see both tractors.
- `TurnContext.machines` drops tank size, burn rate, hours and service state, so the "250 L tank, 14 L/h" lesson cannot be shown.
- No on-order card exists even though orders with lead times are part of the session state.
- The power ceiling is a server rejection, not an explained constraint with a matching tractor link.
- Implement switch time and attached configuration are not visible on any card.
- No upgrade checklist or season-window warning ("order now for spring planting").

## Proposed UX

- **Shop > Equipment ladder**: tractor cards grouped by tier (T1 75, T2 150, T3 300) with a "current" badge on owned machines.
- **Upgrade compare sheet**: 75 vs 150 in power, tank, burn, implement ceiling, lead time and price, with a one-line framing of when the upgrade pays.
- **On-order card** in Holdings: delivery date, deposit, cancel terms, and a "7 days from order" countdown.
- **Machine card** with fuel (L), burn (L/h), hours, service countdown, calibration chip, attached implement and bound work orders.
- **Job preview**: trafficability, mud/frost wear multiplier, fuel range, hours and expected outcome.
- **Implement pairing dialog**: the required tier, the matching tractor, and a Shop link when the pairing fails.
- Primary flow: Shop ladder -> compare -> order (delivery date shown) -> on-order card -> arrival -> attach T2 implement -> job preview -> run -> service -> resale.

## Data and server needs

- Extend `TurnContext.machines` with `fuelL`, `fuelCapacityL`, `fuelPerHour`, `engineHours`, `serviceDueDays`, `calibrationDays`, `attachedImplementId`, `tier`, `onOrderDeliveryDay` and `resaleCents`; add `MachineView` to `src/_elysia/app/src/protocol.ts`.
- Project on-order records (machine, deposit, delivery day, terms) from state.
- Reuse `WeatherView.days` for mud/frost and `POST /api/sessions/:sessionId/preview` for purchase/repair/auction details.
- Keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- All gauges have text values; warnings are icon + text.
- Keyboard route from Shop to compare to confirm, and from machine card to job preview.
- Tabular numbers, AA contrast, reduced-motion support.

## Acceptance criteria

- [ ] A student can acquire the tractor and see when it arrives without reading JSON.
- [ ] The upgrade comparison explains what the extra horsepower unlocks.
- [ ] The 7-day lead is visible at purchase and in Holdings.
- [ ] Implement pairing enforces the power tier with a helpful message.
- [ ] Mud and frost warnings precede field work.
- [ ] Repair and sale previews show net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Lead times, prices and used condition are catalog/server values.
- Wear, fuel, service and breakdown are engine mechanics.
- Auction settlement and lien rules are server-side.
- The catalog speed governing only switch travel (not field work) is a core detail the UI can only label honestly.
