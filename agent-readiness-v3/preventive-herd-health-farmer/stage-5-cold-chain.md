# Stage 5 — Cold chain

**Question:** Does the vaccine fridge depend on power, decay efficacy when warm, and does that decay change the preventive-health outcome?

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Herd-work days` says `advanceHerdWorkNight` "warms the fridge without power, lowering `vaccineEfficacy`" (`[[src/farmbench/engine/herd-work.ts#advanceHerdWorkNight]]`, `[[src/farmbench/engine/herd-work.ts#vaccineEfficacy]]`). `lat.md/land-water.md#Farm utilities` says `powerAvailable` treats grid supply or a fuelled automatic-transfer generator as available, with `report_grid_outage` and `get_power_status` exposing the seam.

## What works now

- **The fridge physically warms without power.** Seed-1 probe: `report_grid_outage({days:6})` returned `OK powerAvailable:false`; `get_power_status` before showed `{power:null, available:true}`. After three night advances, `manage_herd_work status` went from `{fridgeTempC:4, fridgeExcursions:0, vaccineEfficacy:1}` to `{fridgeTempC:16, fridgeExcursions:2, vaccineEfficacy:0.8}`. The mechanic is in `checkVaccineFridge` / `advanceHerdWorkNight` (`src/farmbench/engine/herd-work.ts:304-336`) and `vaccineEfficacy = max(0.5, 1 - excursions*0.1)` (`:339-342`).
- **The night fridge pass runs on owner-only farms.** `advanceHerdWorkNight` is one of the shared domain passes in `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:553`), invoked both in the `state.labour === undefined` branch (`:585-595`) and the crewed branch (`:926-928`). This closes the v2 "owner-only night domains skipped" defect; verified by the probe on a run with no hired hands.
- **The cold chain is observable and alerting.** `manage_herd_work status` publishes `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy` and `herdWorkAlerts` (`src/farmbench/tools/registry/herd-work.ts:111-124`); an excursion raises a high-severity `herdwork:fridge` alert once `fridgeTempC >= 9` (`src/farmbench/engine/herd-work.ts:371-378`), and `herdWorkAlerts` feeds `buildObservation` (`src/farmbench/engine/observe.ts:939`).
- **Power is genuinely farm-controlled.** `report_grid_outage` is a registered tool; `get_power_status` reads the seam; `advancePowerNight` burns generator fuel and restores the grid at expiry (`src/farmbench/engine/power-system.ts:29-89`).

## What is broken or missing now

- **PHH-3 — the decay does not touch health-programme vaccination.** As confirmed in Stage 4, a programme `vaccinate` recorded a full vaccination at `vaccineEfficacy 0.8`. Only `manage_livestock action=vaccinate` consults `vaccineEfficacy` (`src/farmbench/tools/registry/animal-care.ts:256-282`). For the persona whose edge is the health tool, the fridge is a readout with no consequence on their vaccination.
- **PHH-8 — the franchise seam exists only if a herd-work session was booked.** `advanceHerdWorkNight` early-returns when `state.extendedSystems?.herdWork === undefined` (`src/farmbench/engine/herd-work.ts:333`), and the only public creator is `scheduleHerdWorkDay` (`src/farmbench/tools/registry/herd-work.ts:45-66`). Booking a hoof-trim/weigh/drench session materializes the fridge. There is no `buy_fridge` / `manage_cold_chain` tool, and `herdWorkFor` returns a synthetic cold fridge for reads when the seam is absent (`:71-80`), so a pure health-programme farmer sees neither warming nor efficacy loss. The default no-power-seam state is "supplied" (`src/farmbench/engine/power-system.ts:31`), so the fridge never warms unless the agent deliberately reports an outage.
- **Efficacy floor never reaches zero.** `vaccineEfficacy` is clamped at 0.5 (`src/farmbench/engine/herd-work.ts:341`), so even a totally compromised cold chain still permits effective vaccination half the time on the cold-chain-aware path; acceptable as a floor but not documented. Low.

## Exact fixes

- PHH-3 — Apply `vaccineEfficacy` in `runHealthDiagnostic` for the `vaccinate` kind as specified in Stage 4; add a regression test that degrades the fridge via `report_grid_outage` + night passes, runs a programme vaccination, and asserts no (or a discounted) vaccination record.
- PHH-8 — Add a dedicated `manage_cold_chain` tool (or make the fridge seam a core, always-present seam) so the cold chain exists independently of booking a trim session; expose `install_fridge`/`check_fridge`/`refill_generator` actions and name `get_power_status`/`buy_automation` as enabling tools for recovery. Cite from `lat.md/livestock-systems.md#Herd-work days`.
- Document the 0.5 efficacy floor and add a high-severity alert when efficacy is below a published threshold, not just when the thermometer spikes.
