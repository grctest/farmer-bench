# Row-crop tractor (300 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-03-row-crop-tractor-300.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the 300-hp tractor can be ordered and used through the same generic machinery forms, but the 21-day lead as a planning constraint, the order planner and the T3 capability story have no UI.

## What the prompt asks for

- Make the 21-day lead the central planning constraint, visible from Shop to field.
- Show what T3 power unlocks and why the biggest implements need it.
- Teach the cost of scale: 26 L/h burn, 500 L tank, high-value wear and repair.
- Make new vs used vs lease a real tradeoff on a $160,000-class asset.
- Keep NAV, resale and service history legible.
- Warn when delivery arrives after the planting window.
- Offer repair or contractor recovery that acknowledges the long replacement lead.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Order new / used / lease | partial | partial | no | `buy_machine` / `lease_machine` via `shop-dialog.tsx` and specialist forms |
| 21-day lead visible and tracked | no | no | no | No on-order card; `cancel_machine_order` exists but is unlinked |
| Order planner vs crop window | no | no | no | No calendar strip or window overlap check |
| T3 implement ceiling | partial | partial | no | `configure_machine` generic form; server tier errors |
| Machine card with burn/tank/service | no | partial | no | `holdings-card.tsx` condition/down only; `TurnContext.machines` has five fields |
| Absent from starting fleet | no | no | no | Fleet is only visible as target options and Records entries |
| Breakdown with replacement lead | partial | partial | no | "down" in Holdings, generic `repair_machine`; no lead callout |
| Sale/auction net and NAV | partial | partial | no | Generic `sell_machine` and auction tools |

## Gaps

- The 21-day lead is invisible until an order is placed; there is no delivery countdown or "too late for spring planting" warning.
- No order planner exists to show order date, delivery date and overlapping crop windows.
- The machine tier and the implements it unlocks are not explained anywhere; `records-dialog.tsx` only lists ids.
- Fuel burn, tank size and hours are dropped in the `TurnContext.machines` projection (`observation.ts:83-94`).
- The repair dialog cannot say "a replacement takes 21 days", so repair vs contractor vs wait is not a real choice.
- NAV change from a $160,000 purchase is only a moving header number, with no attribution.

## Proposed UX

- **Shop > Equipment** with the T3 card marked "Special order - 21 days" and "absent from your starting fleet".
- **Order planner**: a calendar strip with order date, delivery date and the crop windows it overlaps; a first-class warning when delivery lands after planting closes.
- **On-order card**: deposit paid, delivery countdown, cancel/change terms, and a link to the planner.
- **Machine card** with condition, hours, fuel, service countdown, calibration, attached implement and bound work orders.
- **Repair dialog** that names the 21-day replacement lead and offers Repair (fast path) or Hire contractor.
- **Auction card** with hammer estimate, commission, transport, relist, lien and net.
- Primary flow: browse T3 card -> order planner -> order (confirm date and cost) -> on-order countdown -> arrival -> attach T3 implement -> high-capacity plan -> service/repair -> resale.

## Data and server needs

- Extend the `TurnContext.machines` projection with fuel, capacity, burn, hours, service, calibration, implement, tier, on-order delivery and resale; type it in `src/_elysia/app/src/protocol.ts`.
- Add `onOrder` records (machine, deposit, delivery day, cancel terms) from state.
- Reuse `WeatherView.days` and the session day index for the order planner's window overlap; no new route is needed.
- Add named preview details for purchase, repair and auction via `POST /api/sessions/:sessionId/preview`.
- Keep seed redaction.

## Accessibility

- All gauges have text values; warnings are icon + text.
- Keyboard path through Shop, order planner, on-order card, machine card and job preview.
- Tabular numbers, AA contrast, reduced motion.

## Acceptance criteria

- [ ] A student sees the 21-day lead before ordering and understands the planning risk.
- [ ] Delivery is tracked on the on-order card and cannot be bypassed.
- [ ] The tractor is absent from the starting fleet and appears only after acquisition.
- [ ] Power pairing is explained and enforced.
- [ ] Fuel, wear and service are visible and consequential.
- [ ] Breakdown recovery acknowledges the long replacement lead and offers repair or contractor.
- [ ] Sale preview shows net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Lead time, prices and starting-fleet composition are server catalog facts.
- Wear, fuel burn, service and breakdown are engine mechanics.
- Auction and lien settlement are server-side.
- Field pace being implement-governed is a core simulation detail.
