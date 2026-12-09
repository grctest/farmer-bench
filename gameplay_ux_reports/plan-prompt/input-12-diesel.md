# Diesel - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-12-diesel.md` against the current FarmBench dashboard.

## Verdict

Partially supported - machines can be refuelled from the yard tank through the `refuel` form and a generator through `refuel_generator`, but there is no tank gauge, price ladder, delivery review or shock banner.

## What the prompt asks for

- A fuel depot with a tank gauge, capacity and a small reserve the player can see.
- Volume-tier pricing and the delivery fee as a ladder before any purchase.
- Per-operation burn on the machines and work orders, so fuel is a cost the player can reason about.
- Supply shocks visible with a price or rationing banner and an expiry date.
- Delivery honesty: no overfill, no free litres, no stale shock price.
- Guided Farm: `Fuel tank` card under `Machines`, `Diesel` in the Shop, a low-fuel alert on machine cards, a market ticker banner during a supply shock.
- Manual: `More tools` -> `Machinery` -> `Buy fuel` / `Inspect tank`, a delivery form with litres and the price ladder, and a machine fuel panel.
- AI cockpit: a fuel log with deliveries, burns, shock prices and the model's decisions.
- Tank gauge with reserve line, price ladder table, delivery review with max litres, machine burn table, shock banner, fuel history.
- Warnings, tutorials, tank expansion, delivery calendar, accessibility.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Refuel a machine from the yard tank | partial | partial | partial | `refuel` (`machinery-logistics.ts`) is a specialist tool with `machineId`, `litres` and `source`; bulk tiers (2% from 500 L, 5% from 1,000 L) and winter grade are engine rules in the description |
| Inspect tank level, capacity and reserve | no | no | no | No tank projection is exposed; `TurnContext.machines` keeps only id, name, condition, out-of-service and repair days (`observation.ts`) |
| Price ladder before delivery | no | no | no | The `refuel` form shows a litres input only; tiers and fee appear nowhere |
| Delivery review with overfill guard | partial | partial | partial | The engine refuses overfill; the form has no max button and no tank-after display |
| Per-machine burn and low-fuel alerts | no | no | no | Machine fuel is dropped by the projection; alerts may mention fuel as text but are not linked to a machine card |
| Supply shock banner with expiry | no | no | no | Market events are engine state; no shock banner or price quote is rendered in the session UI |
| Fuel history and running balance | partial | partial | partial | The local journal and inbox record tool results, not a structured fuel ledger |
| AI fuel log | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_elysia/app/src/sessions/observation.ts` maps machines to `{machineId, name, condition, outOfService, repairTimeDays}` and drops fuel level, tank level and burn rate; no `fuel` block is added to `TurnContext`.
- `src/_astro/src/game/action-catalog.ts` has no fuel action; `refuel` appears only in More Tools with a raw machine id and litre field.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show the tier, fee, total, tank after or shock status.
- `src/_astro/src/components/game/farm-summary.tsx` HUD shows cash, debt and weather but no fuel reserve or days-of-work estimate.
- No low-fuel alert rules exist in `suggestions.ts`.
- The AI cockpit has no fuel decisions.

## Proposed UX

- **Fuel tank card (Machines section, Guided Farm side panel):** a vertical gauge with litre labels, a reserve line near the bottom, the current tier marked, and `Days of work at current pace`. A `Buy diesel` button opens the delivery form.
- **Price ladder:** a table - tier, minimum litres, price per litre, delivery fee - with the entered volume highlighted and the total recomputed live.
- **Delivery review:** litres, tier, price per litre, fee, total, tank after and an active-shock note. A `Max N L` button appears when the entry would overfill.
- **Machine burn table:** machine, L/hour, last use, fuel now, with a low-fuel chip per row.
- **Shock banner:** `Diesel +18% - until Day 190` or `Rationing: max 60% of usual delivery`, with a countdown and the old vs new price.
- **Fuel history:** deliveries and burns by day with a running balance.
- **Warnings:** `Tank near reserve - refill before the next operation`, `This delivery would overfill by 40 L`, `Shock price ends in 2 days - wait or fill now`.
- **Failure copy:** `Not enough cash for this delivery` shows the gap and offers a smaller volume; `The shock ended on Day 190 - the quote has been refreshed` shows both prices; `This machine has no fuel - the operation is paused` offers `Refuel from tank`.
- **Manual:** `Machinery` group with `Inspect tank`, `Buy fuel`, `Refuel machine` and `Refuel generator`, reusing the same panels.
- **AI cockpit:** a fuel log with delivery tier, burn, shock price and the model's decisions.

## Data and server needs

- Add a `fuel` block to `TurnContext` (`protocol.ts`): tank level, capacity, reserve, current tier, shock state and expiry, days of work.
- Add machine fuel level, tank size and L/hour to the machine projection (`observation.ts`).
- Extend `PreviewResult.details` for `refuel`: tier, price/litre, fee, total, tank after, overfill amount and shock status.
- A structured fuel ledger or the existing ledger filtered to fuel lines, for history.
- Market shock data (price multiplier, rationing cap, end day) from the market event system.
- `suggestions.ts` low-fuel and shock rules.

## Accessibility

- The gauge has a numeric value and unit plus a text status (`Low`, `Reserve`, `Full`).
- Prices show currency per litre and total; volumes show L or gal per the setting.
- The ladder is a real table with headers and keyboard navigation.
- Shock changes are announced as text, not only a ticker colour.
- Reduced motion stops ticker scrolling and shows the banner statically.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why a larger delivery is cheaper per litre and when not to buy one.
- [ ] The price ladder, fee and total are visible before confirming.
- [ ] Overfilling is refused with the maximum shown, never silently clamped.
- [ ] Machine operations draw from the tank and show their burn.
- [ ] A shock changes the quote while active and stops changing it after its end date.
- [ ] Litres and cash move exactly once per delivery.

## Core dependencies (out of scope)

- Bulk-discount rates, delivery cost, base diesel price, shock and rationing rules and per-operation burn rates are engine-owned.
- Tank capacity and the reserve are engine state; the UI must display the same numbers the engine enforces.
- Fuel price shocks are part of the market event system.
- Tank expansion is an asset/engine feature if it does not exist yet.
