# 25 — Implementation Coverage Audit

**Purpose:** establish an implementation-evidence baseline for the canonical Central Iowa farm before expanding crop-, livestock-, and equipment-specific behavior. This audit connects the declared scope in [24-canonical-spec.md](24-canonical-spec.md), the reality requirements in [19-farming-realities-register.md](19-farming-realities-register.md), and the acceptance work in [18-programming-todo-plan.md](18-programming-todo-plan.md).

This is an internal audit of repository evidence, not an external domain review, a calibration sign-off, or a claim that the canonical farm is complete.

## 1. Scope and status terms

The audit uses Plan 24's bounded scope: 15 crop profile IDs (with `corn_early` a corn management variant and `cover_mix` a non-harvested cover), seven livestock species, bees, the canonical machinery and farm systems, and the Central Iowa setting. It does not expand the project to every agricultural region, crop, breed, or production system.

| Status | Meaning |
|---|---|
| **Accepted** | Plan 18 marks the acceptance complete and identifies passing test evidence. |
| **Partial** | Plan 18 explicitly records implementation or validation gaps. |
| **Catalog/spec only** | A catalog entry or design exists, but end-to-end implemented behavior is not established by acceptance evidence. |
| **Provisional** | Behavior or values exist, but source verification, calibration, or domain review is incomplete. |
| **Deferred/excluded** | Explicitly deferred or excluded in the design; not counted as a missing in-scope feature. |

Plan 19's `✔`, `＋`, `◇`, and `✖` symbols describe requirement/specification status. They do **not** mean that the mechanic is implemented, tested, or calibrated.

## 2. Scope-to-evidence baseline

