# Gate 4 - Propagating

Real paths must reach protected herds, other livestock, neighbours, carcass disposal, shared
workers, owner workload and liabilities.

| Trace item | Evidence |
|---|---|
| Cross-herd path | One dog herd id can be referenced by several protected herds' `guardianHerdIds`. `assignedGuardianReduction` reads the dog's live walk/health for each protected herd (predation.ts:272-294), so the same dog's decline lowers cover everywhere it is assigned. |
| Carcass / disease | Kills append `death` movements (predation.ts:742-749); `uncollectedCarcassCount` (184-193) raises attractant (421) and disease introduction (`predationIntroductionMultiplier`, 827-846). |
| Owner / worker | Guardian handling feeds `guardianDogDisposition`, `guardianDogBiteProbability` and `postGuardianDogLiability` (wellbeing-system.ts:209-302, 425-450); incident handling posts liability (species-husbandry.ts:1405-1435). |
| Neighbours / premises | **Not modelled**: predation is per-herd; there is no neighbour or premises spread state in predation.ts. |
| Cash | Control, hygiene, disposal, chore and liability postings all debit cash (predation.ts:210-230; species-husbandry.ts:538-554, 1419). |

## Verdict: Partially functional
Propagation to other protected herds (shared dog), disease introduction, owner liability and cash
is real. Propagation to neighbours/premises is absent; recorded as finding G4.
