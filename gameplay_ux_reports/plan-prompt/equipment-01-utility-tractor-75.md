# Utility tractor (75 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-01-utility-tractor-75.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the tractor can be bought, leased, configured, refuelled, repaired and sold through generic machinery forms, and Manual lists it in Holdings, but the three-way purchase compare, power-ceiling explainer and mud/frost job preview are missing.

## What the prompt asks for

- Make the first tractor purchase confident: new vs used vs lease with total cost, condition, availability and NAV impact.
- Show what 75 hp can pull and enforce the power ceiling with a helpful message.
- Teach the operating rhythm: fuel, wear, service, calibration, breakdown, repair.
- Show mud, frost and trafficability before a job starts.
- Show the resale/auction net and NAV before committing.
- Pause a job on an empty tank instead of losing the order.
- Offer a contractor fallback when the tractor is out of service.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Acquire new / used / lease | partial | partial | no | Shop > Equipment opens `buy_machine` (`shop-dialog.tsx`); `lease_machine` is a specialist form |
| Three-option compare sheet | no | no | no | No component; each tool is a separate generic form |
| Machine status card (condition, fuel, hours, service) | no | partial | no | `holdings-card.tsx#machineRows` shows condition and "down"; `TurnContext.machines` projects only five fields (`observation.ts:83-94`) |
| Attach an implement / power ceiling | partial | partial | no | `configure_machine` specialist form; tier errors come back as server codes |
| Mud / frost job preview | no | no | no | `WeatherView.days` has `tMinC`/`precipMm`, but no job preview uses it |
| Breakdown banner with recovery | partial | partial | no | "down" in Holdings; `repair_machine` is a generic form; no readiness days |
| Resale / auction preview | partial | partial | no | `sell_machine` and auction tools are generic forms; no net preview |
| State survives save/year boundary | yes | yes | partial | Session persistence in `src/_elysia/app/src/sessions/manager.ts`; the cockpit shows job logs, not machine state |

## Gaps

- `src/_elysia/app/src/sessions/observation.ts#buildTurnContext` narrows machines to id/name/condition/outOfService/repairTimeDays, so the UI cannot show fuel, hours, service countdown, calibration or the attached implement even though the engine tracks them.
- `shop-dialog.tsx` has no machinery inventory or compare; the equipment tab is one button.
- `action-dialog.tsx` cannot express a power-ceiling explanation, a three-column cost comparison or a job preview with a wear multiplier.
- `holdings-card.tsx` is Manual-only; Guided Farm has no machine card at all, so the tractor is visible only through target dropdowns and the Records directory.
- The auction net (hammer, commission, transport, lien) is never previewed before listing.
- An empty-tank or out-of-service rejection is a journal code; there is no pause-with-Refuel state.

## Proposed UX

- **Shop > Equipment** becomes a machinery browser: cards with horsepower tier, operations, new/used/lease price, lead time and "powers 75-hp implements", each opening a **purchase compare sheet** (three columns: total cost, delivery condition/date, NAV impact, one-line recommendation framing).
- **Machine card** in the Guided Farm holdings rail (and the Manual Holdings card): condition ring with a numeric value, engine hours, fuel gauge with litres, service countdown, calibration chip, attached implement and bound work orders.
- **Job preview sheet** before a field work order: trafficability, mud/frost warning with the wear multiplier in words ("this will wear it 2.5x faster"), fuel range, expected hours and outcome.
- **Refuel dialog** with yard-tank level, litres, per-litre price and delivery/bulk lines; **repair dialog** with quote, downtime, parts and express-vs-yard tradeoffs.
- **Auction card**: hammer estimate, commission, transport, relist fee, lien state and net estimate before listing.
- Primary flow: Shop -> compare -> buy/lease -> machine card -> attach implement -> job preview -> run -> refuel/service -> auction.

## Data and server needs

- Extend the `TurnContext.machines` projection with `fuelL`, `fuelCapacityL`, `engineHours`, `serviceDueDays`, `calibrationDays`, `attachedImplementId`, `tier`, `onOrderDeliveryDay`, `resaleCents` and `lienCents`; type it as `MachineView` in `src/_elysia/app/src/protocol.ts`.
- Add an `onOrder` list (machine, deposit, delivery day, cancel terms) from state so the manual can show an order card.
- `WeatherView.days` already provides frost/rain/wind inputs for the job preview.
- Reuse `POST /api/sessions/:sessionId/preview` for purchase, repair and auction previews with named details (NAV delta, net proceeds).
- Keep seed redaction; no new route is required because `GET /api/sessions/:sessionId` already returns the context.

## Accessibility

- Condition, fuel and hours are text values with units, not only gauges; warnings pair icon and text.
- Keyboard path through Shop, compare, machine card and job preview; dialogs use `useFocusTrap`.
- Tabular numbers, AA contrast, reduced motion disables needle animation but keeps values.

## Acceptance criteria

- [ ] A student can buy or lease a tractor and attach an implement without reading JSON.
- [ ] All three acquisition options show total cost, availability and condition before confirmation.
- [ ] The power ceiling is explained and enforced in the UI.
- [ ] Mud and frost warnings appear before a job starts.
- [ ] A breakdown shows a recovery path and pauses work orders.
- [ ] Repair and auction previews show net cash and NAV before commitment.
- [ ] The machine's state survives save and year boundary.

## Core dependencies (out of scope)

- Used-machine condition, lead times and starting-fleet composition are server catalog values.
- Wear, breakdown hazard, fuel burn and service intervals are engine mechanics; the UI only shows them.
- Auction commission, transport and lien release are server-side settlement rules.
- Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect.
