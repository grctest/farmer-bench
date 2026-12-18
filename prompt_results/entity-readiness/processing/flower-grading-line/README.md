# Flower grading line — entity-readiness audit (index)

- Prompt: `prompts/plan-prompt/processing-07-flower-grading-line.md`
- Scope: the single `flower_grading_line` ("Flower bunch grading / cooling / packing line") — one line only, not a flower enterprise survey.
- Evidence frame (recorded, not executed): seed **`3`** (documented reference fallback seed), ruleset **`standard`**, opening scenario **`standard`** (`CANONICAL_OPENING_ID`), horizon **365 days / 1,460 ticks / 4 phases per day**. No fixed-seed dispatcher probe was run (operator authorization absent and tests are forbidden).
- Labels: every current claim is **source-verified** (static read of current source/docs) or **committed-artifact** (published reference/catalog values). Prior report text in this folder is **historical** only. Runtime success is **not claimed**.

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** The world does contain a working florist grading *bench* (`POSTHARVEST_LINES.flower_grading`) and a wired bouquet *value-added line* (`PROCESSING_LINES.bouquet`) with caller-proof grade/price, bounded capacity, dated shelf life, night decay, ledger postings and NAV structures. But the prompt's intended single value-added `flower_grading_line` with **`grade → cool → pack` stages, a bunch capacity and a per-batch cost does not exist** (Critical). The bench **copies** the persisted grade and **accepts cull**, cooling/packing remain separate seams, and the line **gates no downstream florist sale** (High).
- **Economic result: Not established.** Source-derived bands exist (bench 350,000c capital, 300 kg/day, 12 min/kg at 30c/min, 2c/kg energy, 15% value premium; bouquet 1,800,000c capital, 160 kg/day, 40 min/kg at 25c/min, 60c/kg energy, 0.92 yield, 4,200c/kg register price). No 365-day run was executed, so neither line profitability nor repeatability is proven; published reference lenses are whole-farm and seed-specific, not line-specific.

## Deliverables

- One document per section-3 stage: [stage-01](stage-01-identity-catalog-discovery.md) · [stage-02](stage-02-intake-capacity.md) · [stage-03](stage-03-grading-florist-grades.md) · [stage-04](stage-04-cooling-packing.md) · [stage-05](stage-05-bouquet-option.md) · [stage-06](stage-06-caller-proof-pricing.md) · [stage-07](stage-07-nightly-decay.md) · [stage-08](stage-08-costs.md) · [stage-09](stage-09-observation-enabling.md) · [stage-10](stage-10-nav-resale.md) · [stage-11](stage-11-failure-recovery.md) · [stage-12](stage-12-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regressions.
- [verification.md](verification.md) — method, evidence frame, source files, limits.

## Findings at a glance

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | FG-01 |
| High | 2 | FG-02, FG-05 |
| Medium | 3 | FG-03, FG-04, FG-06 |
| Low | 1 | FG-07 |

## Resolved since prior audit (do not re-report as open)

Re-derived from current source; these match the post-remediation notes in the prompt and are **not** open findings:

1. **Caller price / cull bar at florist outlets** — `market-channels.ts` `directSaleEffectiveGrade` and `finishedGoodSaleGrade` price from `flower-quality.ts#persistedFlowerSaleGrade`; cull is refused at non-cull channels (`market-channels.ts:673`), and caller `grade`/price keys are echoed in `ignoredArgs` (`:924-932`). Resolved.
2. **Cooler capital single authority** — `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` (`:368`) is the sole exported basis; `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` (`:2226`) exposes pending spoilage on the alert path. Resolved.
3. **Expired graded-lot intake and labour rates** — `value-added-processing.ts#processValueAddedBatch` returns `EXPIRED_PRODUCT` for spoiled graded input (`:903-908`); `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:398`) and `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` (`postharvest.ts:207`) are charged directly with no `/ 60`. Resolved.
4. **No live unfiled line** — no `flower_grading_line` exists in `PROCESSING_LINES` or anywhere in `src/` (grep: no matches), so the gap is FG-01, not a shadow registration.
