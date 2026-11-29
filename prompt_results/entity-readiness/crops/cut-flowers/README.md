# Audit: Cut flowers — repeat-cut bouquet flowers (`cut_flowers`) — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — the crop now exists end to end with Celsius per-cut GDD, a flowering gate, bunch lots, florist grades, a cooler and unit-aware channels; gaps remain in the immediately-after-cut cooling gate and cut-counter observation. Economic result: **Not verifiable** — no fixed-seed probe; 12,000 bunch/ac × 650¢/bunch is a paper gross with `estimate`/`low` provenance.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-cut-flowers`, ruleset `standard`, opening scenario `standard`, horizon 365 days. `runtime-probed: NOT RUN`; no `bun test`, check chain or live provider.
- Source-first re-derivation; prior folder text is `committed-artifact` evidence (2026-11-28) only.

## RESOLVED prompt premise

The prompt states `cut_flowers` does not exist in current source. **This no longer reproduces.** `CROP_IDS` includes `cut_flowers` (catalog/schemas.ts:59), `FLOWER_CROP_IDS` (:68), a complete catalog row (`cut_flowers.json`), `assertFlowerCropContract` (catalog/crops.ts) and a live settlement handler (`crop-completion.ts#applyFlowerHarvestCompletion:1190`). The former Critical/High absence findings are recorded as **now-fixed**, not counted as current findings.

## Entity facts (source-verified)

- Catalog name `Annual cut flowers (mixed bedding)`; `category: flowers`, `stand_life_years: 1`, GDD 5/30 °C, 650 °C-days `per_cut`, maturity at `flowering`, four Jun–Sep cut windows, 12,000 bunch/ac, 650¢/bunch, 45,000 seeds/ac, 0.82 final stand.
- `flower_cutter` is crop-scoped to both flower ids (equipment.json:741-770); florist_a/b/c/cull haircuts 0/0.08/0.22/0.65 (grade-discounts.ts); bushel-only outlets refuse bunches (`market-sale-paths.ts#bushelOnlyLotBlock`).
- `flower_cooler` asset kind, capacity gate and `hold_flowers` action of `manage_storage` are live (infrastructure-assets.ts:137,305,379,423; storage.ts:1518,1537,1043-1143).

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Partially functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition across four cuts | Fully functional | stage-03-nutrition.md |
| 4 | Weather, Celsius GDD and flowering gate | Fully functional | stage-04-weather-gdd-flowering.md |
| 5 | Management practices | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth, monitoring and four-cut stand | Partially functional | stage-07-growth-monitoring-four-cut-stand.md |
| 8 | Harvest timing | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution, bunch units and grading | Fully functional | stage-09-harvest-execution-bunch-grading.md |
| 10 | Sale economics by florist grade | Fully functional | stage-10-sale-economics-by-grade.md |
| 11 | Cold chain, decay and price | Partially functional | stage-11-cold-chain-decay-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-and-failed-output.md |
| 13 | Profit, invariants, repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **CF-01 (Medium)** — cooler and capacity gate now exist, but there is no hard cooling gate at harvest.
- **CF-02 (Medium)** — prompt identity/magnitudes stale and absence premise historical.
- **CF-03 (Low)** — prompt cites a dedicated flower-cut operation; source uses generic harvest plus capability gate.
- **CF-04 (Medium)** — persisted `cutsThisYear` is not published in `get_field_status`.

## Now-fixed items (not counted)

- `cut_flowers` catalog membership, complete identity, four-cut plan and handler are live (source-verified).
- Per-cut Celsius GDD, flowering gate, cut counter and stand regrowth are live (source-verified).
- Bunch unit, florist grades and bushel-refusal are live (source-verified).
- `flower_cooler` asset, cooling/capacity gates and `hold_flowers` handler are live (source-verified; resolves the old CF-01).

See `findings-and-fixes.md` and `verification.md`.
