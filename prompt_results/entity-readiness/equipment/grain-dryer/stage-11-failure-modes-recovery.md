# Stage 11 - Failure modes and recovery

Verdict: **Partially functional** (source-verified). Findings GD-06, GD-07.

## Claim under test

Fuel running out mid-batch, overheat above 60 C, out-of-band calibration, full destination bin, broken burner and a double claim on one batch each need a specific non-destructive code and a recovery path (refuel, cool, recalibrate, move grain, repair). Invariants conserve bushels and moisture, prevent a rejected batch from posting fuel or grade twice, and keep the wet-holding clock consistent.

## Matrix

| Failure | Rejection / consequence | Recovery | Evidence |
|---|---|---|---|
| No fuel | `NO_DRYER_FUEL` with required/available gallons and `enablingAction: refuel_dryer`; Night `AUTOMATION_NO_DRYER_FUEL` | refuel | storage.ts 1355-1370; automation-effects.ts 680-700 |
| Overheat | heat-damage haircut + `heat_damaged` grade above the ceiling; no refusal (the ceiling is a consequence, not a block) | lower `airTemperatureC`, re-dry | drying.ts 1937-1985 |
| Out-of-band calibration | fuel rate is a calibrated constant; caller rate ignored; no calibration action to fail | n/a | drying.ts 384; stage 4 |
| Full destination | `UNSAFE_STORAGE` with available/safe and `redirect: ['store_grain']` | move grain, use another bin | storage.ts 1264-1300 |
| Broken burner | `DRYER_BROKEN` with `repair_infrastructure_asset` | **unreachable recovery** (GD-07) | storage.ts 1200-1212 |
| Double claim | batch once-key returns `{replayed: true}` without a second fee/fuel post | none needed | storage.ts 1390-1410 |

## Invariants

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) covers lot quantities, storage records and safe-integer money; `assertDryingBatchState` (`drying.ts` 330-366) rejects duplicate batch ids, live batches with missing lots, out-of-bounds moisture and impossible statuses.
- Bushel conservation is by the single lot record plus the once-keyed batch ledger.
- The broken-burner recovery path names a tool that cannot target the dryer (GD-07), and a standard run cannot produce a broken dryer at all (GD-06).

## Notes

- Refusals return the unchanged state, so a rejected batch posts no fuel and no grade change.
- The wet-holding clock is untouched by a refused batch and cleared only on a successful dry-to-safe.