| Domain | Declared scope and present evidence | Current implementation status | Remaining evidence / acceptance |
|---|---|---|---|
| Crops | Fifteen profiles are listed in [catalog/data/crops/README.md](../src/farmbench/catalog/data/crops/README.md). The optional scripted driver exercises early corn, soybeans, and layer care; the two-year crop rotation has dispatcher/direct state-hash parity coverage. | **Partial.** Profile presence is broader than executable crop-specific acceptance. Plan 18 M5-06 still requires per-crop golden phenology curves and typical-weather maturity; M5-13/M6-12 remains a limited driver. | Demonstrate crop-specific lifecycle and operation behavior across all 15 IDs; finish root/specialty crops, perennial/forage and rotation paths; calibrate yield, maturity, quality, and operations per crop. |
| Livestock | The animal catalog declares layer, broiler, beef cow-calf, feedlot, sheep, swine, and dairy cow. The [livestock engine](../src/farmbench/engine/livestock.ts) updates feed/water/health/product output and accumulates manure; provisional supported profiles now apply part of that manure to field N/P/K pools with retained records. | **Partial.** The current scripted driver includes layers, not a whole-farm livestock lifecycle. Catalog definitions do not establish species-specific reproduction, growth, housing, health, or marketing acceptance. Animal and manure parameters are low-confidence estimates. | Complete and test each species' life and production cycle; validate diet/feed compatibility, housing, water, health, reproduction, withdrawal, manure handling and application economics/regulations, and product markets. |
| Bees and pollination | Apiary definitions and engine/tool modules exist. Plan 18 M8-06 records pollination coupling, honey production/sales, colony management, and seasonal contracts. | **Partial.** M8-06 still lists calibration, honey grades, extraction labor, dry storage, repositioning, forage, buyer-standing, and lifecycle/event acceptance gaps. | Close the remaining M8-06 acceptance and test pollination, harvest, storage, sale, and colony survival as a connected lifecycle. |
| Machinery and facilities | [equipment.json](../src/farmbench/catalog/data/equipment.json) defines 29 machine/implement entries and a 10-machine starting fleet, including some potato and beet specialists. | **Partial.** A catalog is not a complete task-to-equipment workflow map. Parameters need source review; Plan 18 M7 lists remaining machinery, labor, acquisition, calibration, safety, and scheduling acceptance. | Map every in-scope task to compatible equipment/facilities, power, capacity, labor, time, fuel, safety constraints, and operating consequence. Test acquisition, maintenance, breakdown/repair, contractor availability, and task execution. |
| Weather, soil, nutrients, and crop stress | Deterministic systems and focused tests exist for weather, soil, crop nutrients, phenology, pests, and harvest. | **Partial.** Plan 18 M5 records open calibration and crop-specific behavior, including vernalisation/photoperiod, crop uptake/removal profiles, soil properties, pest/disease effects, and operation integration. | Link each crop's documented response to an implemented mechanic and a targeted test; calibrate against the sources and bands in Plan 19 §4. |
| Work scheduling and farm operations | Core work-order transitions and canonical tick ordering have accepted tests; the [scheduler README](../src/farmbench/engine/scheduler/README.md) records remaining queue-policy and role/certification work. | **Partial overall; core scheduler slices accepted.** A scheduler does not establish that all farming duties, equipment, and resources are represented. | Trace the Plan 14 farming-year checklist through tools, state changes, time/capacity, costs, consequences, and tests. Close queue fairness, role matching, and the remaining M7 operation paths. |
| Storage, markets, and finance | Engine/catalog modules exist for grain handling, storage, markets, contracts, insurance, finance, and related systems. | **Partial/provisional.** Plan 18 records open dryer/bin throughput, spoilage/quality, crop-specific grading and fees, elevator queues, and other commercial acceptance. Several current rates are provisional. | Complete task and sale chains for supported crops and animals; reconcile quantities and ledger effects; validate prices, costs, capacities, and failure cases. |
| Whole-farm lifecycle | The no-op driver and limited scripted crop/layer driver provide runnable regression paths. | **Not accepted as a whole-farm driver.** Plan 18 M8's crops+dairy+bees+events gate and M9 canonical lifecycle-driver validation remain. | Run a full canonical farm year with crop, animal, dairy, apiary, machinery, market, and event interactions; verify viable and stress outcomes over declared seed sets. |
| Calibration and review | Plan 19 specifies source classes and initial validation bands. Catalog data carries provenance fields. | **Provisional.** Source classes and target bands are not equivalent to verified values or reviewer sign-off. Plan 18 M13-10 requires external review of crop, livestock, finance, and machinery catalogs. | Record source/version, unit, confidence, applicable range, calibration test/result, deviation, and domain-review finding for each material parameter group. |
| Model evaluation and publication | Provider adapters, score records, archive commands, and leaderboard pieces exist. | **Partial and downstream.** The provider-backed season workflow, pilot, and Plan 23 V1–V9 validity evidence are not established as complete. | Do not begin a publishable model evaluation until the whole-farm and calibration gates pass; then complete M9/M10/M13 acceptance and publish validity evidence. |

## 3. Canonical item inventory

### Crops

All 15 canonical IDs have profile files, but per-ID behavior is not accepted merely because a file exists.

| Crop group | Canonical IDs | Current evidence and principal open work |
|---|---|---|
| Row crops and pollination-sensitive annuals | `corn`, `corn_early`, `soybean`, `sorghum`, `sunflower`, `canola`, `pumpkin`, `dry_bean` | Early corn and soybean are exercised by the limited rotation. Per-crop stage curves, stress/yield response, operation economics, pest/disease behavior, and calibrated harvest/quality remain to be demonstrated. |
| Small grains | `winter_wheat`, `oats`, `barley` | Profiles exist. Winter-wheat vernalisation and cross-year lifecycle, crop-specific maturity, and specialty sale/quality acceptance remain open. |
| Root crops | `potato`, `sugar_beet` | Profiles and specialist equipment records exist. Crop-specific establishment, harvest, quality, storage, and sale chains remain acceptance work. |
| Forage and cover | `alfalfa`, `cover_mix` | Profiles exist. Multi-cut forage/perennial lifecycle, species-specific nutrient/rotation effects, and connected forage operations remain open. |

### Livestock and bees

