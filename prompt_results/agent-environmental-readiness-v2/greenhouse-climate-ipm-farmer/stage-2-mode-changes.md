# Stage 2 — Mode changes

**Verdict: works.** Opt-in and mode changes mutate state; energy is charged on the shared Night pass even for owner-only farms. **[source-verified]**

**Design intent.** `lat.md/crops.md#Greenhouse climate and IPM` expects vent/heat/closed to be real modes with nightly energy.

**Current source trace.**
- `greenhouse-climate.ts#enableGreenhouseClimate:90-118` requires `field.protectedStructure`, refuses `PREREQUISITE`/`ALREADY_CONTAINED`, writes mode `closed`, setpoint 18 °C, humidity/target 70%, zero counters; `costCents:0`.
- `#setGreenhouseClimate:148-193` validates the mode enum, active faults (`CONTROLLER_FAULT`), setpoint ∈ [2,40] and target RH ∈ [30,95], then writes mode/setpoint/target.
- `tools/registry/greenhouse.ts:57-109` exposes enable/disable/climate/service actions; tool description does not name the protected-structure prerequisite.
- Night charging: `labor-system.ts:698` calls `advanceGreenhouseNight` unconditionally, so owner-only farms are charged. `#chargeGreenhouseEnergy:291-311` posts `utilities`/`cash` for `round(CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay(...))` (~371-379). **[source-verified]**

**Runtime probe.** Energy constants probe-confirmed (stage 1); stateful charging not invoked (`bun` unavailable).

**What works / gaps.** Modes and Night charging are live. Gap: `#chargeGreenhouseEnergy:298` returns state unchanged when `state.finance.cashCents < energyCents`, with no notice or alert — an insolvent farm silently gets free heating/venting. **[source-verified]**

**Fix (Medium).** Emit a `GREENHOUSE_ENERGY_UNPAID` notice and enabling alert when the cash guard skips the charge. Add `enablingTool:'build_structure'` on the `PREREQUISITE` result.

**Forged arguments.** Mode is a validated enum and target humidity validated; inside `humidityPct` is engine-written only.
