# Stage 3 - Chore execution

Goal: trace `perform_species_chore` for brooder, litter, egg, hoof, parasite
and guardian-walk chores, including phase locks, species compatibility, cash
checks, repeat intervals and labour/cash posting.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Partial | One entry, phase `M/A/E`, but the description lists only 7 chore ids and omits `repair_yard`/`water_yard` that `SPECIES_CHORES` accepts (`src/farmbench/tools/registry/species-husbandry.ts:47-48`; `species-husbandry.ts:177-241`) |
| Reachable | Partial | Requires a qualified operator (`stockOperatorQualified`) though `operatorId` is not in the description (`species-husbandry.ts:53-67`) |
| Executed | Pass | Handler validates chore id then calls `performSpeciesChore` (`:68-74`) |
| Effective | Pass | Each branch writes state and posts a balanced labour/cash ledger entry (`species-husbandry.ts:538-554`) |
| Observable/recoverable | Pass | Specific codes: `UNKNOWN_TASK`, `UNKNOWN_HERD`, `WRONG_SPECIES`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`, `WITHDRAWAL_BLOCKED`, `INSUFFICIENT_PRODUCTION` |
| Settled/durable | Pass | Stamps persist in `speciesDetail`, `care`, `productUnits`, `inventory` |
| Repeatable/economical | Partial | Same-tick and same-day guards exist; direct labour debit bypasses work-order capacity |

## Trace

- Tool/schema: `perform_species_chore`, args `herdId`/`herd_id`,
  `choreId`/`chore`, optional `operatorId`/`operator_id`
  (`species-husbandry.ts:51-53`).
- Handler: operator qualification gate (`:55-67`), `isSpeciesChoreId`
  (`:68-70`), then `performSpeciesChore(state, herdId, choreId, state.clock)`
  (`:71`).
- Engine mutation per chore (`species-husbandry.ts:329-518`):
  - `check_brooder`: writes `brooderTempC` and check stamp.
  - `manage_litter`: raises `litterConditionPct` by 20 (cap 100) and records
    `bedding` care.
  - `collect_eggs`: draws persisted egg units, creates an `EGG-CHORE-*` lot,
    records dozens and clears floor-egg state.
  - `hoof_check`: stamp + `foot_trim` care.
  - `parasite_check`: stamp + `deworm` care.
  - `walk_guardian_dogs`: requires live head, stamps species detail and (only
    if a `predation` seam exists) the predation walk stamp.
  - `mortality_pickup`: stamp only, gated to detail kinds.
- Cash/repeat guards: same-tick duplicate rejected (`:296-303`);
  mortality once per day (`:304-311`); cash check (`:312-314`); collect_eggs
  same-day guard (`:347-352`).
- Ledger: debit `labor`, credit `cash` (`:538-554`); cash balance re-derived
  from the ledger (`:562-565`).
- Scheduler/Night: Night pass in `advanceSpeciesChoresNight`
  (`species-husbandry.ts:928`), called from
  `labor-system.ts:514` inside `runNightDomainPasses`.
- Source symbols: `#SPECIES_CHORES`, `#performSpeciesChore`,
  `#isSpeciesChoreId`.
- Evidence class: source-verified.

## Findings (details in findings-and-fixes.md)

- S3-1 (Medium) hidden operator qualification.
- S3-2 (Medium) `mortality_pickup` advertised "any registered species" but
  `detailKindFor` returns null for non-detail species.
- S3-3 (Low) tool description omits `repair_yard`/`water_yard` and says
  `collect_eggs` is "counting only, no saleable lot" while the engine creates
  a saleable lot.
- S3-4 (Medium) direct-charge capacity bypass.
