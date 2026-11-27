# Stage 3 — Fuel burn

Question: does the generator burn fuel nightly and actually keep power on?

## Design intent

`lat.md/land-water.md#Farm utilities` says `powerAvailable` treats grid or an automatic-transfer generator with fuel as available; `advancePowerNight` burns fuel nightly.

## What works (source-verified + runtime-probed)

- `src/farmbench/engine/power-system.ts#generatorUsable` (`:124-141`) requires `autoTransfer`, positive `generatorKw`, positive `generatorFuelL`, a live generator infrastructure asset (`generatorInfrastructureFactor`, `:112-123`) and a serviced `generator_auto_transfer` switch when that seam exists. `powerAvailable` (`:155-164`) then requires rated generator capacity >= installed automation load when the grid is down.
- `generatorBurnForNight` (`:203-209`) derives litres from generator kW with a 1 L floor; `generatorNightFuelLitres` (`:218-225`) caps at on-hand fuel and rounds up to whole litres. `advancePowerNight` (`:232-281`) burns only when carrying load, posts `utilities`/`cash` via `fuelDeliveryCostCents`, decrements `outageDaysRemaining`, restores `gridUp` at zero and updates fuel (`:240-279`).
- Consumers gate on the same boolean: `machinery.ts` (buildDigester `power-system.ts:490`), `herd-work.ts:420`, `farm-security.ts:414`, `scoring.ts#powerContinuityCents` (`:449-456`).
- **Runtime-probed:** `generatorNightFuelLitres(10, 100) = 1` litre, confirming a positive resolved burn; the fuel-cost posting is source-verified (not runtime-probed in a full run).

## What is broken / missing for an AI agent

- The burn magnitude is small relative to the documented cost of an outage (`INCIDENT_PLAYBOOKS.power_outage.lossPerDayCents = 12,000`, `emergency-response.ts:77-93`), so the fuel decision is cheap; an agent cannot see `estimated outage cost avoided` from the tool surface.
- `advancePowerNight` is called only from `runNightAutomations` (`automation.ts:638`), which is itself called only by the scheduler system on night ticks (`scheduler/index.ts:1858`; `systems.ts:174`). A hand-built state advanced without the standard systems will never burn fuel.

## How to fix

- Publish `estimatedOutageCostAvoidedCents` from `get_power_status` using the incident playbook loss and `outageDaysRemaining`.
- Document that `advancePowerNight` is scheduler-night-owned; expose it as a testable public helper if out-of-band drivers need it.
