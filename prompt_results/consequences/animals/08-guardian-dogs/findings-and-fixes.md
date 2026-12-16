# Findings and fixes - guardian dogs

All findings **source-verified**; no runtime probe. Shared findings also in
`01-beef-cow-calf/findings-and-fixes.md`.

## Resolved since prior audit

- Guardian walke efficacy is state-derived and fail-closed: **resolved**.
  `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` reads stamp freshness, head,
  health and yard; `assignGuardian` rejects unfit dogs.
- Bite liability is posted, not just advertised: **resolved**.
  `src/farmbench/engine/wellbeing-system.ts#postGuardianDogLiability` is called from the walk
  chore path in `src/farmbench/engine/species-husbandry.ts`.
- Walk stamp clearing on death: **resolved**. Mortality path applies
  `#withoutGuardianWalkStamp`.

## GD-01 (Medium) - One guardian dog can protect several herds

- **Where**: `src/farmbench/engine/predation.ts#assignGuardian` (writes
  `herd.predation.guardianHerdIds`) and `#assignedGuardianReduction`.
- **Evidence**: the handler validates the dog and the target herd but never scans other herds'
  `guardianHerdIds` for the same dog id. Each protected herd independently counts the dog's
  `guardianWalkReduction`, so a single dog assigned to four herds supplies up to four times its
  real deterrence. `MAX_GUARDIAN_HERDS` is the global working-dog cap, not an exclusivity check.
- **Persisted before/after**: `guardianHerdIds` grows on each target herd; no dog-side capacity
  field changes.
- **Ledger/NAV effect**: overstated protection / understated predation losses across herds; no
  cash changes at assignment.
- **Fix**: in `assignGuardian`, reject when the dog id already appears in another herd's
  `guardianHerdIds` (or model a dog work-load capacity and decrement it per assignment).
- **Positive regression**: assign dog D to herd A -> `assignedGuardianReduction(A)` = its walk
  reduction. **Negative**: assign D again to herd B -> refused (`GUARDIAN_ALREADY_ASSIGNED`) or
  B's reduction reduced by D's shared capacity; A and B combined never exceed one dog.

## GD-02 (Low) - No kennel/yard fire consequence

- **Where**: shared herd-incident seam only
  (`src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents`).
- **Fix**: wire yard/kennel fire events to dog health, yard siting and liability, or document the
  shared seam as the only path.
