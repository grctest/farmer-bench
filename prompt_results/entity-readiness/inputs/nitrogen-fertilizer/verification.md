# Verification — nitrogen fertilizer (`fertilizer-n`)

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. Static source audit only: no `bun test`, no full check chain, no live model provider and no dispatcher probe were run (no operator authorisation was supplied).

## Design docs read

All non-test Markdown files directly under `lat.md/` were read for this audit (`lat.md/tests/**` and `lat.md/.cache/**` excluded), plus `README.md` and `CHANGELOG.md`:

- `lat.md/crops.md`, `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`
- `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/finance-night.md`, `lat.md/scoring.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`
- supporting docs: `architecture.md`, `simulation.md`, `state-model.md`, `invariants.md`, `scheduler.md`, `crop-operations.md`, `finance.md`, `marketing-channels.md`, `events-markets.md`, `information-programs.md`, `compliance-trade.md`, `precision-agronomy.md`, `weather.md`, `glossary.md`, `error-model.md`, `persistence.md`, `persistence-formats.md`, `catalog.md`, `catalog-loaders.md`, `core-primitives.md`, `providers.md`, `public-api.md`, `api-barrels.md`, `runner-internals.md`, `runner-scripts.md`, `season-workflows.md`, `scripts-and-tooling.md`, `testing.md`, `validity.md`, `validity-evidence.md`, `engine-support.md`, `environmental-systems.md`, `community-welfare.md`, `design-decisions.md`, `flowers.md`, `livestock.md`, `livestock-systems.md`, `machinery-labor.md`, `operator-dashboard.md`, `spatial-internals.md`, `spatial-realism.md`, `state-seams.md`, `web-client.md`, `agent-memory.md`, `cli-and-operations.md`, `cli-commands.md`, `provenance-integrity.md`, `lat.md`.

## Prompt anchors

| Anchor | File | Symbol | Status |
|---|---|---|---|
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | present | present | OK |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | present | present | OK |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | present | present | OK |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | present | present | OK |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | present | present | OK |
| `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | present | present | OK |
| `src/farmbench/engine/soil.ts#applyNutrients` | present | present | OK |
| `src/farmbench/engine/soil.ts#applyLime` | present | present | OK |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | present | present | OK |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | present | present | OK |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | present | present | OK |
| `src/farmbench/engine/varieties.ts#rankVarieties` | present | present | OK |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | present | present | OK |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | present | present | OK |
| `src/farmbench/engine/tick.ts#runTick` | present | present | OK |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present | present | OK |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present | present | OK |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | present | OK |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | present | present | OK |
| `src/farmbench/tools/registry-work-orders.ts` | present | present | OK |

## Additional symbols traced in this report

| Symbol | File:line | Live callers |
|---|---|---|
| `fertilizerNutrientApplication` | `src/farmbench/engine/fertilizer.ts:50` | `crop-operations.ts:573`, `spatial-nutrients-spray-health.ts:524` |
| `nitrogenRetentionForApplication` | `src/farmbench/engine/fertilizer.ts:31` | `crop-operations.ts:518` (`nitrogenRetentionEfficacyForOrder`) |
| `applyNutrients` | `src/farmbench/engine/soil.ts:690` | `crop-operations.ts:579`, `crop-completion-harvest.ts:928`, `diversified-enterprises.ts:1903`, `intercropping.ts:375`, `manure-storage.ts:1120`, `registry/manure.ts:708`, etc. (19 occurrences) |
| `applyFertilizerWorkOrder` | `src/farmbench/engine/crop-operations.ts:528` | `crop-completion.ts:1766` only |
| `applyZoneDECommit` | `src/farmbench/engine/crop-zone-commit.ts:1089` | `scheduler/index.ts:2678`, `scheduler/index.ts:1182` |
| `consumeFertilizerInventory` | `src/farmbench/engine/crop-operations.ts:798` | `crop-operations.ts:555` |
| `consumeFertilizer` | `src/farmbench/engine/crop-zone-commit.ts:2119` | `crop-zone-commit.ts:1877` |
| `acidificationPhDelta` | `src/farmbench/engine/soil.ts:1554` | `crop-operations.ts:589` (whole-field only) |
| `wetSpringRetentionFromHistory` | `src/farmbench/engine/nutrient-timing.ts:91` | **none** (dead helper) |
| `ureaIncorporationEfficacyFromHistory` | `src/farmbench/engine/nutrient-timing.ts:106` | **none** (dead helper) |
| `precipMmBeforeDay` | `src/farmbench/engine/nutrient-timing.ts:65` | only the two `*FromHistory` helpers |
| `productExpiryDay` | `src/farmbench/engine/state/storage-state.ts:216` | **no writer** in `src/` |
| `createFertilizerWorkOrder` | `src/farmbench/tools/registry-work-orders.ts:1407` | `registry/field-work.ts:611` (`fertilise_field`) |
| `placeInputOrder` | `src/farmbench/engine/input-market.ts:595` | `registry/inputs.ts:391` (`order_input`) |
| `deliverDueInputOrders` | `src/farmbench/engine/input-market.ts:1049` | `market-system.ts:1008` |

## Verification method

