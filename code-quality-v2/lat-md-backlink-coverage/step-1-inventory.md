# Step 1 — Inventory (prompt §3.1)

List exported functions, classes, constants, and types across `src/farmbench/` and note which carry a `// @lat:` backlink.

## Method

Read-only Node scanner (`/tmp/opencode/lat-audit/coverage.cjs`) walked `src/farmbench/**/*.ts` and matched top-level declarations of the form `export (const|let|var|function|class|type|interface|enum) <Name>`. A declaration was counted as "backlinked" when an `@lat:` comment appeared in the 10 lines immediately above it (module-level comments are the prevailing convention; see `AGENTS.md`/`lat.md/lat.md:5`). A second pass counted files with **no** `@lat:` comment anywhere.

## Evidence / counts

| Metric | Value |
|---|---|
| Non-test `lat.md/` docs scanned | 61 |
| All wiki links in those docs | 2,791 |
| `src/...#symbol` links | 2,373 |
| Whole-file `src/...` links | 160 |
| `.ts` source files under `src/farmbench/` | 595 |
| Source files with zero `@lat:` comment | 53 |
| Zero-`@lat:` files that non-test docs link symbols into | **30** |

Command output (scanner summary):

```
=== EXPORT COUNTS ===
totalExports 6709 withBacklink 630 withoutBacklink 6079
=== TOTAL DOC-NAMED NO-BACKLINK === 54
```

`lat check` CLI, per the prompt's "record actual output": the cached CLI (v0.13.11) cannot complete in this environment — it aborts on `EIO: i/o error, lstat '/workspace/farmer-bench/lat.md/.cache'` (see [step-6-validation.md](step-6-validation.md)).

## Zero-backlink modules that prose links into (30)

`calibrated-livestock.ts` (16 links), `calibrated-finance.ts` (14), `calibrated-weather.ts` (12), `infrastructure-assets.ts` (6), `animal-enterprises.ts` (5), `owner-lifecycle.ts` (5), `parcel-transfers.ts` (5), `power-system.ts` (5), `tools/registry/grid.ts` (5), `variable-irrigation.ts` (3), `weather-compound-disasters.ts` (3), `bin-entry.ts` (2), `crew-morale.ts` (2), `crop-plan.ts` (2), `disaster-aid.ts` (2) ×2 (engine + tools), `observe-alerts.ts` (2), `system-seed.ts` (2), `tools/registry/disaster-aid.ts` (2), `automation-effects.ts` (1), `labour-ramp.ts` (1), `lease-shared.ts` (1), `livestock-constants.ts` (1), `sensor-irrigation.ts` (1), `spatial/io.ts` (1), `succession.ts` (1), `lifecycle-drivers-environmental.ts` (1), `tools/livestock/registry-livestock-bees-storage.ts` (1), `tools/registry/infrastructure.ts` (1), `validity/production-verifiers.ts` (1), `validity/publish-gate.ts` (1).

Full 53-file zero-backlink list includes also `agronomy-charges.ts`, `agronomy-field-weather.ts`, `agronomy-spray-efficacy.ts`, `apiary-booking-fee.ts`, `bees-winter-storage.ts`, `compliance-constants.ts`, `forage-constants.ts`, `fuel-pricing.ts`, `livestock-tick-helpers.ts`, `observe-views.ts`, `tools/registry/advanced-systems-negotiation.ts`, `tools/registry/field-work-advisory.ts`, `tools/registry/field-work-resistance.ts`, `tools/registry/info-common.ts`, `tools/registry/market-input-quote.ts`, `tools/registry/market-input-read.ts`, `tools/registry/market-sale-redirect.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/observability-variable-rate.ts`, `tools/registry/scheduler-verification.ts`, `tools/registry/structures.ts`, `tools/work-order-planning.ts`, `vaccine-efficacy.ts`.

## Section-4 anchor verification (current source)

All ten named anchors exist as declarations. Backlink ownership verified by reading context:

| Anchor | Declaration | Own `@lat:` comment |
|---|---|---|
| `facade.ts#createRun` | 93 | yes (89–91) |
| `facade.ts#endPhase` | 252 | yes (241) |
| `facade.ts#snapshot` | 331 | **NONE** — nearest comment at 310 documents `navSnapshot` (318) |
| `tick.ts#runTick` | 80 | yes (71–73) |
| `registry.ts#TOOL_REGISTRY` | 365 | yes (362–363) |
| `dispatcher.ts#invokeTool` | 798 | yes (795–796) |
| `scoring.ts#scoreFarmRun` | 718 | yes (707–710) |
| `orchestration.ts#orchestrateSeason` | 177 | **NONE** |
| `rng.ts#RNG_STREAMS` | 7 | yes (4–5) |
| `core/canonical.ts#canonicalHash` | 37 | yes (29–31) |

Plus the two other anchors named by the earlier audit:

| Anchor | Declaration | Own `@lat:` comment |
|---|---|---|
| `catalog/loader.ts#loadCatalogBundle` | 167 | **NONE** (nearest code at 163 is `clearCatalogCache`) |
| `providers/session.ts#runProviderDay` | 325 | **NONE** (JSDoc 320–324, no `@lat:`) |

## Link-target integrity

All 2,373 symbol links were checked against declarations in the named file. An initial 14 "broken" candidates were manually re-verified and **all were false positives** of the regex heuristic:

- `runner/scenario-library.ts#STRESS_SCENARIO_PACKS` / `#ScenarioFamily` / `#SCENARIO_FAMILIES` → declared at lines 261 / 279 / 288.
- `scheduler/work-orders.ts#WorkOrderState` / `#createWorkOrder` / `#commitZone` / `#isOrderCoverageComplete` / `#WORK_ORDER_MASK_RUN_CAP` → declared at lines 258 / 373 / 1003 / 980 / 658.
- `spatial/kernels.ts#waterCellTick` / `#DEFAULT_SENSITIVITIES` → lines 68 / 306; `spatial/grid.ts#cellRngIndex` → 157.
- `scripts/check-new-system.ts` and `scripts/check-security.ts` → both files exist (EIO on one `lstat` caused the false flag).

Consequence: the prior audit's F-01 (six stale link targets) is **fixed**; `weather.md:29`, `machinery-labor.md:29` and `tool-domains.md:47` now point at modules that own the symbols. No new broken symbol target was found.
