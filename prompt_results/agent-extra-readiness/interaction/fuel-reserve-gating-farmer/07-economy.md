# Stage 7 — Economy

## Question

Does careful bulk buying and reserve management lower real cost and change throughput?

## Intended contract (docs)

`lat.md/machinery-labor.md#Fuel and logistics` (line 17) publishes tiered bulk discounts; `lat.md/scheduler.md#Work scheduling#Capacity` (lines 25–29) says crew, machines and trucks bound how much work a phase absorbs; `lat.md/agent-readiness.md#Agent readiness audits` (lines 3–5) defines readiness as tools reaching real state mutations across a 365-day season.

## What works

- **Bulk tiers are live and real cash.** Helper/probe values: 100 L → 13,500¢ (0%), 500 L → 66,150¢ (2%), 1000 L → 128,250¢ (5%). The 1000 L yard order debited `prepaid_expenses` 128,250¢ and credited `cash` 128,250¢; the 6,750¢ discount is visible in the response and in `discountCents`. This is a genuine saving versus 135,000¢ at list price.
- **Reserve management changes throughput in one direction.** A 4 L tank allowed one 5.497 h till pass and then a dry pause at 86.4% (stage 5); refilling and reactivating completed the order (probe3). Without any tank, throughput was uninterrupted but physically unfuelled; with a dry tank, throughput stops until the agent intervenes.
- **Fuel stock is consumed from inventory.** In the year probe, the opening 1000 L diesel lot fell to 440 L after eight 70 L machine fills; `fuel_expense` debits totalled 67,200¢ (8 × 70 × 120¢).

## What is broken or missing for an AI agent

- **Bulk savings do not lower the operating cost the agent is charged for work.** The scheduler still posts `hours × 12 × 100¢` regardless of what the litres cost (stage 6). A 5% delivery discount changes the `prepaid_expenses`/`inventory` posting only; the `fuel` debit is unchanged. There is no feedback loop from cheaper litres to cheaper field work.
- **Reserve management cannot be optimised from the tools.** No burn forecast, no reserve threshold, no incoming-fuel ETA in `buildObservation` (stages 1 and 4), so "careful" buying is guesswork rather than a decision with observable inputs.
- **A dry tank is a hard throughput trap unless the agent knows the undocumented recovery.** `resume_work_order` refuses even with a full tank (stage 5); only `activate_work_order` resumes it. An agent using the obviously named recovery tool loses the remaining 13.6% of the order until auto-cancel (`AUTO_CANCEL_PAUSED_DAYS: 21`).
- **Full-year cash evidence is dominated by other systems.** The year probe ended at day 365 / 1456 ticks with `fuel` 49,797¢ and `fuel_expense` 67,200¢, but the tractor went `MACHINE_OUT_OF_SERVICE` around day 210 and later `refuel` calls returned `TANK_FULL` — throughput stopped from wear, not from fuel. Fuel decisions are not the binding constraint on this seed.

## Fix

1. Price work-order fuel from the actual litres and their paid price (stage 6 fix 1–2), so a 5% bulk tier reduces the `fuel` posting on every progressed hour.
2. Expose reserve, burn forecast and incoming delivery ETA in the observation fuel view (stages 1/4 fixes) so the agent can compute an economic order point.
3. Make `resume_work_order` fuel-aware (stage 5 fix 2) so avoiding a dry pause actually preserves throughput with the documented tool.

## Evidence citations

`src/farmbench/engine/machinery.ts#FUEL_BULK_DISCOUNT_TIERS:554-558`, `#fuelDeliveryCostCents:572-580`; `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery:453-533`; `src/farmbench/engine/scheduler/index.ts:938-945,1158`; `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`; `src/farmbench/engine/machinery-system.ts:189-201`; probes `fuel-probe.out2.json` fields `stage2.quoteHelpers`, `stage2.order1000`, `stage2.delivery`, `stage45.pausedOrder`; `fuel-probe2.out.json` fields `recovery`, `year.ledger`, `year.workSamples`, `year.finalDieselLots`.
