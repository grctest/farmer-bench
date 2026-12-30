# Stage 4 — Mitigation (aeration / drying clears the heating flag)

## Scope

Does `manage_storage action=aerate` or `action=dry` change the persisted lot conditions
enough to clear the heating flag on the next read/Night?

## What the docs promise

- `lat.md/crop-operations.md#Valuation and moisture` documents `aerateGrainLot` as the
  weather-derived, engine-owned aeration path and the drying path with its safe-moisture
  gate; `lat.md/machinery-labor.md#Machinery, labor, and stores` describes the storage
  gates and the grade/moisture readout.
- `lat.md/crops.md#Yield and harvest` assumes the harvest moisture/drydown path and the
  resulting wet-holding clock.
- `lat.md/environmental-systems.md#Environmental readiness integration` says all effects
  are observable and settle in a 365-day run.

## What the code does

- `src/farmbench/tools/registry/storage.ts#storageToolEntries` dispatches
  `manage_storage action=aerate` to `aerateStorage` → `src/farmbench/engine/drying.ts#aerateGrainLot`,
  and `action=dry` to `dryBatch` → `dryGrainLot`.
- `aerateGrainLot` resolves the day's weather through `weatherForStateRead` (phase-aware air
  temperature), moves moisture toward the equilibrium moisture (holding when the air would
  rewet), debits fan cost, records `lastAerationAir` and the fan-hour counter, and calls
  `clearWetClockIfDry`. It **never writes `grainTemperatureC`** — the bin temperature sensor
  is documented as a persisted reading, not a fan output.
- `clearWetClockIfDry` (`drying.ts:494`) returns `{ ...lot, wetHoldingHours: undefined,
  wetHoldingLimitHours: undefined }` when moisture reaches the catalog safe maximum. Under
  the canonical-JSON state invariant, a value of `undefined` is illegal, so the tool result
  fails validation.
- The heating flag clears when any one gate becomes false: moisture ≤ 20% (or ≤ 15% for
  oilseed), wet hours ≤ 24 (or ≤ 12), or grain temperature ≤ 20 C (or ≤ 15 C). Because
  aeration can only lower moisture (and never the temperature), it can clear the flag only by
  drying the lot below the gate — which is exactly the path that trips
  `clearWetClockIfDry` if it reaches the catalog safe maximum.

## Runtime probe (fixed seed 1)

`probes/probe-mitigation.seed1.ts` → `.out`, a 1,000 bu corn lot at 22%, 25 C, wet clock
30/72 h:

| Call | Result | Persisted after |
|---|---|---|
| `aerate` on wet lot | `OK`, air 1.9 C / 80.9% RH, equilibrium 18.924%, fan 2,880c | moisture 22 → 19.2; quantity 1,000 → 965; `grainTemperatureC` stays 25; wet clock 30/72 stays; heating flag `true` → `false` |
| `dry` on wet lot (target 15%) | `VALIDATION_ERROR` / `INVARIANT_VIOLATION`: "Canonical JSON does not allow values of type undefined" | unchanged (state not applied) |
| `aerate` on a lot with no wet clock (22%) | `OK` | moisture 22 → 19.2; flag `false` |
| `dry` on a lot with no wet clock (22% → 15%) | `OK`, 76,119c | moisture 15, quantity 1,000 → 918, no wet clock |
| Night, then `aerate`, then Night | `aerate` `OK`, 22 → 16.0 | flag stays `false`; the pre-existing `SILO_HEATING` notice count stays at 1 |

- `probes/probe-profit-storage-window.seed1.ts` → `.out` shows the same failure at scale:
  the `weather-aeration` policy (aerate whenever the day's equilibrium is below the lot)
  made 3 successful calls and hit **10** `VALIDATION_ERROR / INVARIANT_VIOLATION` failures
  once it drove moisture to the safe ceiling. The `dry-at-harvest` policy failed on its one
  call with the same error, leaving the lot at 22% and incurring the full 114-night heating
  loss.
- The synthetic `dry-no-wet-clock` policy (same lot, wet clock removed from state) succeeds
  and cuts the lot to 15% (quantity 802), confirming the failure is purely the explicit
  `undefined` write, not drying itself.

## Findings

- **F-01 (Critical)**: drying a wet lot (the only harvested kind) returns
  `VALIDATION_ERROR / INVARIANT_VIOLATION` from `clearWetClockIfDry` writing explicit
  `undefined`. Aeration clears the heating flag only while the moisture stays above the
  catalog safe maximum; as soon as it reaches the safe ceiling the same crash occurs, so the
  mitigation loop is unreliable and drying is unreachable.
- **F-08 (Info)**: aeration never changes `grainTemperatureC`, so the temperature gate is
  not a mitigation lever; the wet clock also survives aeration unless the safe ceiling is
  reached (which then crashes).

## Fix

In `src/farmbench/engine/drying.ts#clearWetClockIfDry`, delete the two fields rather than
stamping `undefined`:

```ts
const { wetHoldingHours: _hours, wetHoldingLimitHours: _limit, ...rest } = lot as T & {
  wetHoldingHours?: number;
  wetHoldingLimitHours?: number;
};
return rest as T;
```

Add a regression test that calls `manage_storage action=dry` (and `action=aerate` to a
target below the safe ceiling) through the dispatcher on a wet lot and asserts `code === 'OK'`
and that the wet fields are absent (`Object.hasOwn(lot, 'wetHoldingHours') === false`).

## Outcome

**Broken (blocked)** — aeration can clear the heating flag only while it stays above the
safe-moisture ceiling, and reaches a crash at the ceiling; `dry` fails immediately on the
wet clock. See F-01.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`
- Probes: `probes/probe-mitigation.seed1.ts` / `.out`,
  `probes/probe-profit-storage-window.seed1.ts` / `.out`
- Outcome: **fail (F-01)**
