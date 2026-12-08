# Verification - soybean entity readiness

## Method

Source-first audit of the current tree at `/workspace/farmer-bench`, with no runtime probe. The audit prompt (`prompts/plan-prompt/crops-03-soybean.md`) was read in full, then every named symbol or concept was re-derived from current source with direct reads and grep (the `lat` CLI is not installed in this environment, so `lat search`/`lat check` were not used; `lat.md/` was read directly as design intent). Prompt citations were treated as untrusted: where a cited symbol was gone or had moved, the concept was searched under its new name before any "missing" claim was made.

**Recorded run context (not executed):** seed `farmbench`, ruleset `standard` (`buildStartingState` sets `configId: 'standard'`), opening scenario `buildStartingState(catalog)` with one 40-acre `F-001` field, horizon 365 days, four phases per day. No fixed-seed run was performed.

## What was read

Design intent:
- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/scheduler.md` in full; targeted reads/searches of `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`, and the rest of the non-test `lat.md/` set as needed.
- `README.md`/`CHANGELOG.md` were not needed to resolve any finding; no `plans/` or `deferred/` content was used.

Catalog (committed artifacts):
- `src/farmbench/catalog/data/crops/soybean.json` (full file), `grain-handling.json` (soybean profile), `products/seed.json` (`seed-soybean`), `products/fertilizer.json` (`fertilizer-n`), `products/manifest.json` (`coop_standard`), `markets/markets.json` (channels), `equipment.json` (starting fleet and crop scopes), `varieties/varieties.json` (soybean row), `realism/grading.json` (soil-class rules).

Source (authoritative):
- Catalog: `catalog/crops.ts`, `catalog/schemas.ts`, `catalog/loader.ts`, `catalog/seed-populations.ts`, `catalog/economics.ts`.
- Phenology and weather: `engine/phenology.ts`, `engine/weather.ts` (symbols), `engine/calibrated-weather.ts`, `engine/harvest-moisture.ts`, `engine/timing-curves.ts`, `engine/yield.ts`.
- Agronomy and soil: `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`, `engine/soil.ts`, `engine/soil-grading.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/nutrient-recommendations.ts`, `engine/fertilizer.ts`.
- Completion and harvest: `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/harvest.ts`, `engine/crop-valuation.ts`, `engine/crop-quality.ts`.
- Zones: `engine/crop-zones.ts`, `engine/crop-zone-commit.ts`, `engine/field-history.ts`, `engine/zone-fanout.ts`, `engine/scheduler/index.ts` (zone commit and whole-field settlement branches).
- Storage and markets: `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/market-system.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/elevator.ts`, `engine/input-market.ts`, `engine/bin-entry.ts`, `engine/scenario.ts`.
- Pollination, pests, tillage: `engine/bees.ts`, `engine/pests.ts`, `engine/tillage-policy.ts`, `engine/crop-interventions.ts`.
- Tools: `tools/registry.ts`, `tools/registry/field-work.ts`, `tools/registry/observability.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/markets.ts`, `tools/registry/community.ts`, `tools/registry/market-channels.ts`, `tools/registry/storage.ts`, `tools/registry/logistics.ts`, `tools/registry/scheduler.ts`, `tools/work-order-planning.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-harvest.ts`, `tools/input-schema-fallbacks.ts` (+ JSON key table).
- Settlement, invariants, scoring: `engine/tick.ts`, `engine/ledger.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`.
- Committed tests read for intended behavior: `tests/unit/entity-readiness/crops-soybean.test.ts`, `tests/crop-harvest-quality.test.ts`, `tests/unit/engine/crop-zones.test.ts` (targeted), plus the `soybean` hits across `tests/`.

## Evidence classes used

- **source-verified:** all primary claims (the default).
- **committed-artifact:** catalog JSON rows, `lat.md/` documents and committed tests. These are dated evidence, not proof that today's code behaves identically.
- **historical:** the older `README.md`/`verification.md` in this output directory and the prompt's "Current implementation notes"; used only to seed the prior-item list.
- **runtime-probed:** none. No run was executed.

## Claims not verified

- Any runtime outcome, 365-day terminal state, or fixed-seed profitability. The economic result is "not established"; the seed-price arithmetic shows an impossibility on the purchased-seed path but is not a measured loss.
- The exact supplier price multiplier and bulk-discount interaction for a seed order (the 1¢ base and 10% tier are verified; the standing multiplier was not).
- Whether `advanceStoredCropQuality`'s grain branch is reachable for soybean (it requires `storability`, which only wet barley appears to set); the single-writer split with `ageStoredGrainGradesNight` was verified, but not every lot-type path.
- The exact daily seeded weather values for a chosen seed/day (only the deterministic generation path was verified).
- The full set of `sell_spot` post-quote operations (`sellSpot` internals beyond `spotQuoteForLot`) - the double application of the settlement cap was not exhaustively traced.
- Catalog variety `maturity_offset_days` semantics beyond what `get_crop_guide` publishes.
- Whether the harvest-window exclusion for soybean is an intentional design choice or an omission; the source comment says "other crops keep their legacy ... gating", which I recorded as a documented-but-advisory mechanic rather than assigning intent.

## Runtime probes not performed

- No `bun test`, no check chain, no live model provider, no fixed-seed public-dispatcher probe. The task did not authorize one. Every claim about behavior is source-derived; no claim of runtime success is made anywhere in this deliverable set.

## Prior-audit items checked and their status

| Prior item | Source | Status in current tree |
|---|---|---|
| SB-01 legume N credit reaches the harvested field | `tests/unit/entity-readiness/crops-soybean.test.ts`; prompt notes | **Verified** on the whole-field path (`crop-completion-harvest.ts:621-641`). **Not** on the zoned default path (SBA-01). |
| SB-02 settlement honors the catalog planting window | same | **Verified**: calibrated window 140-156, late tiers, void factor (`timing-curves.ts:334-368`, `:1019-1032`; `crop-completion.ts:837-844`). Zoned path does not apply the void (SBA-01). |
| SB-03 guide publishes soybean economics; magnitudes carry `confidence: low` | same; prompt notes "still open at Low" | **Verified**: guide publishes ceiling, price, pollination, N reference/credit, flags, varieties, programmes (`observability.ts:1746-1779`). Magnitudes remain low-confidence; still open. |
| SB-04 light pollination dependence is observable | same | **Verified**: `pollinationFactor` live in growth and harvest; status publishes factor/shortfall/hive need (`observe-alerts.ts:3051-3057`). |
| SB-05 IP-backed soybean fallback and identity gates | same | **Verified**: `ipBackedContractFactor` 0.8/1 (`timing-curves.ts:1114-1137`), identity gates (`specialty-contracts.ts:1200-1267`). Remaining crop-scope/composition gap recorded as SBA-07. |
| SB-06 harvest-moisture bands agree | same | **Verified**: `CALIBRATED_DRYDOWN.soybean` mirrors the grain-handling profile; 18% severe gate. |
| SB-07 dry-run domains and pod-fill alias | same | **Not re-run.** Source read: `get_field_status` is not dry-run; `spray_field` is in a dry-run domain. Test file asserts the alias. |
| Old README SB-N1 (legume credit possibly quality-only; N credit unverified) | historical (`README.md` in this directory) | **Resolved**: the N credit is a real soil write at harvest (`crop-completion-harvest.ts:621-641`), separate from the +2% quality credit (`crop-quality.ts:640-675`). |
| Advisory-only legacy stress helper | prompt notes | **Checked, not re-reported**: `waterStressKyDiagnostics` has live callers (`observability.ts:906`, `observe-views.ts:2441`, `observe-alerts.ts:1472`); `waterStressFactor` itself remains advisory by design (`yield.ts:88-99`). No regression. |
| Caller-controlled sale pricing | prompt notes | **Verified**: `settledLotPriceCents` is the authority and caller price args are rejected/ignored (`markets-tool-sell-spot.ts:247-259`, `markets-specialty.ts:1358-1372`). |
| `MULCH_BONUS_CROPS` in `timing-curves.ts` and consumed at harvest | prompt notes | **Verified**: includes soybean (`timing-curves.ts:1141-1150`), consumed at `crop-completion.ts:980`. |
| Grain handling resolves to the correct crop profile | prompt notes | **Verified**: soybean profile is read by harvest, storage and sale paths. |

## Limits

Line numbers are valid for this working tree at the time of the audit; a later refactor can move them. Where a symbol is cited without a line, the reason is that only its existence/callers were verified, not a stable line.

## Enhancement pass

Re-verified against the current tree (source-only; no runtime probe):

- `SBA-01`/`SBA-02`: traced `crop-zone-commit.ts:220-580`, `crop-zones.ts:466-573`, `:985-1164`; the zoned harvest path and the non-unique lot id persist; opening field is zoned (`scenario.ts:726-744`).
- `SBA-03`: read `catalog/data/products/seed.json:37-52`; 1¢/seed.
- `SBA-04`: read `nutrient-demand.ts:510-551`, `crop-nutrients.ts:320-399`; suppression and harvest exemption unchanged.
- `SBA-05`: read `yield.ts:1-33`; no ceiling clamp.
- `SBA-06`/`SBA-07`: read `markets-specialty.ts:240-364`, `:1080-1139`; off-type from seed purity only, crop scope only for florist/flower.
- `SBA-08`: read `registry-work-order-harvest.ts:310-349`; window hard gate still excludes soybean.
- `SBA-09`: grep `advanceStandDayWithClimate`, `lodgingLossFactor`; test-only wrapper and advisory label persist.
- `SBA-10`: compared `REPLANT_TRIGGERS.soybean` (`timing-curves.ts:528-532`) with 140,000 x 0.875.
- `SBA-11`: read `crop-quality.ts:2690-2749`; soybean test weight spans 58-64, only sorghum clamped.
- `SBA-12`: read `drying.ts:88-100`.
- `SBA-13`: grep `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU`, `elevator_drying_fee_cents_per_bu_per_point`.
- `SBA-14`: grep `specialtyIdentity` in `markets-specialty.ts` and `crop-completion-harvest.ts`; writes/merges only.
- `SBA-15`: read `scheduler.ts:945-994`; follow-up order still zero-seed.

Evidence classes in this pass: source-verified for every disposition; committed-artifact for catalog rows; runtime-probed: none. Not re-verified: any runtime outcome, terminal state or profitability - runtime not re-probed.