| Canonical entry | Catalog/engine evidence | Acceptance still required |
|---|---|---|
| `layer` | Profile exists; layers are included in the scripted farm-year slice. | Layer husbandry, lifecycle, product, and welfare calibration beyond the limited driver. |
| `broiler` | Profile exists. | Batch placement, growth, health, processing, housing, and market lifecycle. |
| `beef_cow_calf` | Profile exists. | Pasture/hay feeding, reproduction, calving, health, and calf/cull marketing lifecycle. |
| `feedlot` | Profile exists. | Feeding/gain, pen capacity, health, grading, manure, and processor lifecycle. |
| `sheep` | Profile exists. | Grazing, reproduction/lambing, health, wool/meat output, and sales lifecycle. |
| `swine` | Profile exists. | Breeding/farrowing, housing, feed, health, manure, and pork lifecycle. |
| `dairy_cow` | Profile exists; generic dairy output references exist in the engine. | Full Plan 24 §11 dairy acceptance: milking, cooling, TMR, reproduction/dry-off, milk quality/withdrawal, manure, labor, and pricing. |
| `bees` | Apiary profile and partial engine/tools exist. | Remaining M8-06 calibration, extraction/storage, marketing, placement, and annual lifecycle acceptance. |

### Equipment and workflows

The 29 machine/implement entries cover representative tractors, planters, sprayers, combines/headers, trucks, tillage, forage, crop-specialty, and other tools. The 10-entry starting fleet is not evidence that every canonical enterprise can perform all its duties. This audit has **not** yet verified every catalog entry against every operation or confirmed that livestock facilities/equipment are complete elsewhere in the catalog.

The task-level audit must use Plan 14 §6 and Plan 19's seven-layer inclusion rule. For each duty, record:

1. canonical reality/checklist ID and scope decision;
2. catalog profile and source/provenance;
3. state fields and mechanic;
4. agent-visible tool or observation;
5. required equipment, inputs, facilities, skills, time, and capacity;
6. cost, consequence, and scoring/ledger connection;
7. named tests and calibration evidence.

## 4. Phase 1 findings and next acceptance

1. **Canonical scope already exists.** Use Plan 24 and Plan 19; do not create a second requirements taxonomy or silently expand to global agriculture.
2. **Specification coverage is ahead of implementation evidence.** Plan 19 describes the intended realities, but its status symbols are specification markers. Plan 18's acceptance ledger remains authoritative for implementation status.
3. **Catalog presence is not behavior acceptance.** This is especially important for crop-specific behavior, the seven livestock species, apiary, and machinery.
4. **Calibration and external review are open.** Plan 19 §4 defines source classes/bands, but values still need verification and Plan 18 M13-10 review.
5. **The generated inventory has a second evidence-mapping slice, but audit coverage is still open.** [`19-realities-matrix.md`](19-realities-matrix.md) lists all Plan 19 IDs; [`19-reality-evidence.json`](19-reality-evidence.json) currently links 147 of 211 register rows to code/tests and records explicit gaps (47 active rows remain unmapped; 17 are deferred/excluded). `bun run realities:check` rejects stale output, unknown IDs, invalid statuses, and blank mapping cells. The remaining active rows are still unmapped, and explicit gaps are not accepted implementation evidence.
6. **Realism v1 scope is additive and opt-in.** Sub-field zones/grid/coverage, per-zone multi-crop lots, per-cell nutrients/spray, and cohort/per-head livestock are implemented behind `ruleset_id realism_v1` with `standard` bit-identical (see 27 and 18 `R-realism-v1`). This audit's scope-to-evidence tables still describe `standard`; realism evidence lives in `realism/bench/` + engine tests until mapped into the seven layers per item.

**Phase 1 exit gate:** map every in-scope item to the seven evidence layers above or an explicit, reviewed deferral/exclusion; assign catalog/source gaps to acceptance tasks; obtain and record external domain review before benchmark publication.

## 5. Source documents

- [Plan 14 — lifecycle roadmap and farming-year checklist](14-lifecycle-roadmap.md)
- [Plan 18 — implementation acceptance tracker](18-programming-todo-plan.md)
- [Plan 19 — farming realities, calibration sources, and audit method](19-farming-realities-register.md)
- [Plan 24 — canonical scope and engine behavior](24-canonical-spec.md)
- [Plan 23 — benchmark validity and evaluation protocol](23-benchmark-validity-and-evaluation-protocol.md)
