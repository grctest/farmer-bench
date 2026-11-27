# FarmBench individual-entity audit — `flower_field_zones` ("Zoned fields for repeat-cut flowers")

Standalone, source-first audit of `plan-prompt/land-09-flower-field-zones.md`. The audit is read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are confined to this folder. No `entity-readiness/README.md` index was touched.

## Persona and evidence scope

- Fixed seed: **1** (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard` default with the opt-in `realism_v1` zone machinery read from source for the zone-specific stages; opening scenario: shipped default `createRun` farm (zones are absent in `standard` and present only when a realism run populates them); horizon: one 365-day / 1460-tick season, with a second season read from source for the continuity gate.
- Evidence classes: **source-verified** — current `src/farmbench/**` read for this audit; **committed-artifact** — `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read as design intent; **runtime-probed** — none; **historical** — prior audit families not consulted for status.
- `lat search` returned no results (no embedding key); direct reads were used. `bun test`, the full `check` chain and live providers were not run. Runtime behavior is **not re-probed**.
- Persona intent (from the prompt, not from source): zoned flower fields with per-zone cut counters (1–4), four-cut parity, bunch/stem units with no bushel fallback, unique per-zone-per-cut lot IDs, florist grade from stem quality, per-zone microclimate and heterogeneous rollup. **Zoned-field machinery exists, but flower crops, cut counters, bunch units and per-cut lot IDs do not.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** (for flower field zones) |
| Technical support | **Not functional** — `CROP_IDS` has no flower crops, `ZoneCommodityLot` has no cut number and `harvestZone` applies grain test-weight/moisture/bushel logic. Generic zone creation, GDD, fan-out, microclimate and rollup are live for the 15 grain/forage crops but have no flower caller. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — no four-cut bunch yield, per-cut labour/cooler/grading cost or flower-specific NAV exists to reconcile. |

Findings: **Critical 4 · High 4 · Medium 3 · Low 1** (12 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| FZONE-01 | Critical | `CROP_IDS:43` lacks `cut_flowers` and `sunflower_flowers`; no flower crop row can load. |
| FZONE-02 | Critical | No per-zone cut counter (1–4) and no four-cut parity rule. |
| FZONE-03 | Critical | `harvestZone:822` uses bushel/test-weight/moisture logic for every zone lot. |
| FZONE-04 | Critical | Lot ids encode field-zone-crop only (`L-<field>-<zone>-<crop>`), not a cut number. |
| FZONE-05 | High | No florist a/b/c/cull grade derived from per-zone stem quality. |
| FZONE-06 | High | No per-zone flower bloom/rain gate; `microclimateForField:1189` is crop-agnostic. |
| FZONE-07 | High | `planHarvestFanout:190` has no flower-cut operation to fan out. |
| FZONE-08 | High | `buildObservation:2280`/`describeFieldZones:517` cannot disclose per-zone cut counter, grade or enabling tool. |
| FZONE-09 | Medium | No flower per-cut GDD targets in `ZONE_GDD_TARGETS:118`. |
| FZONE-10 | Medium | Zone invariants do not validate cut counters or bunch lots. |
| FZONE-11 | Medium | `withStandTelemetry:1259` has no flower per-zone cut state. |
| FZONE-12 | Low | Design docs describe zones generically with no flower or cut-counter text. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-1-identity-zone-creation.md` | Zone machinery live; flower crops absent |
| 2 | `stage-2-per-zone-planting.md` | Plant fan-out live; no flower seed identity |
| 3 | `stage-3-gdd-maturity-repeat-cut-parity.md` | GDD live; no cut counter or parity |
| 4 | `stage-4-zone-weather-trafficability.md` | Microclimate live; no flower bloom gate |
| 5 | `stage-5-zone-cut-work-orders.md` | Fan-out live; no flower operation |
| 6 | `stage-6-bunch-units-no-bushel-fallback.md` | Bushel logic unavoidable in `harvestZone` |
| 7 | `stage-7-per-zone-quality-unique-lot-ids.md` | No per-zone florist grade or cut-number id |
| 8 | `stage-8-rollup-observation.md` | Rollup live; no flower view |
| 9 | `stage-9-rotation-memory-repeat-seasons.md` | Rotation live; no flower history |
| 10 | `stage-10-failure-recovery.md` | Guards unreachable for flowers |
| 11 | `stage-11-profit-invariants-repeatability.md` | No flower zone season to reconcile |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no live flower-zone caller is **not** an implemented loop. Every material claim below is tagged with an evidence class, and no runtime success is inferred from source wiring or dated artifacts.
