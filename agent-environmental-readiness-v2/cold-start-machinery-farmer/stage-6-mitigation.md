# Stage 6 — Mitigation

Question: can the agent warm, refuel or avoid cold starts, and does it change outcomes?

## Design intent

`lat.md/machinery-labor.md#Fuel and logistics`: bulk/delivery pricing and tank reserves; `#Acquisition and auctions`: lay-up. The prior audit called winter fuel free and the stamp buggy.

## What works

- `src/farmbench/tools/registry/machinery-logistics.ts:195-334` implements `refuel`: accepts `grade: 'summer' | 'winter'`, `litres`, `source: 'yard' | 'pump'`, `machineId`; uses one shared catalog/supply-shock diesel quote (`dieselQuoteCentsPerL`, `:217-225`), posts a real `fuel_expense`/`cash` cost (`:274-289`), and stamps `winterDiesel: grade === 'winter'` (`:303,332,391`). A full-tank winter swap is explicitly supported (`:246-260`), fixing the prior stamping bug.
- `coldStartFailureRisk(winterDiesel === true, freezing)` returns 0 for winter grade, so mitigation removes the +0.25 hazard (`machinery.ts:978-985`) and clears the `FUEL_GELLING_RISK` notice (`machinery-system.ts:861-911`).
- `lay_up_machine` (`machinery-logistics.ts:704-809`) and night cold-soak protection offer an avoidance path (see winter-lay-up audit).
- Fallback schema exposes `grade`, `litres`, `machineId`, `source` for `refuel`, so a native tool caller can mitigate (`input-schema-fallbacks.json`).

## What is broken / missing

- Winter grade carries **no price premium**: both grades use the same `dieselQuoteCentsPerL`, so there is no economic trade-off between cheap summer fuel and protected winter fuel beyond the fuel itself.
- There is no engine-warming/block-heater tool; the only levers are grade swap and lay-up.
- Avoiding field work during a freeze is costless and silently prevents both wear doubling and cold-start hazard, which removes much of the pressure to mitigate.

## How to fix

- Add a published winter-fuel premium in `dieselQuoteCentsPerL` (or a separate blend surcharge) so the choice has a real cost.
- Add a priced `warm_engine` action that temporarily clears cold-start risk for a machine without a full grade swap.
