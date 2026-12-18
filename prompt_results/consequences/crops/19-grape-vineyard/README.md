# Consequence audit — grape vineyard block (`19-` prefix folder)

Audit target: what follows neglected, delayed, mistimed or unfinished care of one `grape` perennial block labelled **Vineyard**. Report folder: `prompt_results/consequences/crops/19-grape-vineyard/` (this folder — the `19-` prefix is required; the older `prompt_results/consequences/crops/grape-vineyard/` folder is a historical lead only).

## Scope

- The audited block is `PERENNIAL_PROFILES.grape` (`src/farmbench/engine/perennial-blocks.ts:130-145`), label `Vineyard`, chill 700 h, dormancy days 345–60 (wrap), thin days 110–170, bearing at age 3, `biennialStrength 0.07`, `targetCropLoadPct 70`, 2,200,000¢/acre establishment, 28,000¢/acre prune, 26,000¢/acre thin, 8,000 lb/acre at 80¢/lb. These are **source-verified** profile facts, not invented values.
- A vineyard id is an engine `PERENNIAL_PROFILES` block id. It is **absent from `CROP_IDS`** (`src/farmbench/catalog/schemas.ts:44-62`) and from `FLOWER_CROP_IDS` (line 69). `isCatalogCropId` (lines 92-94) is a pure membership test; `isPerennialCropId` (`perennial-blocks.ts:264-266`) is the block-side guard. No annual crop id, `plant_crop` path or catalog quote is attributed to grape.
- Dynamic ids: field id from `state.fields[]`, NAV structure id `PERENNIAL-<fieldId>` (`blockStructureId`, lines 274-276), fruit lot id `FRUIT-<fieldId>-<year>` (`harvestBlock:1000`). All come from state; none is hard-coded to a fabricated value.
- Coupling paths only (not audited as entities): parcels, owner hours/labour, bins/inventory, lien holders and successor field use. No wine/crush enterprise exists; the only outlet is the block-level fruit lot at its recorded book value.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (primary); seeds `2` and `3` considered for noise-only variation. `perennialBlockFactor` uses `uniform(seed, 'agronomy.yield_noise', clock.day, phase, 0)` with `rngPhaseCoordinate(yearIndex,'night','perennial',field.id)` (`perennial-blocks.ts:1506-1513`; `rng.ts:99-123`). |
| Ruleset | `realism_v1` (sole engine ruleset, `run-config.ts:233`); prompt's `standard` is the default selection label. |
| Opening scenario | `standard` canonical opening: field `F-001`, 40 acres, cash 10,000,000¢ plus 5,000,000¢ operating line (`scenario.ts:82-83,708-710`; `catalog/data/run-modes/modes.json`). |
| Observability / livestock detail | `full` / `herd` (prompt defaults; neither changes perennial settlement rules). |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist`. |
| Horizon | 365 days default; 730 days for multi-year checks as the prompt directs — **insufficient for grape bearing**, which needs year 2 (day 731+, i.e. a ~1,095-day run). `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(365/365) = 1` (`perennial-blocks.ts:110`). |
| Realism variant | `realism_v1` used for weather/frost seams. |
| Runtime probing | **None re-probed.** No fixed-seed public-dispatcher probe was authorized; no tests, lint, typecheck, `lat check`, full checks or live providers were run. All arithmetic is source-derived, not measured. |

Evidence classes: **source-verified** (current `src/farmbench/**`), **committed-artifact** (current `lat.md/**`, root `README.md`, `CHANGELOG.md`), **runtime-probed** (none), **historical** (prior `prompt_results/**`, leads only).

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** Establishment, the NAV structure, paid windowed prune/thin, the three-year bearing gate, grade→lot value, instant-sale settlement, refused-grade quarantine, paid disposal, removal at resale basis, owner-hour charging, wrap-aware once-per-season/once-per-year guards and prune/thin/frost/disease/harvest alerts are implemented and internally consistent in current source. Material gaps remain: the block structure has no repair path; the block-aware frost harvest gate has no caller; disease pressure has no live writer and no in-season spread; the skipped-year writer has no caller; skipping thin is consequence-free while crop load starts at target; advisory yield records can evict real harvest history; refused lots carry positive NAV; the lien guard covers sale but not donation or disposal; establishment is unaffordable at the canonical opening; the block's `nextTool` can name an out-of-window tool.
- **Economic result: Not functional inside the 365-day scored horizon.** A new grape block bears at age 3 (year 2, day 731+), so neither 365 nor 730 days can produce a grape fruit lot. At the canonical opening, 40 acres × 2,200,000¢/acre (open_center cost factor 1.0) = 88,000,000¢ against 10,000,000¢ cash + 5,000,000¢ line; even `spur_pruned` (0.92) costs 80,960,000¢. All difficulty tiers cap starting capital at 10,000,000¢. The payback disclosures (`get_perennial_profiles.noMonetizationPath`, `get_perennial_status.paybackBeyondHorizon`, `perennialBlockView.bearsWithinHorizon`) honestly report this; it is a disclosed, non-exploitable capital sink, not a hidden promise.

## Per-entity coverage (all eight dimensions per row)

`Pass` = implemented and consequential in source; `Partial` = implemented with a named gap; `Fail` = no consequence reachable in a canonical run.

| Entity / id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Profile `grape` | Pass (block-only id; not in `CROP_IDS`) | Partial (`chillHours` 700 unconsumed) | Partial (`ROTATION_PATHOGEN_HOST_GROUPS.grape = orchard_replant`) | Pass (immutable profile table) | Pass (`get_perennial_profiles`, `get_perennial_status`) | n/a | Partial (provisional hardiness −2 °C disclosed) | Pass (no settlement of its own) |
| Block `PERENNIAL-<fieldId>` | Pass (ledger + structure + block written once) | Pass (0.5 condition/month wear; storm/fire) | Pass (NAV `structures` bucket; `equipment` ledger) | Pass (block + structure survive rollover) | Pass (`perennialBlockView`, alerts) | Fail (no `repair_structure` path) | Partial (salvage at worn resale only) | Partial (stranded `equipment` residual) |
| Care `prune`/`thin` | Pass (ledger + care stamps) | Pass (×0.85 unpruned; overload term) | Pass (owner-hour cap; factor at harvest) | Pass (season/year stamps) | Partial (`nextTool` can be out of window) | Pass (paid prune clears frost injury) | Pass | Pass (once per season/year; labor/cash) |
| Harvest `grape` | Pass (inventory lot + yield record) | Pass (0.6–1.2 clamp; biennial) | Pass (lot → sale → cash; history → successor) | Pass (history ≤4; field harvest mark) | Pass (harvest alert after day 170) | Partial (no live frost override gate) | Partial (`sample` lot still valued in NAV) | Pass (once per year; duplicate-lot guard) |
| Fruit lot `FRUIT-<fieldId>-<year>` | Pass (minted at harvest) | Partial (no cold-chain/holding seam) | Pass (sale consumes lot; cash) | Pass (lot persists until sold/disposed/donated) | Pass (status + rejection codes) | Pass (`disposePerennialFruitLot` 2,500¢) | Partial (lien on sale only; grade refusal) | Pass (book-value sale; no double sale) |

## Coverage caveats

- No row is marked complete without explicit verdicts for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.
- `lat.md/` was surveyed across its top-level non-test files; the three implementation-map documents (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`) plus the perennial/finance/scoring/invariant domain docs were read for anchors. UI documents were consulted where they mention perennial/vineyard surfaces; UI projection is not a settlement path.
- No runtime probe was authorized: no dispatcher success, hash or seed-2/3 execution is claimed. Arithmetic is source-derived (integer cents), not measured.
- The prompt's 730-day multi-year advice is insufficient for grape bearing; the matrix uses year-2 (day 731+) evidence and labels it source-derived.
- Affordability uses the canonical 40-acre `F-001`; a smaller field would change arithmetic but no opening or public tool creates one. No catalog id or plant path is attributed to grape.
- Every old finding in `prompt_results/consequences/crops/grape-vineyard/findings-and-fixes.md` was re-derived; see the "Resolved since prior audit" subsection of `findings-and-fixes.md`.
