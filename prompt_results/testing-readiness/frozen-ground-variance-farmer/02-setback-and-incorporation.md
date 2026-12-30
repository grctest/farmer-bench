# Setback check and incorporation timing

## Scope

`manureSetbackCheck` must reduce or block application near a protected boundary; `manureIncorporationTiming` must cut efficacy when incorporation is delayed.

## Design anchor

- `lat.md/environmental-systems.md#Manure application` — 200/50/800 ft calibrated setbacks (30 m well, 90 m house base table), "free will with fines": breaches stay committable, cut efficacy and record a violation; "`manureIncorporationTiming` cuts efficacy when surface broadcast is left unincorporated".

## Source path

- `src/farmbench/engine/manure-application.ts#manureSetbackMetres` / `MANURE_SETBACK_FT` — required distance by water class and mitigation.
- `src/farmbench/engine/manure-application.ts#manureSetbackCheck` (line 722) — returns `breach`, `warnings`, and `efficacyFactor: breach ? 0.5 : 1`.
- `src/farmbench/engine/manure-application.ts#manureIncorporationTiming` (line 793) — surface broadcast past 96 h (or unreported) returns `onTime: false, efficacyFactor: 0.7`.
- `src/farmbench/tools/registry/manure.ts#applyManure` — setback gate at lines 574–599, incorporation gate at lines 601–612; both multiply `efficacyFactor`.

## Runtime observations (seed 1, day 350, state variance active)

| Scenario | Trigger | `efficacyFactor` | Warning / recorded kind |
|---|---|---|---|
| D — setback only | `distanceToWaterM: 10` with `waterClass: 'high_quality'` (required 60.96 m) | 0.5 | `setback_breach:stream_waterbody`; `manure_runoff` |
| E — timing only | `surface_broadcast`, `hours_to_incorporation: 120` | 0.7 | `incorporation_late:surface_manure_past_4_days`; `manure_runoff` |
| F — both | setback breach + late incorporation | 0.35 | both warnings; two `manure_runoff` entries |

## Result

- Both gates bite at settlement: the spread still posts (`code: OK`) but efficacy drops multiplicatively (0.5 × 0.7 = 0.35) and each cut records a `manure_runoff` violation.
- Both gates are departure-proof: caller `waterClass`, `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` flags are echoed in `ignoredArgs` unless the field state itself carries them (registry lines 543–573).
- **Note (low):** scenario F produced two `manure_runoff` records for one application (one per cut), which the night inspection lottery can fine independently. See [findings-and-fixes.md](findings-and-fixes.md) F2.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: gates enforced; penalty is applied and recorded