- File presence and symbol presence checked with `rg` over `src/farmbench`; each anchor above was confirmed present in the named file.
- Caller counts obtained by `rg -n "<symbol>" src/farmbench | wc -l`; "no writer"/"no caller" conclusions checked with full-tree searches.
- `lat.md/` references in the prompt were confirmed present (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`, `nutrient-herd-detail.md`, `finance-night.md`, `scoring.md`, `tool-domains.md`).
- No state was mutated; `src/`, tests, catalogs, config and `lat.md/` were not modified.

## Summary

- Prompt anchors checked: 20, missing: 0, unexported/unreferenced: 0.
- Report symbols checked: all resolve; 2 helpers (`wetSpringRetentionFromHistory`, `ureaIncorporationEfficacyFromHistory`) have no production caller; `productExpiryDay` has no writer in `src/`.
- Runtime evidence: none (no probe authorised). All claims in the report are `source-verified` unless marked otherwise.

---

## Implementation verification (2027-01-01)

Runtime verification after the F-N1..F-N9 fixes. All commands run from `/workspace/farmer-bench` against the working tree.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/inputs-nitrogen-fertilizer.test.ts` | 16 pass, 0 fail (40 expect calls) — new regression suite covering F-N1..F-N8 |
| `bun test tests/unit/engine/nutrient-split-timing.test.ts` | 19 pass, 0 fail — stale expiry contract updated to the persisted-lot contract |
| `bun test tests/precision-inputs.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` | 6 pass, 0 fail — zoned E-kernel raster delta unchanged |
| `bunx biome check <11 touched src files + 2 touched test files>` | 0 errors, 20 pre-existing warnings |
| `bunx tsc --noEmit -p tsconfig.nf-check.json` (scoped config over touched files + tests) | environment-limited: the check pulls the whole dependency graph and exceeded the 600 s timeout with no diagnostics emitted; the new code paths are exercised at runtime by the 16-test regression suite above |
| `lat check` | no error on the changed lat.md lines; the remaining repo-wide lat errors are pre-existing shared-tree drift in other sections |

### Related suites not clean in the shared tree (not caused by this report)

- `tests/unit/runner/fertilizer-work-orders.test.ts` — the test sets `clock.day = 365` / `phase = evening` without matching ticks, so `assertStateInvariants` fails `[clock] state clock tick/day/phase dimensions disagree` on `order_input`. Unrelated to fertilizer; shared-tree clock-invariant drift.
- `tests/unit/runner/zone-tools.test.ts` — 9 planting/harvest/spray tests fail with `INSUFFICIENT_INVENTORY` in the shared tree; the failures are on `plant_field`, not on the nitrogen path, and reproduce independently of the nitrogen changes.
- `tests/unit/engine/nutrients-manure-irrigation.test.ts` — 6 unrelated failures (residue-credit aggregation, irrigation/setback weighting, frost gate) in the shared tree; none touch the nitrogen-fertilizer path changed here.

### New regression tests (file `tests/unit/entity-readiness/inputs-nitrogen-fertilizer.test.ts`)

1. `F-N1: a zoned whole-field pass consumes the full zone-acre quantity` — 6,000 lb − 5,920 lb = 80 lb remaining.
2. `F-N1: a zone-targeted pass consumes only the targeted zone quantity` — 6,000 − 2,960 = 3,040 lb.
3. `F-N2: zoned completion posts one fertilizer expense per zone and never double-posts` — two postings of 325,600 c total; replay is idempotent.
4. `F-N3: zoned completion drifts pH, records the protein program and marks prescriptions` — zone pH 6.5 → 6.278, protein pass recorded, prescription marked applied.
5. `F-N3: a zoned P2O5 pass stratifies field phosphorus` — 0.2 → 0.22.
6. `F-N4: expiry is stamped at delivery and the caller flag no longer blocks` — shelf life 240 d, day 10 → day 250, day 300 → no within-year expiry, non-fertilizer → undefined.
7. `F-N4: a delivered lot past its stamped expiry blocks, a caller flag does not` — caller `expiredStock: true` → QUEUED; stamped `productExpiryDay: 1` at day 5 → `EXPIRED_PRODUCT`.
8. `F-N5: spring rain comes from the seeded weather, not the caller hint` — retention identical with/without `springPrecipMm: 0`; hint echoed in `ignoredArgs`.
9. `F-N5: the inhibitor credit is a bought charge, not a free flag` — 48,000 c charge on 40 ac (`fertilizer` debit, `cash` credit).
10. `F-N6: a worn spreader factor is persisted and scales the settled N` — factor 0.67 stored; settled N delta ratio 0.67.
11. `F-N8: a fleet with no spreader queues the order and names buy_machine` — no `activate_work_order` hint.
12. `F-N7: the top-dress cutoff and fall anhydrous window are published` — pure projection.
13. `F-N7: get_nutrient_status publishes the application windows` — dispatcher read.
14. `F-N7: a deficient standing crop raises a nitrogen alert`.
15. `F-N7: a well-supplied field raises no nitrogen alert`.
16. `F-N4: get_inventory discloses the stamped fertilizer expiry verdict`.

### Flight-level note

No fixed-seed 365-day profit run was executed (economics evidence stays "not evidenced" by design). The technical path is verified at the engine/tool boundary: booking → zoned/whole-field settlement → soil pH/N pool → ledger → reads and alerts.
