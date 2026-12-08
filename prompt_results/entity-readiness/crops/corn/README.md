# Corn (`corn`, "Corn (field)") - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/crops-01-corn.md`
- Entity: the single annual field-corn crop `corn` (plus its early-maturity variant `corn_early` and the `ip_corn` specialty programme where they directly serve corn)
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run (no operator authorisation).
- Fixed frame recorded: ruleset `realism_v1` (`src/farmbench/engine/state/advanced-systems-state.ts:15`), 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts:543`, with 40-acre leased F-001 built at `:703-745` and 10,000,000 cents starting cash at `:83,678`). No seed was drawn because no run was executed; every numeric result below is arithmetic over catalog constants, not a simulation outcome.
- Evidence labels used: **source-verified** (read in current source), **committed-artifact** (checked-in data/catalog), **runtime-probed** (none), **historical** (prior audit text only).

## Overall verdict

**Partially functional.**

The shared corn loop is wired end to end in current source: corn resolves as a catalog crop, can be planted, grown, stressed, harvested, graded, dried, stored, sold, IP-contracted and disposed of, with settlement going through one engine quote. Two advertised mechanics are not fully wired or not consistently published (green-snap loss has no production caller; the engine and catalog variety registries disagree), and stage 13 (profit, invariants across a repeat season, economic viability) cannot be established without an authorised fixed-seed run.

### Technical-support result

Partially supported: stages 1-3 and 5-12 pass their source-verifiable gates; stage 4 is partial (one of its named bad-season factors is unwired); stage 13 is not verifiable. No harness fault was found in the traced paths, but no runtime path was executed.

### Economic result

**Not established.** No fixed-seed 365-day corn run was executed, so neither profitability nor loss is claimed. Catalog-only arithmetic (source-verified constants) shows why the question is open: at the 220 bu/ac ceiling and 460 c/bu spot reference a corn acre grosses at most 1,012.00 USD, against seed at 335.00 USD/ac (33,500 seeds x 1 c), N at 148 lb x 55 c = 81.40 USD/ac, and drying at roughly 6 c/bu/point from 20-28% to 15% (66.00-171.60 USD/ac at the ceiling for 5-13 points). The catalog margins are provisional (`provenance.economics: estimate/low` in `corn.json`), and the published reference-year baseline is a scripted, multi-enterprise artifact, not a corn-only result.

## Enhancement pass

- **Verdict:** Partially functional -> Partially functional (unchanged).
- **Counts:** 5 findings - 5 confirmed, 0 corrected, 0 invalidated, 0 new.
- Every finding was re-derived against current source; no runtime probe was authorised or performed.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog, discovery | Fully functional | none (Low notes on variety registries) | source-verified |
| 2 | Site and soil | Fully functional | none | source-verified |
| 3 | Nutrition | Fully functional | none (magnitudes provisional) | source-verified |
| 4 | Weather and climate | Partially functional | `greenSnapFactor` has no production caller | source-verified |
| 5 | Management practices | Fully functional | none | source-verified |
| 6 | Planting calendar | Fully functional | none (catalog optimum vs settlement tiers differ by design) | source-verified |
| 7 | Growth and monitoring | Fully functional | none | source-verified |
| 8 | Harvest timing | Fully functional | legacy `lodgingLossFactor` advisory only; live path is `lodgingStressFactor` | source-verified |
| 9 | Harvest execution and grading | Fully functional | none | source-verified |
| 10 | Sale economics by grade | Fully functional | none | source-verified |
| 11 | Storage, rot, spoilage-to-price | Fully functional | none (magnitudes provisional) | source-verified |
| 12 | Unsellable and failed output | Fully functional | none (corn is not a contract-discounted crop, so 0.8x fallback does not apply) | source-verified |
| 13 | Profit, invariants, repeatability | Not verifiable | Repeatable & economical gate unproven without a fixed-seed run | source-verified wiring only |

## Top findings

1. **CR-F01 Medium** - `greenSnapFactor` is defined but never called in production; vegetative corn green-snap loss never reaches yield. `src/farmbench/engine/timing-curves.ts:266`.
2. **CR-F02 Medium** - Two variety registries disagree: `corn_early_95rm` is a `corn_early` variety in the engine but a `corn` variety in the catalog, `corn_full_110rm` exists only in the catalog, and `get_crop_guide` lists only engine varieties although `plant_field` accepts both. `src/farmbench/engine/varieties.ts:30`, `src/farmbench/catalog/data/varieties/varieties.json`, `src/farmbench/tools/registry/observability.ts:1767`.
3. **CR-F03 Low** - The prompt treats `moistureDiscountCents` as a settlement input; it is preview-only, and cash dockage comes from elevator drying fee and scale shrink at sale. `src/farmbench/engine/harvest.ts:300`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts:508-552`.
4. **CR-F04 Low** - Realized corn test weight at full stand quality is 60 lb/bu from a 54-60 derivation around the catalog's 56, not the published 56. `src/farmbench/engine/crop-quality.ts:2733`.
5. **CR-F05 Low** - The catalog's 0.955 corn final-stand fraction is never applied to corn's realized stand or yield (only canola's is priced), so it is published but economically inert. `src/farmbench/engine/crop-completion.ts:1006-1010`, `src/farmbench/catalog/seed-populations.ts:253`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).

## Deliverables

- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-and-soil.md](stage-02-site-and-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-climate.md](stage-04-weather-climate.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage-spoilage.md](stage-11-storage-spoilage.md)
- [stage-12-unsellable-output.md](stage-12-unsellable-output.md)
- [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
