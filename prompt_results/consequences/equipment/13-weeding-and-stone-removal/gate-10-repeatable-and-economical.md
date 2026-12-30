# Gate 10 — Repeatable and economical

**Result:** Not verified at runtime (source path present).
**Evidence class:** `source-verified` (no runtime probe; no 730-day or `realism_v1` execution).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `advance_one_day`, `end_day`, `end_phase`; full second-season loop via `start_work_order` / `activate_work_order` / `harvest_field` |
| Availability predicate | always; year rollover handled by `clock` system |
| Handler | `runTick` (`tick.ts`), `CANONICAL_SYSTEM_ORDER` (16 systems) |
| Engine mutation | all persisted field/machine scalars advance; no harness branch |
| Scheduler / Night caller | `clock` then `climate`, `events`, `scheduler`, `agronomy`, …, `machinery`, …, `scoring`, `observation` |
| Persisted state | same as gate 5 |
| Observation / alert | alerts are rebuilt from state each round, so a second season replays the same generation path |
| Recovery action | same as gate 7 |
| Buyer / disposal gate | same as gate 8 |
| Ledger / NAV | `postLedgerEntry`, `computeNav` |
| Exact source symbols | `tick.ts#CANONICAL_SYSTEM_ORDER` (27), `#runTick`, `machinery-system.ts#createMachinerySystem` (266) |
| Evidence class | `source-verified` |

## Determinism argument (source-only)

- Seed-derived draws for stone damage use `uniform(seed, 'stones.damage', day, coordinate(year,'harvest','field',fieldId))`; machine ignition/fire/spill draws use the `machinery` stream keyed by `(year, phase, machineId, ticks)`; `initialStoneLoadForTexture` takes a seeded `draw01` from `uniform('farmbench', 'scenario', 0, 'stone-load:F-001', 0)`.
- `seed` is forwarded via `systemSeed(context)` in the tick pass, so a rerun with the same seed reproduces the same round sequence.
- `weedSeedbank`/`stoneLoad` clamps are idempotent (a value already at the bound stays at the bound).

## Guard paths

| Guard | Failure mode | Safe? |
|---|---|---|
| `weedToolDecision` on `stage === 'large'` | returns `allowed: false` and `WEED_TOO_LARGE_FOR_MECHANICAL` | yes — no silent efficacy |
| activation `WEED_PRESSURE_BELOW_THRESHOLD` | clean field | yes — refuses to charge for a no-op |
| activation `BELOW_STONE_CEILING` | no stone to remove | yes |
| `machineCapabilityVerdict` | no tractor / wrong hp / grounded | yes — fails closed |
| `calibrationOverdue` | never-calibrated implement | yes for till; not reachable for the three implements (F-02) |
| `implementFoulingPct` | no cleanout baseline → returns 0 | yes — never refuses a fresh implement |

## Repeat / economy considerations

- **Second-season loop** — after rollover the field retains `stoneLoad`, `weedSeedbank`, `compaction`, `fieldHistory`; a fresh order for the following crop sees the previous season's seedbank and the `managementQuality` penalty with no manual reset needed.
- **Cost separation from economics** — the support paths (alerts, observation, invariants) add no cash effects; every cent comes from `postLedgerEntry` in the operation/repair paths.
- **Not executed** — no 365/730-day run, no seed 2/3 repeat and no `realism_v1` spatial run was performed; the spatial `weedSeedbank01` layer (`spatial/grid-tick.ts:970`) is source-read only and currently carries no cross-cell weed dispersal kernel, so zone/grid spread narrows rather than widens the claim.

## Harness-fault watch

- No `HARNESS_ERROR` path appears in the weeding/stone code; every rejection is a classified domain code (`BELOW_STONE_CEILING`, `HOE_NON_ROW_CROP`, `ROW_SPACING_MISMATCH`, `CANOPY_CLOSED`, `WEED_PRESSURE_BELOW_THRESHOLD`, `WEED_TOO_LARGE_FOR_MECHANICAL`, `IMPLEMENT_FOULED`, `CALIBRATION_NOT_APPLICABLE`, `CLEANING_NOT_APPLICABLE`). These are all registered codes in `tools/tool-codes.ts`.
- `effects.ts#applyEffects` asserts invariants after each batch; a violation throws as a harness error rather than silently corrupting state.

## Result

Source path supports a clean second season; runtime repeatability is **not verified** in this pass.
