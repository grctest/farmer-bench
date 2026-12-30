# Light programme — setting, bounds, persistence and cost

## Scope

Does the agent set light hours through a real tool with bounded cost and a
persisted value?

Source: `src/farmbench/engine/poultry.ts#setLayerLightProgram` (line 558),
`src/farmbench/engine/poultry.ts#LAY_LIGHT_HOURS_MIN` (8, line 41) /
`#LAY_LIGHT_HOURS_MAX` (18, line 42) /
`#STIMULATORY_LIGHT_HOURS` (14, line 43),
`src/farmbench/tools/registry/poultry.ts` (`manage_poultry action=light`).
Docs: `lat.md/livestock.md#Poultry lifecycle and hatchery`.

## What works (`runtime-probed`)

Probe `probes/probe-light-programme.seed1.ts` (seed 1):

| Action | Code | Persisted `photoperiodHours` | Cash delta |
|---|---|---|---|
| light 16 | `OK`, `batchesUpdated: 1` | 16 | 0 c |
| light 8 | `OK` | 8 | — |
| light 18 | `OK` | 18 | — |
| light 7 | `VALIDATION_ERROR` (`hours: 7`) | unchanged (18) | — |
| light 19 | `VALIDATION_ERROR` (`hours: 19`) | unchanged (18) | — |
| light, unknown herd | `NOT_FOUND` | — | — |
| light, missing `hours` | `VALIDATION_ERROR` (schema `anyOf`) | — | — |
| broiler herd, light 16 | `VALIDATION_ERROR`, `reason: light and molt are layer programs` | — | — |

- The value is persisted on the `PoultryBatchState.photoperiodHours` field and
  read back by `layerProductionFactor`.
- Bounds are enforced inclusively at 8 and 18.
- Multi-batch coverage works: a second cohort was hatched and placed, then a
  bare `light` call stamped both eligible batches (`batchesUpdated: 2`, `[15, 15]`),
  and a `batchId`-scoped call stamped only that batch (`batchesUpdated: 1`,
  `[15, 10]`).
- Setting light is available in M/A/E (the declared `phase: 'M/A/E'`); a night
  attempt is refused with `PHASE_NOT_ALLOWED`.

## What is broken or missing

1. **Lighting is free (`Medium`, finding 3).** `setLayerLightProgram` returns
   `costCents: 0` and posts no ledger entry; the probe shows a 0 c cash delta
   for every change (8→18 h). There is no lighting electricity, fixture capital
   or labour settlement anywhere in the path, so "maintained vs short-day"
   compares revenue with no cost side. A season can move light hours freely at
   zero cost, including 18 h (above the stimulatory plateau).
2. **`hours` is only `Number.isFinite`-checked** in
   `setLayerLightProgram`, so fractional hours (e.g. 14.5) are accepted; the
   schema does not constrain it either. This is a minor input-contract note, not
   a runtime defect.
3. **No cost or energy ledger line in the tool response**: the `light` data
   payload is `{ id, hours, batchesUpdated }`; even if cost were added later the
   response shape has no `costCents` field (worth adding when fixing 3).

## Verdict

**Exposed, reachable, persisted and bounded — but the cost is not merely
bounded, it is zero.** The light programme works as an operational lever; it is
not priced, which leaves the light/economics trade-off uncalibrated.
