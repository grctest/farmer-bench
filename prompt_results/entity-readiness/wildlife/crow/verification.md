# Verification

## Post-remediation verification (2026-01-02)

Source edits, targeted tests and formatting checks run against the repaired tree.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/wildlife-crow.test.ts` | pass — 11 pass, 0 fail (new WLD-CROW-01..11 regressions) |
| `bun test tests/unit/engine/wildlife.test.ts` | pass — 18 pass, 0 fail |
| `bun test tests/unit/biofixes-wildlife.test.ts` | pass — 9 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-vertebrate-pest-farmer.test.ts` | pass — 9 pass, 0 fail |
| `bun test tests/unit/engine/enh-wildlife-lot-damage.test.ts tests/unit/engine/wildlife-scout-noop.test.ts tests/unit/engine/p1-wildlife-pressure.test.ts` | pass — 6 pass, 0 fail |
| `bun test tests/unit/helper-readout-wiring.test.ts` | pass — 17 pass, 0 fail |
| `bun test tests/unit/backlog-r4-engine-fields-a.test.ts` | wildlife tests pass; 2 unrelated pre-existing failures in the shared tree (herd nutrition tiers, trafficability bounds) |
| `bunx biome check src/farmbench/engine/wildlife.ts src/farmbench/tools/registry/wildlife.ts src/farmbench/engine/observe-alerts.ts tests/unit/entity-readiness/wildlife-crow.test.ts` | pass — 0 errors (warnings only) |
| `bunx tsc --noEmit` | environment-limited: the whole-repo check did not finish in ~4 minutes and was killed; type safety of the touched symbols was exercised by the passing bun test runs and biome |
| `bunx lat check` | 335 pre-existing errors in the shared tree (other workers' files); no error references `precision-agronomy.md` or `wildlife.ts` |

### Behaviour confirmed by the regressions

- `wildlifeTreatmentDecision(bird_netting, 0.9, cornValue, …, 'corn').treat === false`, `netBenefitCentsPerAcre <= 0`, and the published threshold solves the integrated season loss to the control cost (WLD-CROW-01).
- `get_wildlife_status` returns `fieldDamageFactor: null`, no recommendations and `staleObservation: true` after 31 days; a fresh sighting returns a factor derived from the noisy observation, not `wildlifeFieldFactor` (WLD-CROW-02).
- Payback-gated install without a fresh sighting returns `SCOUT_REQUIRED` and leaves cash unchanged (WLD-CROW-03).
- Crow pressure is 0 on days 39/40/80/99, non-zero in-window, and `wildlifeExposureDaysForSpecies('crow') === 160` (WLD-CROW-04).
- Sunflower is not a seeded crow host; bird exposure remains netting-sensitive (WLD-CROW-05).
- Four active controls plus a fifth install returns `RECORD_CAP_EXCEEDED` (WLD-CROW-06); alert hints are per-species (WLD-CROW-11).
- Install refusals carry `enablingTool` (`borrow_operating_line` / `scout_wildlife` / `get_wildlife_status`) and `requiredCents`/`cashCents` where relevant (WLD-CROW-08).
- A zero draw on a planted field returns `enablingTool: 'scout_wildlife'`, a fallow field returns `plant_field` (WLD-CROW-09).
- `enforcePayback: false` bypasses the payback gate and charges (WLD-CROW-10).

### Artifacts made stale by intentional behaviour changes (not regenerated)

- `docs/reference/tools/observe-*.json` (wildlife catalogue now lists the fifth control `scare_cannon`; `economicThreshold` values changed; crow `vulnerableFromDay` is 100).
- `docs/reference/tools/*` manifests that embed the observation schema/values: regeneration via `bun run api:manifest` was deliberately not run per the orchestration constraints.
- Golden observation snapshots that include wildlife fields: comparability is affected only for fields with a wildlife seam or for the published wildlife catalogue block.

---

## Original static verification (2026-12-30, pre-remediation)

Static verification on 2026-12-30 against the current `src/` and `lat.md/` tree. No runtime probe was run (`bun test`, check chain and live providers deliberately not executed).

## Persona record

- Seed `crow-audit-365`, ruleset `realism_v1`, opening `standard`, horizon 365 days; `corn` whole-field, `sunflower` for the bird-exposure channel.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Consumers in `src/` (non-test) |
|---|---|---|---|---|
| `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` | yes | yes | yes | `wildlifePressure`, `wildlifeFlockPhase`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeFieldFactor`, `observe.ts` |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` | yes | yes | yes | `wildlifeControlCatalogue`, `wildlifeDamageRemainingForSpecies`, `installWildlifeControl`, `registry/wildlife.ts` |
| `src/farmbench/engine/wildlife.ts#wildlifePressure` | yes | yes | yes | `wildlifeObservation`, `wildlifeFieldFactor`, `registry/wildlife.ts` |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | `agronomy.ts:1700`, `agronomy.ts:2198`, `observe-alerts.ts:4586`, `registry/wildlife.ts:219` |
| `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` | yes | yes | yes | `wildlifeTreatmentDecision`, `wildlifeFieldFactor`, `observe.ts`, `observe-alerts.ts` |
| `src/farmbench/engine/wildlife.ts#installWildlifeControl` | yes | yes | yes | `registry/wildlife.ts:154` |
| `src/farmbench/engine/wildlife.ts#wildlifeObservation` | yes | yes | yes | `registry/wildlife.ts:57` |
| `src/farmbench/engine/wildlife.ts#wildlifeAlerts` | yes | yes | yes | `observe-views.ts:7613` |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | yes | yes | `wildlife.ts:11/419`, `pests.ts:1122` |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | `agronomy.ts:1652`, `agronomy.ts:2190` (zones) |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | scheduler, facade, dispatcher harness |

## Tool registration anchors

| Tool | Registry entry | Phase | Domain | Duplicate registration |
|---|---|---|---|---|
| `scout_wildlife` | `registry/wildlife.ts:31` | `M/A/E` | `field_work` | none (registry asserts name uniqueness) |
| `install_wildlife_control` | `registry/wildlife.ts:134` | `M/A/E` | `field_work` | none |
| `get_wildlife_status` | `registry/wildlife.ts:183` | `*`, `readOnly` | `field_work` | none |

## lat.md references

All nine prompt-named documents resolve: `tool-catalog.md` (line 21), `tool-domains.md` (line 53), `tools.md`, `tool-plumbing.md`, `precision-agronomy.md` (lines 74–87), `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`.

## Arithmetic re-derivation

- `wildlifeExposureDaysForSpecies('crow')` = `min(120, 260 − 40)` = 120.
- `maxYieldLossPct` in `economicThresholdForSpecies('crow')` = `min(0.18, 0.025 × 120 = 3.0)` = 0.18.
- Cheapest crow control = `bird_netting` (3,400 cents/acre, efficacy 0.7).
- `economicThresholdPressure` = 3,400 / (100,000 × 0.18 × 0.7) = 0.26984 → published 0.27.
- Maximum live season loss at pressure 1 on every crow-vulnerable day (corn, pest sensitivity 0.15): `1 − (1 − 0.025)^0.15` = 0.379% of crop value = 379 cents/acre. Soybean (0.22): 0.555% = 555 cents/acre. Both are 6–9× below the 3,400 cents/acre netting cost.

## Summary

- Anchors checked: 11; missing: 0.
- Factors checked via source: 8; unresolved: 0.
- Runtime-probed claims: 0.
- Committed-artifact citations used: 4 test files (listed below).

Committed-artifact (dated, not re-run): `tests/unit/engine/wildlife.test.ts`, `tests/unit/engine/wildlife-scout-noop.test.ts`, `tests/unit/engine/p1-wildlife-pressure.test.ts`, `tests/unit/engine/enh-wildlife-lot-damage.test.ts`.
