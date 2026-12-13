# Stage 12 - Preventive, diagnostic and reproductive economics

Verdict: **Fully functional**.

## Evidence matrix

| Product | Published price | Live action / outcome | Evidence |
|---|---|---|---|
| Vaccinate | 2,500c / 365 days / skill 0.4 | `schedule_health_programme` + `run_herd_diagnostic`; vaccination routes through `vaccinateHerd` | source-verified: `src/farmbench/engine/herd-health-programme.ts:24-56,210-290`; `src/farmbench/tools/registry/herd-health.ts:35-200` |
| Pregnancy check | 1,800c / 60 days / 0.6 | recorded `preg_check` result | source-verified: `herd-health-programme.ts:32-38`; `registry/herd-health.ts:121-180` |
| Lameness score | 900c / 30 days / 0.5 | recorded diagnostic | source-verified: `herd-health-programme.ts:39-43` |
| FEC | 1,200c / 90 days / 0.5 | recorded diagnostic | source-verified: `herd-health-programme.ts:44-48` |
| SCC | 800c / 30 days / 0.6 | recorded diagnostic | source-verified: `herd-health-programme.ts:49-53` |
| Ovsynch | 32,000c, 10 days to AI, efficacy 1.05 | `schedule_sync_protocol` -> `scheduleSyncProtocol`; Night resolves timed AI | source-verified: `src/farmbench/engine/advanced-reproduction.ts:52-71`; `src/farmbench/tools/registry/advanced-reproduction.ts:20-47` |
| Presynch | 26,000c, 14 days, efficacy 1.0 | same tool | source-verified: `advanced-reproduction.ts:59-64` |
| Cosynch | 38,000c, 7 days, efficacy 1.1 | same tool | source-verified: `advanced-reproduction.ts:65-71` |
| Embryo transfer | 250,000c | `transfer_embryo` -> `transferEmbryo`; seeded success, recipient may become bred | source-verified: `advanced-reproduction.ts:77,361-470`; `registry/advanced-reproduction.ts:48-88` |
| Distinct from `call_vet` and consult fees | separate tools, ledger labels and prices (`veterinary` vs `professional_fees`) | source-verified: `herd-health-programme.ts`; `advanced-reproduction.ts`; `consultation.ts:452-475` |

## Notes

- Each product has a real caller and a persisted outcome (health-programme task records, breeding state), not just a catalog price.
- The health programme's `preg_check` (1,800c) and the husbandry `pregnancy_check` (1,500c) are two differently-priced products with different skills and record paths; both are real.
- Synch efficacy multiplies a conception probability derived from weather and semen SKU, so a paid protocol does not guarantee a pregnancy.
