# Flower bunch grading / cooling / packing line — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — a `flower_grading` postharvest line, the florist a/b/c/cull ladder, a wired bouquet line, caller-proof pricing, catalog-safe cooling and nightly decay all exist in current source; three gaps remain (cull saleability, cool/pack not bound to line, doc/id drift). |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; source arithmetic only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: shipped default farm with cut flowers harvestable but no grading line, horizon 365 days / 1460 ticks. **No dispatcher, `bun test`, check chain or live provider.** Runtime **not re-probed**.
- **source-verified** = direct current `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports, used only to identify now-fixed items.

## Current identity (source-verified)

`POSTHARVEST_LINES.flower_grading` (`engine/postharvest.ts:81-91`): 350,000¢ capital, 300 kg/day, `valuePremiumPct 15`, grade `florist_a`; built by `build_postharvest_line`, processed by `process_harvest_lot` (rejects non-flower lots with `NON_ORNAMENTAL_LOT`, `:417-420`). Value-added ornamental lines `bouquet`/`wreath`/`dried_flowers` are in `PROCESSING_LINES` (`engine/value-added-processing.ts:141-185`) and built by `build_processing_line`. Florist grades and discounts live in `engine/flower-quality.ts#flowerHarvestGrade:53-65`, `#advanceFlowerQuality:134-179` and `engine/grade-discounts.ts:61-64`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| FG-01 | High | Cull bunches are not blocked from florist sale; 0.65 haircut only discounts them |
| FG-02 | Medium | Cooling/packing is a separate `hold_flowers` tool, not bound to the grading line |
| FG-03 | Low | Prompt ids (`flower_grading_line`, `PROCESSING_LINES`) stale vs current `flower_grading`/`POSTHARVEST_LINES` |

## Now-fixed (prompt premise stale)

Line exists; florist a/b/c/cull grades exist; no caller price argument at outlets; bouquet line wired; nightly decay via `advanceFlowerQuality`; cooling via `hold_flowers` with catalog temp/RH.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) | PASS (FG-03) |
| 2 | [stage-2-intake-capacity.md](stage-2-intake-capacity.md) | PASS |
| 3 | [stage-3-florist-grading.md](stage-3-florist-grading.md) | PASS |
| 4 | [stage-4-cooling-packing-preservation.md](stage-4-cooling-packing-preservation.md) | PARTIAL (FG-02) |
| 5 | [stage-5-bouquet-option.md](stage-5-bouquet-option.md) | PASS |
| 6 | [stage-6-caller-proof-pricing.md](stage-6-caller-proof-pricing.md) | PARTIAL (FG-01) |
| 7 | [stage-7-nightly-decay-shelf-life.md](stage-7-nightly-decay-shelf-life.md) | PASS |
| 8 | [stage-8-labour-energy-packaging.md](stage-8-labour-energy-packaging.md) | PASS w/ note |
| 9 | [stage-9-observation-enabling-tool.md](stage-9-observation-enabling-tool.md) | PASS |
| 10 | [stage-10-nav-resale.md](stage-10-nav-resale.md) | PASS |
| 11 | [stage-11-failure-recovery.md](stage-11-failure-recovery.md) | PARTIAL (FG-01) |
| 12 | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | NOT VERIFIABLE |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
