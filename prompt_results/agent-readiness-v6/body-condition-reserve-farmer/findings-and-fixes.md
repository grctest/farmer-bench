# Findings and fixes — body-condition-reserve-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### BC-02

**Severity:** Medium · **Stage:** 1, 4

**Finding (source-verified; re-confirmed against current source).** `hungerTierForShare`/`thirstTierForShare` (`livestock-reserves.ts:433-443`) are consumed by realism per-head allocation (`:553-554`) only; standard `herdStatus` (`foundation.ts:198`) uses `reserveQualityReport` and has no worst-tier or affected-head view (no tier refs in `foundation.ts`), so a condition watcher in the default ruleset cannot see the tier that drives mortality.

**Current symbol.** `livestock-reserves.ts#hungerTierForShare#thirstTierForShare#allocateSequentialShares`; `tools/registry/foundation.ts#herdStatus`; `livestock-tick-helpers.ts#herdSufficiency`

**Fix (exact symbol).** Derive worst tier and affected heads from `herdSufficiency` in `herdStatus` for standard detail and publish them with the enabling tool.

**Positive regression (proposed).** A short herd shows worst hunger tier and head count in status.

**Negative regression (proposed).** A fully fed herd shows healthy tiers and zero affected heads.

### BC-03

**Severity:** Medium · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** `auctionBookValueCentsPerHead` (`registry-livestock-depth.ts:122-159`) prices cull animals from catalog weight (0.74 dressing share) and genetics adjustments only; no body-condition factor reaches the sale path, so condition vigilance is not rewarded.

**Current symbol.** `tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`; `livestock-reserves.ts#conditionScoreFromHealth`; `scoring.ts#environmentalQualityBreakdown`

**Fix (exact symbol).** Multiply settled cull value by a bounded condition factor from `conditionScoreFromHealth` and feed the same factor to sale/welfare gates without double counting the NAV condition bucket.

**Positive regression (proposed).** A high-BCS herd sells above a low-BCS herd at equal weight.

**Negative regression (proposed).** A low-BCS herd is docked, not paid the same price.

### BC-04

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No watched-vs-neglected condition/reserve counterfactual is published; `V6_PERSONA_LENS_IDS` has no condition lens and the reference baseline is dated with seed 1 unprofitable.

**Current symbol.** `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact)

**Fix (exact symbol).** Publish a paired vigilance lens with survival/NAV deltas on a profitable seed and a reviewed floor.

**Positive regression (proposed).** Vigilance shows a positive survival/NAV delta.

**Negative regression (proposed).** Neglect shows non-positive delta and fails closed.

Severity tally (open): Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- **BC-01:** no `feed_livestock` registration or reference remains in `src/farmbench`; `herdStatus` alerts name `manage_livestock`/`give_colostrum`/`get_observation` as enabling tools.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — body-condition and reserve farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| BC-02 | Medium | 1, 4 | `hungerTierForShare`/`thirstTierForShare` (`livestock-reserves.ts:433-443`) are consumed by realism per-head allocation (`:553-554`) only; standard `herdStatus` (`foundation.ts:198`) uses `reserveQualityReport` and has no worst-tier or affected-head view (no tier refs in `foundation.ts`), so a condition watcher in the default ruleset cannot see the tier that drives mortality. | `livestock-reserves.ts#hungerTierForShare#thirstTierForShare#allocateSequentialShares`; `tools/registry/foundation.ts#herdStatus`; `livestock-tick-helpers.ts#herdSufficiency` | Derive worst tier and affected heads from `herdSufficiency` in `herdStatus` for standard detail and publish them with the enabling tool. | A short herd shows worst hunger tier and head count in status. | A fully fed herd shows healthy tiers and zero affected heads. |
| BC-03 | Medium | 7 | `auctionBookValueCentsPerHead` (`registry-livestock-depth.ts:122-159`) prices cull animals from catalog weight (0.74 dressing share) and genetics adjustments only; no body-condition factor reaches the sale path, so condition vigilance is not rewarded. | `tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`; `livestock-reserves.ts#conditionScoreFromHealth`; `scoring.ts#environmentalQualityBreakdown` | Multiply settled cull value by a bounded condition factor from `conditionScoreFromHealth` and feed the same factor to sale/welfare gates without double counting the NAV condition bucket. | A high-BCS herd sells above a low-BCS herd at equal weight. | A low-BCS herd is docked, not paid the same price. |
| BC-04 | Low | 7 | No watched-vs-neglected condition/reserve counterfactual is published; `V6_PERSONA_LENS_IDS` has no condition lens and the reference baseline is dated with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Publish a paired vigilance lens with survival/NAV deltas on a profitable seed and a reviewed floor. | Vigilance shows a positive survival/NAV delta. | Neglect shows non-positive delta and fails closed. |

Severity tally: Medium 2, Low 1. Total 3.

## Now fixed / resolved (verified in current source)

- **BC-01:** no `feed_livestock` registration or reference remains in `src/farmbench`; `herdStatus` alerts name `manage_livestock`/`give_colostrum`/`get_observation` as enabling tools.
