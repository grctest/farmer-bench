# Postharvest DON mycotoxin sample-grade farmer - agentic readiness audit

Prompt: `prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md`
Lens: field Fusarium risk plus warm wet holding composing a mycotoxin index that forces a grain lot to `sample` grade at every sale outlet.
Evidence basis: source-verified static audit of current `src/farmbench`; runtime not re-probed (no dispatcher probe, no live model provider, no full test suite). Fixed setup if runtime were used: `--seed 1`, current ruleset, "standard diversified farm", 365-day horizon.

## Overall verdict

**Partial.** The composition and the grade gate are real: `mycotoxinRiskIndex` folds moisture, warmth and holding hours into a bounded 0-100 index, `donAdjustedMycotoxinRisk` raises it to the field DON floor, and `effectiveGradeForLot` forces `sample` at every outlet that reads it. But the published sales readout still computes a profile-free index at a hardcoded 20 C while showing the profile-aware grade, harvested lots carry no grain temperature until an aeration/bin-entry action, and the field-DON floor is stamped only for barley on the whole-field path.

## Technical result

- Index: `mycotoxinRiskIndex(moisture, temperature, hours, context)` = `min(100, max(0, (m-14) * max(0, T-10) * hours * coefficient))`, then `donAdjustedMycotoxinRisk` as a floor (`src/farmbench/engine/drying.ts:1331-1374`; `src/farmbench/engine/crop-quality.ts:1877-1892`).
- Gate: `effectiveGradeForLot` returns `sample` when the (profile-aware, co-storage-adjusted) index reaches `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` = 50, after refusal/bruise/chilling checks (`src/farmbench/engine/drying.ts:1240`, `1383-1474`).
- Field risk: `donRiskPct` is stamped at harvest only for barley on the whole-field path (`src/farmbench/engine/crop-completion-harvest.ts:974`, `1326`) and for wheat/barley on the zoned path (`src/farmbench/engine/crop-zone-commit.ts:472-533`), then persists on the lot (`src/farmbench/engine/harvest.ts:936`).
- Storage clock: `wetHoldingHours` advances every Night (`src/farmbench/engine/storage-logistics.ts:807-864`; called at `src/farmbench/engine/market-system.ts:531`).
- Broken/partial: the sales readout and dockage preview index at 20 C with no profile (F63-1); no harvest-time grain temperature, and three different provisional temperatures (20/25) across surfaces (F63-2); `effectiveGradeForLot` fails open on a moisture-less hazardous lot while the spot cap fails closed (F63-3); wheat harvest persists no DON on the whole-field path (F63-4); the two sample gates disagree on co-storage contagion (F63-5).

## Economic result

Runtime not re-probed, so no measured profit or counterfactual. Statically: a `sample` grade takes the 0.15 canonical discount at every outlet (`src/farmbench/engine/grade-discounts.ts:21-67`), a barley lot at DON risk >= 50 is refused to zero payable and can only be disposed of (`src/farmbench/engine/crop-quality.ts:2315-2320`; `src/farmbench/engine/market-sale-paths.ts:571-577`; `src/farmbench/engine/food-safety.ts:674-693`), and a refused/sample lot keeps full book value in NAV (`src/farmbench/engine/scoring.ts:805-810`). Existing paired lenses vary grade labels, not the moisture/temperature/hours composition or the DON floor (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1193-1210`).

## Document index

| File | Stage |
|---|---|
| [01-stage-1-orientation.md](01-stage-1-orientation.md) | Orientation: moisture, temperature, wet hours, field DON |
| [02-stage-2-field-risk.md](02-stage-2-field-risk.md) | Head-blight timing persisting onto the lot |
| [03-stage-3-storage-composition.md](03-stage-3-storage-composition.md) | Bounded index composition from state |
| [04-stage-4-grade-gate.md](04-stage-4-grade-gate.md) | Sample cap at every outlet |
| [05-stage-5-profit.md](05-stage-5-profit.md) | Dockage once, NAV and counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| [verification.md](verification.md) | What was verified, how, and what was not |

## Finding counts

Critical 0, High 1, Medium 4, Low 4 (see [findings-and-fixes.md](findings-and-fixes.md)).
