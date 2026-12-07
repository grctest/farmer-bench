# Stage 4: Breeding and health

Breeding, parturition, colostrum, treatment, disease reporting and routine procedures.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `manage_livestock action=breed/parturition/colostrum/treat/report_disease/standstill_status/castrate/tag_id`; `manage_herd_work`. |
| Schema | action discriminator; `give_colostrum` only if separately registered. |
| Registration/availability | `registry-livestock-depth.ts#manageLivestockDepth`; `registry-livestock-husbandry.ts`. |
| Handler | `BREEDING_WINDOWS`, `giveColostrum`, `recordTreatment`, `advanceHerdDisease`, `applyRoutineProcedure`, `runWeighSession`. |
| Engine mutation | gestation progress, litter, treatment records, quarantine, standstill. |
| Scheduler/Night caller | livestock tick advances disease and gestation. |
| Persisted state/invariants | breeding/treatment/quarantine records; `assertLivestock`. |
| Observation/alert | standstill and withdrawal notices. |
| Ledger/NAV | treatment and procedure costs. |
| Source symbol | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` (42). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: action table maps each alias.
2. Registration: depth/husbandry entries.
3. Availability: livestock domain, skill gates for castrate/tag.
4. Handler: species windows enforced (`sow` gestation 114, `livestock-breeding.ts:46`).
5. Engine mutation: persisted records.
6. Night: `advanceHerdDisease` (`livestock-disease.ts:188`).
7. Invariants: validated.
8. Observation: standstill/withdrawal disclosed.
9. Ledger: paid costs.
10. Evidence: source-verified.

Routine `castrate`/`tag_id` are skill-gated via `applyRoutineProcedure` (`routine-husbandry.ts:213`); weigh/drench sessions are real (`herd-work.ts:318`).

## Verdict

Fully functional in source. Runtime not re-probed.
