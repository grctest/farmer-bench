# Stage 4: calving

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Dystocia risk from sire/dam is live | read tools / engine | `dystociaRisk`/`dystociaAtCalving` live | risk applied at calving | Night | calving seam | risk alert | n/a | livestock-ration.ts, livestock-husbandry.ts | source-verified |
| `assist_birth` methods jack/vet/section in final week | `manage_livestock action=assist_birth` | husbandry registry | fee + calf loss/dam health outcome | n/a | birth record | window notice | fee + loss | registry-livestock-husbandry.ts#assistBirthLivestock | source-verified |
| Unassisted calving uses the same persisted risk | Night tick | same dystocia inputs | calf born or lost | Night | head count | n/a | n/a | livestock-husbandry.ts#dystociaAtCalving | source-verified |
| Alerts arrive before the assist window closes | observation | `dueInDays`/risk alerts | n/a | n/a | n/a | actionable | n/a | observe-alerts.ts, observe-views.ts | source-verified |

## Complete source trace

Dystocia risk is computed from sire/dam inputs at calving through `dystociaAtCalving`; `assist_birth` charges a fee and applies method-specific calf-loss/dam-health outcomes within the final-week window, while unassisted calving uses the same persisted risk. Birth/death movement rows and newborn detail records are written at the Night tick, and due/risk alerts disclose the closing window. No new finding for this stage.

## Stage findings

- No new finding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
