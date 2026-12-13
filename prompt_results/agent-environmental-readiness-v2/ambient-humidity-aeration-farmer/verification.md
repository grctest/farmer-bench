# Verification ledger

Method: read the non-test `lat.md` documents, `README.md`, the prompt, and the cited source
files/symbols. Every claim in this folder is source-derived. No app, dispatcher probe, season, or
model provider was run, so runtime behavior is **not re-probed**.

## Claims checked against source

| Claim | Evidence |
|---|---|
| Humidity is derived from daily weather | `weather.ts#relativeHumidityForDay` |
| Equilibrium is a generic linear RH/T formula | `drying.ts#aerationEquilibriumMoisturePct` |
| Aeration approaches equilibrium exponentially | `drying.ts#aeratedMoisturePct` |
| Aeration mutates lot, charges fan, reprices | `drying.ts#aerateGrainLot` |
| Tool ignores caller air overrides | `storage.ts` aeration handler (`ignoredAirArgs`) |
| Dryer fuel is metered and charged | `storage.ts` `dry_batch`; `drying.ts#dryerBatchFuelGallons` |
| Heat damage is 0 at <= 60 C | `drying.ts#heatDamageShare` |
| No writer sets dryer air temperature | grep `airTemperatureC` across `src/` (reads only) |
| Caller `dryingTempC` is ignored | `storage.ts` `ignoredDryerArgs` |
| Sale valuation uses moisture and damage | `drying.ts#storageValueCents`, `#effectiveGradeForLot` |
| Equilibrium target bounds mycotoxin moisture | `drying.ts#mycotoxinRiskIndex` |
| Profit lens is a lot-value patch | `lifecycle-drivers-environmental.ts` (`lotLens`) |

## Not performed (per batch rules)

- `bun test`, `bun run check`, `lat check`, or any full gate chain.
- `farmbench run`/`season`, dispatcher probes, or any live provider call.
- Any edit to source, tests, catalogs, configuration, or `lat.md/`.

## Open questions for a runtime pass

1. With seed 1, on how many days is the ambient equilibrium above a 16% lot (wetting air)?
2. Does the `dry_batch` path ever apply a heat share (expected no from source)?
3. How much value does a bad-air aeration actually destroy in a season?
4. Does the sale shrink formula match the drying shrink formula for the same lot?
