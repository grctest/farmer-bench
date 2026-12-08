# Postharvest DON mycotoxin sample-grade farmer - environmental readiness audit

Narrow lens: **field Fusarium risk plus warm wet holding composes a mycotoxin index that forces a grain lot to `sample` grade at every sale outlet.** This is the postharvest interaction, not spray interval.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed**.

## Overall verdict

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**
(no change; all findings re-verified, one new Medium added).

- **Technical result:** the composition and gate are implemented and state-derived. `mycotoxinRiskIndex` combines moisture, grain temperature and wet hours into a bounded 0-100 index and folds in field DON through `donAdjustedMycotoxinRisk` (`drying.ts:918-962`). `effectiveGradeForLot` forces `sample` at or above the threshold (`drying.ts:970-1063`, threshold 50 at `:856`). Harvest stamps `donRiskPct` from head-blight/disease pressure onto the lot (`crop-completion-harvest.ts:881,974,1329`). One High seam: several readouts and outlets compose the index at a hardcoded 20 C and/or without the handling profile, so the number the agent sees is not the number settlement uses.
- **Economic result:** a `sample` lot settles at the engine quote with a grade discount and a `mycotoxin_dockage` line on the elevator ticket (`elevator.ts:916-946`); drying or selling a cool dry bin avoids the cap. The dockage posts once through the shared settlement path. No fixed-seed NAV counterfactual was run.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2. Field risk | [stage-2-field-risk.md](stage-2-field-risk.md) | Fully functional |
| 3. Storage composition | [stage-3-storage-composition.md](stage-3-storage-composition.md) | Fully functional |
| 4. Grade gate | [stage-4-grade-gate.md](stage-4-grade-gate.md) | Fully functional |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Partially functional |

## Findings and evidence

- [findings-and-fixes.md](findings-and-fixes.md) - 0 Critical, 1 High, 2 Medium, 1 Low.
- [verification.md](verification.md) - what was verified, what was not, rg queries, evidence summary.

## Enhancement pass

Re-verified all 3 original findings against current source: 3 confirmed, 0 corrected,
0 invalidated, 1 new (NEW-01, Medium: `grainStorageRiskReadout` omits profile and field DON).
Evidence is source-verified only; no runtime was re-probed.

## Design references

`lat.md/crops.md#Yield and harvest`, `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/weather.md#Daily weather`.
