# Flower bunch grading / cooling / packing line — re-run against current source

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — a `flower_grading` postharvest line, the florist a/b/c/cull ladder, a wired bouquet line, caller-proof pricing, catalog-safe cooling and nightly decay are all present in current source; three gaps remain (cool/pack not bound to the line, an unreachable packaging helper, and id/authority drift). |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; source arithmetic only. |

Source-only re-run against current `src/farmbench` and `lat.md` (no `bun test`, no full check chain, no live provider, no dispatcher probe — no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario; seed **7**, horizon 365 days, recorded for documentation only. Runtime behavior is **not re-probed**.
Evidence labels: **source-verified** = direct read of current source; **committed-artifact** = checked-in dated doc/test, not proof of today's runtime; **runtime-probed** = none in this pack; **historical** = prior audit material, used only to identify now-fixed items. A source-only audit can establish a defect or an impossibility; it never claims dispatcher success.

## Current identity (source-verified)

`POSTHARVEST_LINES.flower_grading` (`engine/postharvest.ts:82-92`): 350,000¢ capital, 300 kg/day, `valuePremiumPct 15`, grade `florist_a`; built by `build_postharvest_line` and processed by `process_harvest_lot`, which rejects non-flower lots with `NON_ORNAMENTAL_LOT` (`:418-421`). Ornamental value-added lines `bouquet`/`wreath`/`dried_flowers` are in `PROCESSING_LINES` (`engine/value-added-processing.ts:141-185`). Florist grades and discounts live in `engine/flower-quality.ts#flowerHarvestGrade:53-65` and `engine/grade-discounts.ts:61-64` (`florist_a:0, florist_b:0.08, florist_c:0.22, cull:0.65`).

## Top findings (count: 3)

| ID | Sev | Summary |
|---|---|---|
| FG-02 | Medium | Cooling/packing is a separate `hold_flowers` tool, not bound to the grading line |
| FG-03 | Low | Prompt ids (`flower_grading_line`, `PROCESSING_LINES`) stale vs `flower_grading`/`POSTHARVEST_LINES` |
| FG-04 | Medium | `processValueAddedBatch(packaged=true)` shelf-life/packaging helper has no live caller |

All findings are `source-verified`; none is `runtime-probed`.

## Now-fixed / resolved items (prompt premise stale — verified against current source)

- **Line exists**: `POSTHARVEST_LINES.flower_grading` with intake guard (`postharvest.ts:82-92,418-421`); the prompt's "no such line" premise is RESOLVED, not a Critical finding.
- **Florist grades exist**: `flowerHarvestGrade` a/b/c/cull (`flower-quality.ts:53-65`), preserved through grading (`postharvest.ts:495-497`) and value-added (`value-added-processing.ts:771-779`).
- **Cull is not sellable as a premium grade (FG-01 RESOLVED)**: `sell_direct` rejects a cull at a non-cull channel (`CULL_GRADE`/`channelAcceptsGrade`, `engine/direct-channels.ts:54-80`; `market-channels.ts:536-551`); the `florist_direct` channel accepts only `florist_a/b/c` and the shipped `flower_cull` channel is a dedicated disposal outlet (`catalog/data/markets/markets.json:91-120`); specialty florist programmes filter out cull (`markets-specialty.ts:1151-1173`). The 0.65 discount only prices the dedicated cull outlet; it is not a florist-grade sale.
- **No caller price at any outlet**: caller price/grade keys are echoed as ignored (`market-channels.ts:689-699`; `markets.ts:704-706`); price comes from engine helpers.
- **Bouquet wired**: `PROCESSING_LINES.bouquet` reachable via `build_processing_line`/`process_value_added_batch`.
- **Nightly decay live**: `advanceFlowerQuality` called from `crop-quality.ts#advanceStoredCropQuality:1040-1049`, live via `agronomy.ts:1581`.
- **Cooling tool live**: `hold_flowers` stamps catalog temp/RH from a cooler structure and ignores caller setpoints (`storage.ts:1039-1134`).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | `stage-1-identity-catalog-discovery.md` | PASS (FG-03) |
| 2 | `stage-2-intake-capacity.md` | PASS |
| 3 | `stage-3-florist-grading.md` | PASS |
| 4 | `stage-4-cooling-packing-preservation.md` | PARTIAL (FG-02, FG-04) |
| 5 | `stage-5-bouquet-option.md` | PASS |
| 6 | `stage-6-caller-proof-pricing.md` | PASS (FG-01 resolved) |
| 7 | `stage-7-nightly-decay-shelf-life.md` | PASS |
| 8 | `stage-8-labour-energy-packaging.md` | PARTIAL (FG-04) |
| 9 | `stage-9-observation-enabling-tool.md` | PASS |
| 10 | `stage-10-nav-resale.md` | PASS |
| 11 | `stage-11-failure-recovery.md` | PASS (FG-01 resolved) |
| 12 | `stage-12-profit-invariants-repeatability.md` | NOT VERIFIABLE |

Supporting: `findings-and-fixes.md`, `verification.md`. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** FG-02 (cooling/packing binding) and FG-04 (packaged shelf-life/packaging helper has no live caller) remain; no runtime probe.
- **Resolved since prior audit:** 3 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): FG-02; FG-04.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
