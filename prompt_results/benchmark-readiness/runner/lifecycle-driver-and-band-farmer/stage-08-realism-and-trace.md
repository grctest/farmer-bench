# Stage 08 — Realism and trace

## What the docs promise

`driverRealismReport` and the optional `driverCallTrace` expose what a driver actually exercised without changing any band or default result. The realism report also carries `labelFidelity` from `familyFidelityReport`.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#driverRealismReport` builds a report from `DriverResult.driverCallTrace`, calls `driverWithinBand` (with `Math.max(1, openingNavCents)`), lists unique probe tools, counts rejected probes and attaches `familyFidelityReport()`.

`#withCallTrace` wraps an invoker and appends `{tool, code}` entries. It is used by:
- `runPhaseLoop` when `options.traceCalls` is true (covers noop, dairy, cattle, cash-out, etc.)
- `runCropsOnlyDriver`, `runApiarySeasonDriver`, `runProtectedCultivation...`
- the `greedy_leveraged` prelude

It is **not** used by the scripted branches for `scripted_farm_year` / `survivalist` / `oracle_partial` / environmental / event drivers: those branches allocate `trace = []` when `traceCalls === true`, pass it into `scriptedDriverResult`, but never wrap the scripted `invoke`. The resulting `DriverResult` therefore reports `driverCallTrace: []` and `driverRealismReport` reports `traced: true, probeCount: 0` for a fully executed year.

Probe evidence:
- Fixed-seed `noop_loop` 3-day run with `{traceCalls: true}` returned `driverCallTrace` with 12 entries (`end_phase` × 9, `end_day` × 3), and `driverRealismReport` reported `probeCount: 12, traced: true`.
- Source trace at `src/farmbench/runner/lifecycle-drivers.ts:1098-1105` shows the scripted branch never wraps the invoker.

Additionally, `driverRealismReport` has no production or test caller (`rg -n driverRealismReport` found only its definition and docs), only a published API export.

## Verdict

**Partially broken.** The trace surface works for phase-loop drivers and visibly records tool use. For scripted/farm-year drivers the trace is silently empty while `traced` is true, so the report overstates observability. `driverRealismReport` itself is an uncalled published helper.

## Fix

In the scripted branches of `runLifecycleDriver` (around lines 1098–1258), wrap the `invoke` passed to `runScriptedFarmYears` with `withCallTrace` (or add a `trace` option to `runScriptedFarmYears`/`ScriptedRunOptions`). Add a live caller for `driverRealismReport` (nightly harness or evaluation report) or explicitly mark it API-only. Add a test that runs `survivalist` with `traceCalls: true` and asserts `driverCallTrace.length > 0`.
