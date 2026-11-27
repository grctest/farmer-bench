# Stage 6 — Recovery

Question: does power restore and automation resume after the outage ends, with fuel accounted?

## Design intent

`lat.md/land-water.md#Farm utilities` says outages are bounded and last until supply returns; `lat.md/cli-and-operations.md` describes replay-based verification of such transitions.

## What works (source-verified)

- `src/farmbench/engine/power-system.ts#advancePowerNight` (`:232-281`) decrements `outageDaysRemaining` each night, sets `gridUp: true` and clears `cause` when it reaches zero (`:263-266`), so `powerAvailable` becomes true again on the following night's rule evaluation (automation evaluates before `advancePowerNight`, `automation.ts:638`).
- Fuel burned during the outage is deducted and posted once per carried night (`:243-262`), with a one-litre floor and on-hand cap (`:218-225`). The same helper feeds the `lowGeneratorReserveAlert` reported by `get_power_status` (`operations.ts:1034`).
- Incident side: `respondToIncident` for `power_outage` has `start_generator` and `check_cold_chain` actions (`emergency-response.ts:77-93`) that post repair costs and mark cold-chain structures (`emergency-response.ts:196-205`); `advanceIncidentsNight` posts one unmitigated loss per overdue open incident (`:411-467`).
- `observe.ts` publishes outage state and `powerContinuityCents` so an agent can verify recovery in the briefing (`observe.ts:1964-1969,1986-1993`).

## What is broken / missing for an AI agent

- If fuel runs out mid-outage, `generatorUsable` flips false and remaining nights are carried with zero fuel burn and no explicit `OUTAGE_FUEL_EXHAUSTED` notice; the agent sees `generatorFuelL: 0` but no enabling-tool hint beyond the generic low-reserve alert.
- `reportGridOutage` can be called again while an outage is active, overwriting `outageDaysRemaining` (`:184-192`) without an `ALREADY_OUT` guard, so a repeated tool call can silently extend an outage.

## How to fix

- Emit a distinct notice when an outage night is carried with no usable fuel; point to `refuel_generator`.
- Reject or idempotently handle `report_grid_outage` when `gridUp === false`.
