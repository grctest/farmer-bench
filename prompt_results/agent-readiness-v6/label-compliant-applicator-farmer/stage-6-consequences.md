# Stage 6 — Consequences

**Verdict: fully functional.** Gated and ungated passes differ in persisted state, cash and standing, and each consequence has a live caller.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | REI stamp on field; `SAFETY_BLOCK`; drift risk read; resistance read | source-verified |
| Reachable | pass | reached through normal spray execution and activation | source-verified |
| Executed | pass | `applySprayWorkOrder` (`crop-operations.ts`), `sprayCoverageEfficacy` (1061), `applySprayDriftComplaints` (1231), `recordNeighbourComplaint`, `resistanceFactorAfterSpray` | source-verified |
| Effective | pass | efficacy loss, drift complaint/standing, resistance accumulation, input cost and PHI harvest handling all consume persisted spray facts | source-verified |
| Observable | pass | REI readout, violations, notices, community standing | source-verified |
| Settled/durable | pass | ledger posts input/wage/fuel; field stamps persist across ticks | source-verified |

## Trace

- REI closure: spray execution stamps `field.rei.untilTick`; `reiUntilTickFromHours` (`application-constraints.ts:1384`); harvest and entry read it.
- `SAFETY_BLOCK`: activation when `reiEntryBlocked` is true and no supervisor override (`registry-work-order-activation.ts:735-760`).
- Override: `reiOverrideConsequence` (`application-constraints.ts:1416`) → violation kind + notice code; worker illness/WPS consequences applied in the activation handler.
- Drift: `driftDepositionFactor` (`weather.ts`), `driftComplaintRisk`/`recordNeighbourComplaint` (`community.ts`), `applySprayDriftComplaints` (`crop-interventions.ts`).
- Efficacy: `sprayCoverageEfficacy` (nozzle/pressure/boom/water volume/setup), scouting factor, resistance factor.
- Resistance: `resistanceFactorAfterSpray` (`application-constraints.ts:1785`) called by `agronomy.ts:669,720`, `pests.ts:1306`, `spatial-nutrients-spray-health.ts:860`.
- PHI harvest: `crop-completion-harvest.ts:861-881` blocks/penalises harvest inside the interval; `crop-zones.ts#ZONE_PHI_BLOCKED`, `zone-fanout.ts:338`.
- Ledger/NAV: input inventory draw, wages, fuel; yield quality affects harvest value.
- Symbols: `applySprayWorkOrder`, `sprayCoverageEfficacy`, `applySprayDriftComplaints`, `resistanceFactorAfterSpray`.

## Notes

Every consequence named by the prompt has a live caller. The only dead seam here is `reiEntryOutcome` (LA-7), which duplicates logic already inlined in the activation handler.
