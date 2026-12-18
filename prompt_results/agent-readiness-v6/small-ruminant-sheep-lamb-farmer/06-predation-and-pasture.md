# Stage 6 — Predation and pasture

## Scope

`manage_predation` (`register`, `install`, `risk`, `hygiene`, `dispose`, `status`,
`assign_guardian`), guardian-dog controls, `manage_pasture`, `check_rotation` /
`graze_paddock` effects, paddock rest/residual limits, stocking density, and
`manage_forage budget/status`. Checks control permits/decay, dead-stock duties, pasture
recovery, and live mortality/welfare effects.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / invariant | Evidence |
| --- | --- | --- | --- | --- |
| `manage_predation action=register` | `predationToolEntries` order 95.4, phase `M/A/E` | `registerPredation` | `HerdPredationState` with empty events/controls, bedding 90, pest count 4 | source-verified: `src/farmbench/engine/predation.ts:236-266`; `tools/registry/predation.ts:43-49` |
| `action=install` (`controlId`, `permit`) | conditional required `controlId|control_id` | `installPredatorControl`; `trap` needs `permit:true`; cap 8 controls; cash-gated | control records with 100 condition | source-verified: `predation.ts:95-112, 695-744`; `tools/registry.ts:622-624` |
| `action=assign_guardian` (`guardianHerdId`) | same | `assignGuardian`: dog species, live, health ≥70, fresh walk, not assigned elsewhere, cap 4 | `predation.guardianHerdIds` | source-verified: `predation.ts:301-350` |
| `action=risk` | same | `predationRiskView` reads `predationRisk`, `predationProtectionEffect`, `predationRecoveryPath`, `grazingReserveView` | read-only | source-verified: `predation.ts:661-693` |
| `action=hygiene` | same | `checkBarnHygiene`: 1,200c + bedding + clean care costs; sets bedding 95, pest count = seeded draw, last hygiene day | `HerdPredationState` | source-verified: `predation.ts:782-817` |
| `action=dispose` (`method` render/compost/bury) | same | `chooseDisposalMethod`: pays method cost, records `dispose` care, sets method | predation seam + care ledger | source-verified: `predation.ts:747-779` |
| `action=status` | same | lists registered herds, events, controls, disposal, bedding, pests, alerts | read-only | source-verified: `tools/registry/predation.ts:140-164` |
| Night predation | `advancePredationNight` called from `runNightDomainPasses` | Seeded kill/injury draw from `predationRisk`; kill uses `removeHeadAndValue` + death movement + write-off ledger; injury −5 health; bedding decays 1.5/night; pest drift; dead-stock overdue notices | events ≤24, movements, notices | source-verified: `predation.ts:876-1051`; `src/farmbench/engine/labor-system.ts:539` |
| `manage_pasture` / `assign_pasture` | `fieldWorkToolEntries` order 24 / housing group | assign/status/cut | `FieldState.pastureAcres`, `forageKgHa` | source-verified: `tools/registry/field-work.ts:1505-1674`; `housing.ts:1027-1071` |
| `rotate_pasture` | `housingToolEntries` order 81.6 | `invokeRotatePasture`: gate `checkRotation` (fence, frozen water, 21-day rest), `grazePaddock`, vacated paddock rests, herd `paddockId` | `PaddockState` rest/forage/ceiling/residual/parasite; herd location/stamps | source-verified: `tools/registry/housing.ts:618-793`; `engine/grazing.ts:256-321, 474-536` |
| `graze_paddock` (`days` 1..7) | housing group | `invokeGrazePaddock`: herd must stand in the paddock; one bout/day; `grazePaddock` | intake credited to herd reserve, paddock debit | source-verified: `tools/registry/housing.ts:843-966`; `engine/grazing.ts:256-321` |
| Paddock Night | `advancePaddocksNight` from the livestock tick | every paddock +1 rest day, in-season regrowth, ceiling recovery past 21 days, parasite decay 0.95/day; occupied paddocks stay at rest 0 | `PaddockState` | source-verified: `engine/grazing.ts:388-455`; `src/farmbench/engine/livestock.ts:451` |
| Stocking density | `stockingDensityAuHa` (AU/head sheep 0.2) | Night: condition penalty and mortality uplift applied to herd state | herd condition/head | source-verified: `engine/housing-grazing.ts:38-46, 142-180`; `engine/livestock-tick.ts:1321-1340` |
| `manage_forage` | forage tool group | budget/status reads | forage plan | source-verified: `lat.md/crops.md#Forage enterprise` |

## Trace

1. **Exposed.** `manage_predation` is one entry; `rotate_pasture`, `graze_paddock`,
   `check_rotation`, `assign_pasture`, `establish_paddock`, `fence_check` and
   `heat_paddock_water` are separate housing-group entries with a single registration
   each.
2. **Reachable.** Predation must be registered on the protected herd; guardian dogs are
   bought, walked and assigned. Paddock rotation is reachable from a fresh opening because
   new paddocks start rested (`establish_paddock`) and Night rest advances.
3. **Executed.** `advancePredationNight` is a live Night caller. `grazePaddock` is called
   by both rotation and grazing tools, and `advancePaddocksNight` by the livestock tick.
4. **Effective.** Predation kills remove head and book value with a write-off ledger row;
   guardian/controls reduce risk multiplicatively (bounded at 1); grazing debits paddock
   forage, credits the herd reserve (capped at 30c/kg), and overgrazing lowers the ceiling.
5. **Observable.** Risk view publishes band, controls, guardian efficacy, carcasses,
   protection before/after and pasture reserve; dead-stock overdue notices name
   `manage_predation`.
6. **Settled.** Balanced ledger posts; paddock/forage state persists across ticks.
7. **Repeatable.** Control decay (`max(0.3, 1 - age/730)`), rest recovery and rotation are
   cyclic; seal-second-year invariants hold.

## Gaps recorded at this stage

- **Hygiene can worsen pest pressure.** `checkBarnHygiene` replaces `pestCount` with
  `floor(seededDraw * 6)` (0..5) instead of reducing the prior count, so a paid round can
  raise pests from 0–4 to 5. `source-verified`: `predation.ts:806-813`.
- **Guardian readiness hides a prerequisite.** See SRL-10: the dog's own predation seam
  must exist for the walk stamp that `assign_guardian` requires.
- **Carcass attractant can only clear through `manage_predation dispose`**, which requires
  the herd to be registered for predation; an unregistered herd's dead stock is handled by
  `husbandry_task dispose` instead. Both routes are valid but the observation does not
  state which applies. `source-verified`: `predation.ts:188-197, 747-779`;
  `registry/animal-care.ts:677-790`.
- **`establish_paddock`/`graze_paddock` have no direct labour cost**; grazing binds herd
  reserve value but no crew hours. Low drift.

## Stage verdict

**Functional.** Predation, guardians, paddock rest/residual, overstocking and grazing intake
are live engine paths wired to Night and to the public tools, with bounded state and
invariants. The hygiene pest-count ordering is a localized defect, not a loop blocker.
