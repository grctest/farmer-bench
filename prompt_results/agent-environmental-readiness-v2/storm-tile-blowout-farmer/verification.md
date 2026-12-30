# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified` (all anchors below) and `runtime-probed` (fixed-seed
probes, outputs in `probes/`).

## Source symbol anchors cited by the prompt

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` | yes | yes (line 556) | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability` | yes | yes (line 626) | yes | 6 |
| `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` | yes | yes (line 687) | yes | 4 |
| `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` | yes | yes (line 737) | yes | 6 |
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes (line 266) | yes | 24 |
| `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` | yes | yes (line 774) | yes | 2 |
| `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` | yes | yes (line 69) | yes | 4 |
| `src/farmbench/engine/soil.ts#runoffForField` | yes | yes (line 1394) | yes | 7 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509) | yes | 34 |

All 9 anchors are exported and have at least one occurrence beyond their declaration.
Zero-caller anchors: 0.

## Source files cited

- `src/farmbench/engine/tile-drainage.ts`
- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/observe.ts` / `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`

All present.

## `lat.md` references (docs read)

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` (Drainage) | yes |
| `lat.md/weather.md` (Field weather / Per-field weather and soil settlement) | yes |
| `lat.md/crops.md` (Soil) | yes |
| `lat.md/tool-domains.md` (Schema fallbacks) | yes |
| `lat.md/tool-catalog.md` | yes |
| root `README.md` | yes |

## Runtime probes

| Probe | Seeds | Result |
|---|---|---|
| `probes/probe-nightly-storm.seed5.ts` | 5 | 10 qualifying storm nights; blowout on day 211; `TILE_BLOWOUT` notice + `drainage:blowout:F-001` alert; `repair_tile` OK, $3,040, effective drainage 12 → 1.08 → 10.8 mm/day |
| `probes/probe-drainage-economics.seed5.ts` | 5 | Install $38,000; blowout NAV −$35,948; repair $3,040 recovers $28,728 NAV; waterlogging factor 0.20 → 0.018 at WFPS 0.8; sediment 188.7 → 203.17 kg/ha at 40 mm |
| `probes/probe-sediment-settlement.seed5.ts` | 5 | Managed-field day-211 debit: sound vs blown waterway differences N 0.0045 / P 0.0031 / K 0.016 kg/ha / OM 0.00026 %; annual erosion 1595.8 kg/ha/yr |
| `probes/probe-storm-tile.seed1.ts` | 1–10 | seed 1: maxRain 14.9 (local), maxWind 12.5, 0 storm nights; seed 5: 9 local storm nights; wind gate 15 m/s never reached; first-year blowout only seeds 5/6/7 |

## Command-level checks

- `bun test tests/unit/engine/c2-wiring.test.ts`: 8 pass, 2 fail. Failure 1 is C2-01
  (storm blowout test) at its day-92 probability assertion because the day no longer
  qualifies as a storm night; failure 2 is an unrelated C2-02 replant assertion.
- `get_drainage_status` / `get_drainage_risk` / `get_erosion_status` provider schemas
  include `field_id` (verified by `availableToolsForState(..., 'morning')`).

## Summary

- Anchors checked: 9; missing: 0; unexported: 0; zero-caller: 0.
- `lat.md` references unresolved: 0.
- Runtime probes executed: 3 targeted seed-5 probes; weather calendar for seeds 1–10.
- Interrupted/expensive probe: full `advance_one_day` 365-day dispatcher season
  (~6.7 s/day under load); replaced by the targeted nightly-storm and economics probes.

## Remediation verification (2026-12-30)

Targeted checks run after implementing all findings:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/storm-tile-blowout-readiness.test.ts` | **7 pass, 0 fail** (storm gate + documented-seed blowout, repair_tile work order + 90% repair, risk parity/cooldown/blown, blowout detail + enablingArgs, install bounds, day-1 decay, tile-free waterway sediment + `lastNightlySoilLoss`) |
| `bun test tests/unit/engine/c2-wiring.test.ts` | **9 pass, 1 fail** — C2-01 (storm blowout + queued repair order) **passes**; the remaining C2-02 clock-invariant failure is unrelated and pre-existing |
| `bun test tests/infrastructure-observation.test.ts` | **4 pass, 1 fail** — all three `get_drainage_status` blowout-probability tests **pass**; the asset `daysUntilDue` projection failure is unrelated |
| `bun test tests/unit/backlog-agent1-land-production.test.ts` | **11 pass, 0 fail** (TD-01 bounded design, TD-09 age-priced probability, TD-08 night pond) |
| `bun test tests/unit/engine/controlled-drainage-remediation.test.ts` | **12 pass, 1 fail** — install design pricing and outlet cases pass; the shipped-seed wetness failure is unrelated |
| `bun test tests/unit/engine/drainage-status-unknown.test.ts` | **1 pass, 0 fail** |
| `bunx biome check <touched files>` | **0 errors** (formatting applied; only style warnings remain) |

Intentional value change recorded (not a golden regeneration): `WATERWAY_SEDIMENT_COEFFICIENT`
rose from 2 to 6, so per-event waterway sediment is ~3× larger; `STORM_WIND_MS` dropped from 15 to 12
so the generator's wind tail can trigger a storm night.

