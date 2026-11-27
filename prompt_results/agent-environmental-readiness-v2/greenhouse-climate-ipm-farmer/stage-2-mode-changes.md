# Stage 2 — Mode changes

**Verdict: Works.** Opt-in and mode changes mutate state; energy is charged on the shared Night pass even for owner-only farms.

**Design intent.** `lat.md/crops.md#Greenhouse climate and IPM` expects vent/heat/closed to be real modes with nightly energy.

**Source-verified trace (S).**
- `engine/greenhouse-climate.ts#enableGreenhouseClimate` (`:90-118`) requires `field.protectedStructure`, refuses `PREREQUISITE`/`ALREADY_CONTAINED`, and writes mode `closed`, setpoint 18 °C, humidity/target 70%, zero degree-hours/sticky/releases; `costCents:0`.
- `#setGreenhouseClimate` (`:148-193`) validates the mode enum, active faults (`CONTROLLER_FAULT`), setpoint ∈ [2,40] and target RH ∈ [30,95], then writes `mode`, `setpointC`, `targetHumidityPct`.
- `tools/registry/greenhouse.ts:57-109` exposes `enable`, `disable`, `climate`, `service` actions.
- Night charging: `engine/labor-system.ts#advanceAllLaborNight:698` calls `advanceGreenhouseNight(next, clock, seed)` unconditionally — no hired-labour gate, so owner-only farms are charged. `chargeGreenhouseEnergy` (`:291-311`) posts `utilities`/`cash` for `round(CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay(...))` (`:371-379`).

**Runtime probe (R).** Energy constants probe-confirmed (stage 1); stateful charging not invoked (no `bun`).

**What works / gaps.** Modes and Night charging are live. Gap: `chargeGreenhouseEnergy` returns state unchanged when `state.finance.cashCents < energyCents` (`:298`) with **no notice or alert**, so an insolvent farm silently receives free heating/venting.

**Fix.** Emit a `GREENHOUSE_ENERGY_UNPAID` notice (and an enabling alert) when the cash guard skips the charge (`engine/greenhouse-climate.ts#chargeGreenhouseEnergy:291-311`).

**Forged arguments.** Mode is a validated enum and target humidity is validated; persisted inside `humidityPct` is never read from callers, so a forged `humidityPct` argument is ignored by construction. Optional: echo `ignoredArgs` for such keys in the tool result (`tools/registry/greenhouse.ts:87-109`).
