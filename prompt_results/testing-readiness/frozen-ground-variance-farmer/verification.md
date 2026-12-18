# Verification — frozen-ground-variance farmer

## Commands used (seed 1, no provider)

All probes used the play CLI with no model provider:

```sh
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 \
  --commands '["day","call {\"name\":\"apply_manure\",\"args\":{...}}","quit"]'
```

| Probe | Arguments / sequence | Result |
|---|---|---|
| 1 | day 1, apply 10 kg with `snowCoverCm:20`, `groundFrozen:true`, `emergencyDnrVariance:true`, `hoursToIncorporation:200` | `INSUFFICIENT_INVENTORY` (available 0 kg) |
| 2 | advance one day, same apply | `INSUFFICIENT_INVENTORY` (available 1.48125 kg) |
| 3 | advance one day, apply 1 kg with the same forged flags | `OK`; `efficacyFactor: 0.175`; warnings `winter_ban_window:Dec21-Apr1`, `setback_unknown:state_distances_required`, `incorporation_late:surface_manure_past_4_days`; `ignoredArgs: ["snowCoverCm","groundFrozen"]`; `winterSpread.assessment: null`; credited N/P/K = gross x 0.175 |
| 4 | advance one day, apply 1 kg (no forged flags), then `get_nmp_status` | 3 violations: `VIOL-0-2-1` manure_window, `VIOL-0-2-2`/`-3` manure_runoff |
| 5 | advance one day, apply 0.5 kg twice, then `get_nmp_status` | 7 violations: 2 manure_window, 4 manure_runoff, 1 community_complaint |

Additional context from probe 3: `planRequired` reported `effectiveAnimalUnits: 400`,
`safeExempt`, so the calibrated liquid-CFO winter branch was not applicable; the provisional
calendar ban governed.

## Verified from source

- `manureVarianceActive` reads only `extendedSystems.manureVariances`; the live tool passes its
  result and echoes caller booleans as ignored.
- No writer of `manureVariances` exists anywhere in the repository (only readers, a type and an
  invariant).
- `manureSetbackCheck` and `manureIncorporationTiming` are called by the live handler with
  state-derived inputs; both cut efficacy.
- `scaleNutrientsByEfficacy` scales soil N/P/K and all reported credited values.
- `recordViolation` is append-only, and the repeat-runoff check counts the current call's rows.
- The dispatcher runs `assertStateInvariants` after mutating tool calls.

## Not verified / not re-probed

- A frozen-ground day (`field.soil.temperatureC <= 0`): the day-2 probe did not trigger the
  separate `manure_frozen` cut; that path is source-verified only.
- The liquid-manure, >500 AU calibrated winter branch and the exactly-500-AU boundary.
- The positive variance path: impossible until a variance producer exists (F-1).
- Full-year or multi-day scored runs; no test suite, benchmark, coverage or live provider was
  run, per the brief.
