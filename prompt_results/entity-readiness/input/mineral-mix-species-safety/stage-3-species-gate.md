# Stage 3 — Species gate

## Scope

Cattle mineral on sheep is assessed against the published copper limit, not silently accepted.

## Verdict

Source-verified **Effective**; runtime not re-probed.

The species gate is live and state-derived. Two independent paths enforce it: the `feed` action refuses a copper cross-use unless the caller explicitly opts in with `allowHazard: true`, and the `minerals` action never accepts a caller assertion — it always runs `assessCopperPoisoning` against the herd's normalized species and the catalog composition, committing a dose-based poisoning outcome for sheep and a clean outcome for cattle and for `sheep-mineral`.

## Evidence matrix

| # | Claim | Source | Evidence class | Result |
|---|---|---|---|---|
| 3.1 | `manage_livestock action=feed` refuses cattle mineral on sheep by default | `src/farmbench/tools/livestock/registry-livestock.ts:739-757` (`FEED_HAZARD_REFUSED`, `enablingTool: manage_livestock action=manage_feed_safety`) | source-verified | present |
| 3.2 | The refusal is `PRECONDITION_FAILED` and non-destructive (state unchanged) | returns `{ state, code: 'PRECONDITION_FAILED' }` before any mutation (`registry-livestock.ts:740-756`) | source-verified | present |
| 3.3 | `assessFeedHazard` is catalog-backed | `src/farmbench/engine/livestock-ration.ts#feedHazardFromCatalog` (351) reads `FEED_COMPOSITION_CATALOG`, not a caller label | source-verified | present |
| 3.4 | Species is normalized before the gate | `src/farmbench/engine/calibrated-livestock.ts#normalizeLivestockSpeciesId` (167) used by `copperSpeciesTolerance` (`livestock-nutrition.ts:125`) | source-verified | present |
| 3.5 | Only sheep are copper-sensitive; cattle feeding is clean | `copperSpeciesTolerance` (125): `sensitive` only for `sheep`; cattle `toxicMgPerHead: null` | source-verified | present |
| 3.6 | `sheep-mineral` is clean for sheep and does not poison | `copperMgPerKg: 0` and `speciesScope: ['sheep']` → `assessCopperPoisoning` returns the clean object (`livestock-nutrition.ts:580-588`) | source-verified | present |
| 3.7 | The tox dose is dose-based, not a flat penalty | `assessCopperPoisoning` (558): `doseMgPerHead = quantityKg * copperMgPerKg / head`, severity `dose / COPPER_TOXIC_MG_PER_HEAD` (85) | source-verified | present |
| 3.8 | Caller cannot fake species or dose | `assessCopperPoisoning` takes `speciesId` from the herd state and `head` from the herd state in every live caller (`mineralsFollowup` 774-779, `registry-livestock.ts:752-757`, `w3-read-tools.ts:574-579`) | source-verified | present |
| 3.9 | Species-gate tests pin both directions | `tests/unit/engine/copper-herd-projection.test.ts:78-100`; `tests/unit/engine/chunk-t6-copper.test.ts:132-162, 200-252` | committed-artifact | pass on record |

## Complete trace

| Leg | Value |
|---|---|
| Public tool | `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts:133-160`, order 81): `action=feed` and `action=minerals` |
| Handler (feed) | `feedLivestock` → `assessFeedHazard` → `FEED_HAZARD_REFUSED` unless `allowHazard` (`registry-livestock.ts:739-757`) |
| Handler (minerals) | `mineralsFollowup` (`registry-livestock-followups.ts:692`) → `assessCopperPoisoning` (774) |
| Mutation | feed path: refusal leaves state unchanged; opt-in poisons at `applyCopperPoisoning` (772). minerals path: poisons at `applyCopperPoisoning` (778-782) or cleans via `supplementMinerals` (751) |
| Night caller | `advanceHerdForTick` → `applyNightlyCopperDose` (`src/farmbench/engine/livestock-tick.ts:1968`) reads the persisted feed lot and sheep species |
| Observation | `herd.mineral.copper.sensitive/toxicMgPerHead/severityPct` (`observe-alerts.ts:5332-5370`), `assess_copper_risk` (`w3-read-tools.ts:545`), `COPPER_RISK` alert (`observe.ts:4990-5020`) |
| Ledger effect | None on refusal; poisoning books the vet bill on the accepting paths (stage 4) |
| Exact symbols | `registry-livestock.ts#feed` branch (739), `registry-livestock-followups.ts#mineralsFollowup` (692), `livestock-ration.ts#feedHazardFromCatalog` (351), `livestock-nutrition.ts#copperSpeciesTolerance` (125), `#assessCopperPoisoning` (558) |
| Evidence class | source-verified; committed-artifact; runtime not re-probed |

## Notes

- The `feed` action's default gait is refusal with an enabling path, while `minerals` commits the poisoning (with a `COPPER_TOXICITY` outcome tag, not a refusal code). Both are "assessed against the published limit"; neither silently accepts.
- The published toxic dose is `COPPER_TOXIC_MG_PER_HEAD = 50` (`livestock-nutrition.ts:85`). Source arithmetic: 4 kg of `mineral-mix` on 10 sheep = `4 × 160 / 10 = 64 mg/head` → severity 1.
- Stage-3 gate status: **Effective** (source-complete); with the 28-day withdrawal this is the core of the audit.
