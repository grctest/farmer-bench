# Verification

Audit of `prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md`
on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed
(seed 1) dispatcher and night-tick probes stored under `probes/`.

Evidence classes:

- `source-verified` — symbol/file read in the current tree plus matching `lat.md` docs.
- `runtime-probed` — executed seed-1 probe writing a `.out` JSON file in `probes/`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY` | yes | yes | yes | 2 |
| `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY` | yes | yes | yes | 4 |
| `src/farmbench/engine/grazing.ts#grazePaddock` | yes | yes | yes | 6 |
| `src/farmbench/engine/grazing.ts#restPaddockGrowth` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 19 |

Additional anchors used in this report: `src/farmbench/engine/grazing.ts#PARASITE_LOAD_FLOOR`
(exported), `#decayParasiteLoad`, `#advancePaddocksNight`, `#rotationGate`,
`src/farmbench/engine/observe-views.ts#paddockCleanReadout` (module-local),
`src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd` (exported),
`src/farmbench/engine/livestock-tick.ts#createLivestockSystem` (file entry).

## Source files cited

- `src/farmbench/engine/grazing.ts` — present
- `src/farmbench/engine/livestock-constants.ts` — present
- `src/farmbench/engine/livestock-husbandry.ts` — present
- `src/farmbench/engine/livestock-movements.ts` — present
- `src/farmbench/engine/livestock-tick.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/livestock.ts` — present (owns `advancePaddocksNight` call)
- `src/farmbench/tools/registry/housing.ts` — present (`graze_paddock`, `rotate_pasture`, `check_rotation`, `establish_paddock`, `move_herd`, `assign_pasture`)
- `src/farmbench/tools/livestock/registry-livestock-parasites.ts` — present (`fec_test`, `drench`, `fly_control`)
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — present (shares/handles sale gate inputs)
- `src/farmbench/tools/tool-codes.ts` — present (result-code allowlist checked; `PASTURE_REST_REQUIRED` / `WATER_FROZEN` missing)
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present (no grazing lens)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock-systems.md#Housing and grazing` | yes (line 87) |
| `lat.md/livestock-systems.md#Welfare and husbandry` | yes (line 65) |
| `lat.md/weather.md#Daily weather` | yes (line 7) |
| `lat.md/environmental-systems.md` | yes |

## Fixed-seed probes executed

| Probe | Seed | Purpose | Output |
|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | Parking/readout: paddock `graze` slice, herd view, `check_rotation`, `get_field_status`/`get_herd_status` coverage | `probes/probe-orientation.seed1.out` |
| `probes/probe-accumulation.seed1.ts` | 1 | `graze_paddock` gain on real days, planned-days vs intake, and rotate→graze loop | `probes/probe-accumulation.seed1.out` |
| `probes/probe-decay.seed1.ts` | 1 | Occupied no-decay, rotate gift, nightly decay to the floor | `probes/probe-decay.seed1.out` |
| `probes/probe-health-reach.seed1.ts` | 1 | Load → herd tick (intake factor, health debit, realized loss, notices) | `probes/probe-health-reach.seed1.out` |
| `probes/probe-profit.seed1.ts` | 1 | 365-night heavy-grazing vs rest+drench NAV, and drench withdrawal at sale | `probes/probe-profit.seed1.out` |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 5 (all seed 1, outputs saved)
- Unregistered tool result codes found: 2 (`PASTURE_REST_REQUIRED`, `WATER_FROZEN`)

## Implementation verification (2026-12-30)

The audit probes above are preserved as the original fixed-seed evidence.
Post-implementation behavior was verified with targeted tests:

| Command | Result |
|---|---|
| `bun test tests/unit/environmental-graze-rest-regressions.test.ts` | 8 pass, 0 fail (33 assertions) |
| `bun test tests/unit/engine/housing.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/p2-environmental-observability.test.ts` | 9 pass, 1 pre-existing unrelated failure: `field.cropStand.qualityHistory` undefined in the synthetic vernalization stand (outside this lens) |
| `bunx biome check --diagnostic-level=error <13 touched files>` | 0 errors |

Behavior proven by `environmental-graze-rest-regressions.test.ts`:

- `PASTURE_REST_REQUIRED` and `WATER_FROZEN` are known handler result codes and
  pass through `canonicalToolCode`.
- A herd already in a paddock grazes again without the 21-day entry rest gate,
  and `rotate_pasture` → next-day `graze_paddock` succeeds.
- `rotate_pasture` leaves the vacated paddock at `restDays: 0` and its load
  unchanged (nightly `advancePaddocksNight` owns rest/decay).
- Parasite gain follows realised intake (full take adds `0.35`, bare paddock
  adds `0`).
- FEC reads the standing paddock load and a targeted 0.95 drench reduces the
  pasture load from `0.35` to `0.018`.
- Graze readout and herd views expose `lastGrazeDay`/`daysSinceGraze` and the
  paddock parasite load; `get_field_status` and `get_herd_status` publish
  `parasiteLoad`; the graze `enablingTool` points at `rotate_pasture`.
- `PADDOCK_PARASITE_LOAD` fires on the readout's high band (`load 0.12`) and
  stays silent on a clean paddock.
- The `paddock_parasite` environmental lens passes with a positive NAV delta.
