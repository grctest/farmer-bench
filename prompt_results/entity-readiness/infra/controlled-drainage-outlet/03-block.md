# Stage 3: Block

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

**Claim tested.** `setDrainageBlocked` fails cleanly until tile exists and then persists one blocked state.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_water_ops` `action: 'block' | 'unblock'` in the same single tool family as outlet; no shadow block tool. |
| Reachable | PASS | Same `phase: 'M/A/E'`, no prerequisite; `action` enum includes `block` and `unblock`. |
| Executed | **PARTIAL** | The public tool persists the flag via `src/farmbench/engine/tile-drainage.ts#setOutletBlocked`, but the engine action `src/farmbench/engine/water-operations.ts#setDrainageBlocked` returns the **unchanged** `state` on success (`:785-789`). The engine-level writer the prompt asks for does not exist. |
| Effective | PASS | `effectiveDrainageCoefficientMmPerDay` multiplies by `0.25` when `outletBlocked === true`; `tileBlowoutProbability` adds `0.08`; `tileReopensField` and `drainageTrafficabilityGain` shrink. |
| Observable and recoverable | PASS | `get_drainage_status` projects `outletBlocked`; `manage_water_ops` result names `enablingTool: 'manage_water_ops action:unblock'` (or `block`); `get_drainage_risk` also projects `outletBlocked`. |
| Settled and durable | PASS | `field.drainage.outletBlocked` persists in state; no cash posts; repeated identical writes are idempotent (same boolean reassigned). |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; source shows unblock restores flag without duplicating records. |

## Complete trace

| Element | Source symbol / value | Evidence class |
|---|---|---|
| Public tool | `manage_water_ops` `action: 'block'` / `'unblock'`, `fieldId` (`src/farmbench/tools/registry/water-operations.ts:304-345`) | source-verified |
| Handler | `case 'block'/'unblock'` → `setDrainageBlocked(state, fieldId, action === 'block')`; on failure echoes `result.code`; on success maps the bound field | source-verified |
| Engine "writer" (defective) | `src/farmbench/engine/water-operations.ts#setDrainageBlocked:767-790` — validates field and drainage then returns `{ok: true, state, data:{...outletBlocked: blocked}}`; **no state mutation** | source-verified |
| Actual persistence | `case 'block'` writes `drainage: setOutletBlocked(field.drainage, action === 'block')` via `src/farmbench/engine/tile-drainage.ts#setOutletBlocked:171-177`, which returns `{...field, outletBlocked: blocked}` | source-verified |
| Single-writer split | Tool comment at `water-operations.ts:319-320`: "The pure tile helper is the single writer ... `setDrainageBlocked` only locates and validates the field" | source-verified |
| Night caller | `effectiveDrainageCoefficientMmPerDay` (`outlet = 0.25`) consumed by `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:309-326`) and `advanceDrainageNight`; `tileReopensField` in `agronomy.ts:1458-1467` | source-verified |
| Observation | `get_drainage_status` → `outletBlocked: drainage.outletBlocked === true`; `observe-views.ts#drainageRetentionReadout` appends `'; outlet blocked'` to its basis string | source-verified |
| Ledger effect | None (`costCents: 0`) | source-verified |
| Invariant | `assertDrainageState` does not check `outletBlocked` type (CD-OUTLET-INVARIANT) | source-verified |

## Entity-specific checks

- **Fails cleanly until tile exists.** `UNKNOWN_FIELD` for a bad id and `NOT_FOUND` + `enablingTool: 'install_tile'` when `field.drainage === undefined`, both before any state change. Source-verified.
- **Persists one blocked state.** True on the public tool path; false for the engine action alone (finding `CD-ENGINE-BLOCK-NOWRITE`, Medium).
- **Invalid blocks reject specifically.** Action other than `block`/`unblock` falls through to `VALIDATION_ERROR`; a missing field id returns `UNKNOWN_FIELD` from the engine. Source-verified.

## Findings

- `CD-ENGINE-BLOCK-NOWRITE` **Medium** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
