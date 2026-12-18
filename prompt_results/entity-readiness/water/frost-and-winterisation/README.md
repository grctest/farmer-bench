# Frost protection, winterisation and burst pipe — individual-entity audit

Prompt: `prompts/plan-prompt/water-05-frost-and-winterisation.md`. Re-run against the **current** source tree at `/workspace/farmer-bench` (no commit hash assumed; all claims re-derived from current files). Prior report files in this folder were treated as historical leads only.

## Overall verdict

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the whole cold-season hazard loop exists as persisted, dated state with live callers: the ≤0 °C stand-failure risk at planting, the 18,000¢ priced frost lift that reaches the crop-kill gate, the day-280 winterisation deadline and 6,000¢ close-out, the 65,000¢ burst bill and 21-day physical irrigation gate, and the `repair_burst_pipe` recovery are all source-verified. Three material observability/helper defects remain (FW-01, FW-05, FW-06). |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe was run, so no runtime cash/NAV/365-day terminal result is claimed. The published arithmetic is internally coherent (6,000¢ winterise + 18,000¢ frost vs 65,000¢ burst) but that is source-derived pricing, not an observed profitable season. |

## Persona record (fixed, no probe)

- **Seed**: `1` (fixed, recorded for reproducibility; not executed)
- **Ruleset**: default / standard
- **Opening scenario**: `standard` 365-day farm
- **Horizon**: one crop year, 365 days, 4 phases/day (1,460 ticks)
- **Runtime**: **not re-probed** — no fixed-seed dispatcher probe was authorized; all evidence is static source/symbol evidence.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | Every stage trace, helper constant, gate, caller and finding in this pack. |
| committed-artifact | None consulted for current status. |
| runtime-probed | None. |
| historical | Prior `findings-and-fixes.md` / stage files and the prompt's "Current implementation notes" — cross-checked, never used as proof of current state. |

## Documents

- [stage-1-identity-and-hazard-state.md](stage-1-identity-and-hazard-state.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Primary anchors (current source)

`water-rights.ts#WINTERISATION_DEADLINE_DAY` · `#winterisationStatus` · `#burstPipeOutcome` · `#BURST_PIPE_REPAIR_COST_CENTS` · `#BURST_REPAIR_WINDOW_DAYS` · `#frostPlantingGate` · `#frostProtectionOutcome` · `#frostGuardActiveOn` · `#applyBurstToField` / `#clearBurstFromField` · `#pipeBurstIrrigationGate` / `#applyBurstFromField` · `#fieldWaterSetbackCheck` · `#fieldWaterBudgetView` · `water-operations.ts#armFrostProtection` · `#advanceWaterOpsNight` · `#MAX_FROST_ARMS_PER_NIGHT` · `#frostHarvestGateForField` · `tools/registry/infrastructure.ts#get_winterisation_status` / `#repair_burst_pipe` · `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` · `tools/registry-work-order-planting.ts` (frost planting gate).
