# Findings and fixes — controlled-drainage-retention farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| D-01 | Medium | A blocked outlet uses a fixed 0.25 derate, not a growing retention with days blocked | OPEN | 2,4 |
| D-02 | Low | Derived retention fraction and reopening ETA not published in field/status reads | OPEN | 1,4 |
| D-03 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |

## D-01 — Medium — Blocked outlet does not age (OPEN)

- **Evidence [source-verified]:** `effectiveDrainageCoefficientMmPerDay` applies `field.outletBlocked === true ? 0.25 : 1` (`tile-drainage.ts:185`) with no day stamp; `setDrainageBlocked` sets only the boolean (`water-operations.ts:~560-610`). `controlledDrainageRetention` ages from `outletSetDay` and requires `outletControl === 'controlled'` (`water-operations.ts:623-626`).
- **Fix:** add `outletBlockedSetDay`, stamp it on block, and replace the constant with a growing blocked-retention curve bounded like the controlled one.

## D-02 — Low — Retention not observable (OPEN)

- **Evidence [source-verified]:** status rows publish `mode`/`setDay` (`tools/registry/water-operations.ts:231-239`) and the coefficient (`observability.ts:601`), but not the retention fraction or reopening estimate.
- **Fix:** publish `controlledDrainageRetention(...)` and a days-to-reopen advisory on both reads.

## D-03 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]/[committed-artifact]:** none of the 134 lens ids matches this prompt (`lifecycle-drivers-environmental.ts:1769-1770`).
- **Fix:** paired wet-spell lens with NAV/work-window ordering assertion.

## Now resolved (verified in current source)

- **"Retention factor published but not consumed by field weather tick":** resolved — `agronomy-field-weather.ts:253-272` consumes it on the next tick via `tileDrainageForSoilWater` and `updateSoilWithFlux`.
- **"Effective coefficient ignores management":** resolved — condition, blowout, blocked outlet, controlled retention and asset derate all multiply (`tile-drainage.ts:178-196`).
- **"Trafficability ignores drainage":** resolved — `drainageTrafficabilityGain`/`tileReopensField` derive from the effective coefficient (`tile-drainage.ts:361-421`).
- **"No outlet tool":** resolved — `manage_water_ops` outlet/block/unblock actions mutate state (`tools/registry/water-operations.ts:142-203`).

## Recommended fix order

1. D-01 (age blocked retention), 2. D-03 (counterfactual), 3. D-02 (observation).
