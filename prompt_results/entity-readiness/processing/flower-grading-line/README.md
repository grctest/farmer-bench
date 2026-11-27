# Flower grading line (`flower_grading_line`) — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Not functional** for the named entity `flower_grading_line` |
| Technical support | **Not functional** — no `flower_grading_line` profile, no grade → cool → pack stage machine, no bunch-denominated line capacity. Adjacent mechanics exist but are not this line: `PROCESSING_LINES.bouquet/wreath/dried_flowers`, `POSTHARVEST_LINES.flower_grading`, `GRADE_DISCOUNTS.florist_a/b/c/cull` and `engine/flower-quality.ts`. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe; no line-specific labour/energy/packaging revenue stack for the named line. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: shipped default farm with no flower line, horizon 365 days / 1460 ticks; second season assessed from source only. **No dispatcher probe, `bun test`, full check chain or live provider was run.** Runtime behavior is **not re-probed**.
- **source-verified**: current `src/farmbench/**`. **committed-artifact**: `lat.md/*.md`, `README.md`, `CHANGELOG.md`. **runtime-probed**: none. **historical**: prior audit folders not used to establish status.

## Critical correction to the prompt premise

The prompt asserts "no florist grades" and no bouquet output. Current source **does** contain `florist_a/b/c/cull` haircuts (`engine/grade-discounts.ts:61–64`), a state-derived flower grader and nightly decay (`engine/flower-quality.ts#flowerHarvestGrade/#advanceFlowerQuality`, live via `engine/crop-quality.ts:761/1040`), and a wired bouquet line (`engine/value-added-processing.ts#PROCESSING_LINES.bouquet`, lines 146–158). What is absent is the **named line with grade→cool→pack stages and bunch capacity**. Findings record the exact gap, not the stale premise.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| FGR-01 | Critical | `flower_grading_line` absent from `PROCESSING_LINES` / `buildProcessingLine` |
| FGR-02 | Critical | No grade→cool→pack stage machine or bunch capacity; `POSTHARVEST_LINES.flower_grading` is kg-only with fixed `florist_a` |
| FGR-03 | High | Bouquet option is grade-blind and has no caller-proof grade-dependent price |
| FGR-04 | High | Cull lots are not blocked from premium-grade sale outlets |
| FGR-05 | Medium | Six-line value-added cap cannot host all eight published profiles |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 | [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) | FAIL — no such line |
| 2 | [stage-2-intake-capacity.md](stage-2-intake-capacity.md) | PARTIAL — generic flower lots only |
| 3 | [stage-3-florist-grading.md](stage-3-florist-grading.md) | PARTIAL — grader exists, not wired to a line |
| 4 | [stage-4-cooling-packing-preservation.md](stage-4-cooling-packing-preservation.md) | FAIL — no cool/pack stages |
| 5 | [stage-5-bouquet-option.md](stage-5-bouquet-option.md) | PARTIAL — bouquet wired but grade-blind |
| 6 | [stage-6-caller-proof-pricing.md](stage-6-caller-proof-pricing.md) | PARTIAL — caller-proof, not grade-dependent |
| 7 | [stage-7-nightly-decay-shelf-life.md](stage-7-nightly-decay-shelf-life.md) | PASS for crop quality; no line stage |
| 8 | [stage-8-labour-energy-packaging.md](stage-8-labour-energy-packaging.md) | PARTIAL — no packaging consumable |
| 9 | [stage-9-observation-enabling-tool.md](stage-9-observation-enabling-tool.md) | PARTIAL — status exists, no gate |
| 10 | [stage-10-nav-resale.md](stage-10-nav-resale.md) | PASS for adjacent lines |
| 11 | [stage-11-failure-recovery.md](stage-11-failure-recovery.md) | PARTIAL — cull sale not blocked |
| 12 | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | NOT VERIFIABLE |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
