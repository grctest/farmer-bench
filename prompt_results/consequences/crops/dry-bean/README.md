# Consequence audit — dry bean (`dry_bean`)

Scope: the `dry_bean` stand (plant May 15–Jun 20, optimum May 25–Jun 5; 1,100 GDD at 10/30 °C; `storage_sensitive`), the `sunflower` predecessor (shared Sclerotinia host group), the buyer outlets `spot_elevator`, `coop_contract` and `food_hub`, and the dynamic bin/dryer lot. Only `dry_bean` and its direct coupling paths are audited.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat seeds `2` and `3` for any runtime claim; no runtime was run) |
| Ruleset | `standard` as the prompt default. Source note: the current engine resolves the single ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); `standard` is recorded here as the requested identity, not as a second engine mode. |
| Opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730-day reasoning applied to rotation/pathogen and year-boundary claims |
| Realism variant | `realism_v1` for zone/weather seams (the only shipped mode) |
| Runtime probing | **None.** No probe was authorized; no tests, lint, typecheck, `lat check`, full checks or live providers were run. |

Opening facts used below: one 40-acre leased field `F-001` (loam), two opening zones and a 1 m grid (`src/farmbench/engine/scenario.ts#buildStartingState`), a 1,000-bu hopper bin, and no persisted dryer asset.

## Evidence classes

- **source-verified** — read from the current source symbol named in the finding.
- **committed-artifact** — a shipped catalog/data or committed document (e.g. `dry_bean.json`, `grain-handling.json`, `lat.md/`).
- **runtime-probed** — none in this audit; no runtime evidence exists here.
- **historical** — prior audit text only; never used as proof of current behavior.

Prior reports in this folder were treated as historical leads only. None of their claims was accepted without re-reading source.

## Overall verdict

**Partially functional.**

The dry-bean identity, planting timing, stand growth, harvest minting, moisture/grade settlement and the shared sale-price authority are wired end to end. The required failure matrix is not fully implemented: dry-bean-specific pod shatter is bypassed on the zoned (default opening) harvest path and is flat/capped on the whole-field path; the skipped-harvest rotation memory has no producer; the 35 °C drying ceiling is disclosed but never enforced and no public action can set a safe drying temperature; splits and foreign-material evidence cannot be produced; and a pounds/bushels unit seam splits the same crop into two incompatible lot regimes.

### Technical-support result

**Partially functional.** Planting (`plant_field`), growth (`createAgronomySystem`), harvest settlement (`applyHarvestCompletion`), Night storage settlement (`createMarketSystem`), and sale pricing (`settledLotPriceCents` → `buildSettlementTicket`) all have live callers. The following required chains are not supported: dry-bean shatter on the zoned path, unharvested-field memory, a safe (≤35 °C) dryer path, and splits/foreign-material refusal evidence.

### Economic result

**Partially functional.** A sound dry-bean crop can be harvested, valued and sold, and an uncontracted lot takes the published 0.8× spot/feed fallback. But the same crop is minted in `lb` on a whole-field path and in `bu` on the zoned path (`plantZone` defaults `yieldUnit` to `'bu'` while the catalog yield is `lb/ac`). On the zoned path every per-bushel charge and premium is applied to a count inflated by the 60 lb/bu test weight; on the lb path the lot cannot be binned, dried, hauled, coop-delivered or elevator-settled at all. That is a real economic defect, not a presentation issue, and it is the highest-severity finding (F1, Critical).

## Coverage caveats

- No runtime probe is authorized, so every behavioral statement is source-derived; a source-derived calculation can prove an impossibility but cannot prove a dispatcher path succeeds.
- `lat.md` was read directly for the dry-bean-relevant pages (`crops`, `crop-operations`, `tool-catalog`, `tool-plumbing`, `tools`, `tool-domains`, `scheduler`, `marketing-channels`, `events-markets`, `weather`, `engine-support`, `precision-agronomy`, `compliance-trade`, `scoring`, `invariants`, `state-model`, `finance-night`, `finance`, `architecture`, `simulation`, `design-decisions`, `glossary`, `provenance-integrity`, `persistence`, `catalog`, `agent-memory`, `land-water`, `machinery-labor`) and searched for dry-bean terms elsewhere; long pages were read through the sections that bear on dry bean, and the large UI pages (`web-client`, `operator-dashboard`) were not read line-by-line because they carry no dry-bean settlement authority.
- Dynamic field, lot, bin and work-order ids are always taken from persisted state; no id is invented here.
- All amounts are source-derived illustrations, not runtime measurements.
