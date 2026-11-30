# Agent readiness v6 re-run — the rotation-planner farmer (prompt 89)

Audit control (re-run 2026-11-29): seed **1** (recorded, **not executed**); ruleset **`standard`** (README.md:13; `realism_v1` opt-in adds zones); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization); runtime is **not runtime-probed**. Claims are **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** History, planning surfaces, zone parity and penalty factors are live in current source, but rotation acceptance is advisory (R-01), the live harvest path drops the continuous-corn ceiling context (R-02), and diversity is a `proxyLens` readout rather than a settlement path (R-03). `record_crop_plan` still does not forward `amend` (R-04); most zone-history helpers now reach live quality (R-05 partially closed).
- **Economic viability: Not verifiable.** No persona-pure fixed-seed A/B; the published scripted driver is unprofitable on seeds 1–3 (`README.md:3`).

## Scope

Prompt 89 stages 1–7: rotation planning, acceptance, diversity, penalties, amendment and profit. Fertility, pest control, enterprise pivots and marketing are out of scope except where a rotation decision changes them.

## Severity counts — Critical 0, High 2, Medium 2, Low 1

## Stage documents

| Stage | Verdict | Document | Top issue |
|---|---|---|---|
| 1 Orientation | Functional (source-only) | [stage-1-orientation.md](stage-1-orientation.md) | Field/zone history visible before planting. |
| 2 Planning | Partially functional | [stage-2-planning.md](stage-2-planning.md) | R-04: `record_crop_plan` drops `amend`/revisions. |
| 3 Acceptance | Not functional as a gate | [stage-3-acceptance.md](stage-3-acceptance.md) | R-01: `rotationAcceptance` never refuses a planting. |
| 4 Diversity | Partially functional | [stage-4-diversity.md](stage-4-diversity.md) | R-03: proxy lens, not a settlement path. |
| 5 Penalties | Partially functional | [stage-5-penalties.md](stage-5-penalties.md) | R-02: harvest drops continuous-corn ceiling. |
| 6 Amendment | Partially functional | [stage-6-amendment.md](stage-6-amendment.md) | R-04: no per-field amendment through public tool. |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) | No persona-pure fixed-seed A/B. |

## Top open issues

1. **R-01 (High):** acceptance is a number on a read, never a planting gate.
2. **R-02 (High):** fourth `rotation` argument never passed at harvest, so the continuous-corn ceiling is unpriced.
3. **R-03 (Medium):** diversity moves a proxy counterfactual, not crop quality/yield on its own.
4. **R-04 (Medium):** `record_crop_plan` cannot revise a filed plan.

## Now-fixed / resolved items

None of R-01–R-04 are resolved. R-05 is **further partially closed**: `zonedRotationPenaltyFactor` (`field-history.ts:474`) is live via `agronomy.ts:1507`, and `rotationPenaltyForZoneHistory`/`Rounded` helpers exist (`:411,433`), but `rotationPenaltyForZone` (`crop-zones.ts:1109`) and `plantingRotationQuality`/`withPlantingHistoryQuality` (`field-history.ts:567,589`) still have no external caller. `v6-rotation-diversity-farmer` is a `proxyLens` (`runner/lifecycle-drivers-environmental.ts:1659-1666`, **committed-artifact**).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 2, Medium 2, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
