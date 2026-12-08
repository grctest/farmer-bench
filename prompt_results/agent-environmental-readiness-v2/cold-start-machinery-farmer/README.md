# Cold-start machinery farmer — audit index

Environmental-lens audit of FarmBench for cold-weather machinery failure over a full 365-day season.
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime **not re-probed** (no dispatcher probe authorized); findings are source-verified or committed-artifact.

## Overall verdict

**Partially functional.** Freezing detection, cold-start refusal, cold-season wear and overnight cold-soak are
live, state-mutating mechanics wired into the standard machinery Night pass. The profit lens is not a real
365-day simulation: it is a one-phase condition proxy. Cold-start breakdown risk also skips machines that have
neither a fuel tank nor a calibration seam.

## Technical result

- `isFreezingSeason`, `coldStartFailureRisk`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`,
  `applyMachineWear`, `breakdownHazard` and the Night cold-exposure pass all exist and are invoked.
- `get_machinery_status` and `buildObservation` surface freezing basis, cold-start risk, lay-up and mud hours.
- `machineCapabilityVerdict` returns `COLD_START_REFUSED` for summer diesel in freezing weather, so cold is
  consequential at dispatch, not notice-only.

## Economic result

- Winter-grade refuel and lay-up are the only mitigations; there is no warm-up action.
- Cold work wear is 4x (`COLD_WEAR_MULTIPLIER`) versus 0.5x warm, compounding with frozen/mud terrain multipliers.
- The published `cold_start` counterfactual cannot prove a 365-day reward because it runs one `end_phase`.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Freezing detection | [stage-2-freezing-detection.md](stage-2-freezing-detection.md) | Functional |
| 3 Cold-start risk | [stage-3-cold-start-risk.md](stage-3-cold-start-risk.md) | Functional, no-tank gap |
| 4 Breakdown hazard | [stage-4-breakdown-hazard.md](stage-4-breakdown-hazard.md) | Partially functional |
| 5 Wear | [stage-5-wear.md](stage-5-wear.md) | Functional |
| 6 Mitigation | [stage-6-mitigation.md](stage-6-mitigation.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not functional as a 365-day proof |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 1 High, 4 Medium, 2 Low, plus 2 new findings from the enhancement pass (1 Medium, 1 Low).

## Enhancement pass

Verdict: Partially functional -> Partially functional (unchanged after re-verification).
Counts: confirmed 6, corrected 1 (F1 scope), invalidated 0, new 2 (NEW-01 Medium stale cold-start risk state; NEW-02 Low contradicted cold-soak description).
All claims were re-checked against current source; runtime was not re-probed.

## Verification

See [verification.md](verification.md) for queries, evidence classes and what was not verified.
