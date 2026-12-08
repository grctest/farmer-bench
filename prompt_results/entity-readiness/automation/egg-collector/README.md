# Egg collector (`egg_collector`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-07-egg-collector.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.**

- Profile: 3,200,000c capital, 200,000c/yr service, 2 kW, 1.25 h/day saved, 0.5 h hands, 200-head minimum, layer-only, rule `overnight_work_continuation` (`src/farmbench/engine/automation-profiles.ts`).
- The effect is real: `autoEggCollection` (`src/farmbench/engine/automation-effects.ts`) converts tick-accrued `productUnits` into exactly one inventory egg lot per day (`AUTO-EGG-<year>-<day>` id guard), capped at head x `AUTO_EGG_DOZENS_PER_HEAD` (0.08) x 12, applies floor-egg breakage/contamination, resets floor-egg/broody seams and posts a ledger-neutral `inventory`/`livestock_sales` pair at catalog-derived `EGG_CENTS_PER_DOZEN` (320c fallback).
- Gaps: the automated lot is always graded `A` or `contaminated`; it does not run the manual path's shell-quality grade (`eggLotGrade`), and it carries no `origin` traceability stamp.
- Economic result: **not established.**

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Purchase/scale gate | Fully functional | `buyAutomationAsset`: real head for the 200 minimum (layer-scoped), cap/cash codes, `AUTO-ASSET-<n>`, single posting, no mutation on failure |
| 2 | Rule binding | Fully functional | `overnight_work_continuation` rule kind; `assetForRule` binds; unbound -> advisory + `buy_automation` |
| 3 | Night execution / advisory | Fully functional | no asset/power -> `applied:false` with reason and no state change |
| 4 | Effect | Partially functional | real productUnits -> lot conversion with a once-per-day guard; grade bypasses shell quality (EG-F01) and origin (EG-F02) |
| 5 | Condition/service | Fully functional | -1/night, service 200,000c, 10% alert, worn stops |
| 6 | Power/load | Fully functional | 2 kW, backup check, `power_unavailable` |
| 7 | Enterprise interaction | Fully functional | no double production: the cap and the productUnits deduction match a manual collect; contaminated lot quarantined |
| 8 | Observation/alerts | Fully functional | status + observation helpers have live callers |
| 9 | NAV/repeatability | Partially functional | capital counted once; resale not traced; daily lot id is deterministic and cannot duplicate within a day |
| 10 | Failure modes | Fully functional | specific refusals, no cash/inventory mint on failure |
| 11 | Profit/invariants | Not established | 3,200,000c + 200,000c/yr vs 1.25 h/day and reduced egg loss needs a run |

## Findings

Two findings (one Medium, one Low) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional** (source re-verified; no runtime probe). Counts: **1 confirmed, 1 corrected, 0 invalidated, 2 new**. EG-F01's mechanism is confirmed but its scope is corrected: the sale multiplier already prices live flock shell quality, so the automated lot loses the extra lot-label discount rather than all shell pricing. New: the shared daily egg-lot id serializes multiple collectors, and an unlinked collector ignores the rule's herd scope. See [findings-and-fixes.md](findings-and-fixes.md#new-findings-enhancement-pass).
