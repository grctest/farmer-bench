# Stage 2 - Capability and compatibility

## Stage question

Does the seam support climate control, scouting and IPM; do the protected-cultivation assets support physical shelter; does `setGreenhouseClimate` accept only supported setpoints; does `releaseGreenhouseBeneficials` only release species valid for an active crop; and can a caller forge a climate state or grow a crop under the greenhouse label without a climate?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Setpoint bounded 2-40 C, humidity 30-95% | `src/farmbench/engine/greenhouse-climate.ts:192-201` | source-verified | Confirmed |
| Mode must be vent/heat/closed | `src/farmbench/engine/greenhouse-climate.ts:176-178` | source-verified | Confirmed |
| Fault blocks the affected control | `src/farmbench/engine/greenhouse-climate.ts:179-191` (`CONTROLLER_FAULT`) | source-verified | Confirmed |
| Beneficial release requires an active crop | `src/farmbench/tools/registry/greenhouse.ts:133-135` (`NO_ACTIVE_CROP`) | source-verified | Confirmed |
| Beneficial must target the crop | `src/farmbench/tools/registry/greenhouse.ts:150-156` (`INCOMPATIBLE_BENEFICIAL`, `beneficialTargetsCrop`) | source-verified | Confirmed |
| Release consumes a real input lot / cost | `src/farmbench/tools/registry/greenhouse.ts:191-212` (`releaseBeneficials`) | source-verified | Confirmed |
| Climate must exist before beneficials | `src/farmbench/tools/registry/greenhouse.ts:157-168` (`ENABLING_TOOL_REQUIRED`) | source-verified | Confirmed |
| Physical shelter is a separate structure multiplier | `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`, `#frostBufferC` | source-verified | Confirmed |
| Structural bounds re-checked at the invariant | `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` | source-verified | Confirmed |

## Full trace

1. **Public tool** - `manage_greenhouse` actions `climate` and `beneficials`.
2. **Schema** - fallback key surface admits `mode`, `setpointC`, `targetHumidityPct`, `beneficialId`, `lotId` (see `input-schema-fallbacks.json`).
3. **Handler** - `climate` calls `setGreenhouseClimate` (`greenhouse.ts:97`); `beneficials` gates crop, species, compatibility, daily duplicate and record cap, then calls `releaseBeneficials` and `releaseGreenhouseBeneficials` (`greenhouse.ts:192-205`).
4. **Engine mutation** - `setGreenhouseClimate` patches `mode`, `setpointC`, `targetHumidityPct` (`greenhouse-climate.ts:202-211`); `releaseGreenhouseBeneficials` appends a dated release record (`greenhouse-climate.ts:571-601`).
5. **Scheduler/Night** - release records are aged each night in `advanceGreenhouseNight` (`greenhouse-climate.ts:402-403`, `:470-471`).
6. **Observation** - status returns disease factor and `nextTool`; `greenhouseAlerts` raises pest/fault/humidity/scout alerts (`greenhouse-climate.ts:664-722`).
7. **Ledger/NAV** - beneficial lot cost is posted by `releaseBeneficials`; the greenhouse release helper itself costs 0 (`greenhouse-climate.ts:599`).
8. **Invariants** - setpoint, humidity, release count and records validated.

## Source-verified specifics and gaps

- A caller cannot forge a perfect climate: `setGreenhouseClimate` validates ranges and refuses a faulted control, and the invariant re-validates persisted bounds.
- The engine helper `releaseGreenhouseBeneficials` does **not** itself check for an active crop; the crop gate lives in the registry handler. Any future direct engine caller would bypass it. This is a layering observation, not a live exploit today.
- **Gap**: `setGreenhouseClimate` has no lighting/CO2 control even though the prompt lists "lighting/energy"; only vent/heat/closed and temperature/humidity exist.
