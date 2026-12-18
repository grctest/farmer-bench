# Gate 7 - Recoverable at real cost

**Verdict: Partially functional.**

Most care, yard, protection, disposal and replacement actions are reachable and priced. The two
advertised seam recoveries - reassigning a guardian and settling a bite liability - are not.

## Trace tuple

- **Tool/schema**: `perform_species_chore`, `manage_predation`, `manage_livestock`,
  `husbandry_task`, `issue_vet_script`, `buy_livestock`.
- **Availability**: `M/A/E`; livestock domain active.
- **Handler**: `registry/species-husbandry.ts`, `registry/predation.ts`,
  `registry-livestock.ts`, `registry/animal-care.ts`, `registry-livestock-sales.ts`.
- **Engine**: `species-husbandry.ts#performSpeciesChore`, `#guardianWalkReduction`;
  `predation.ts#installPredatorControl`, `#checkBarnHygiene`, `#chooseDisposalMethod`;
  `care.ts#recordCareTask`, `#recordDisposalCareTask`;
  `livestock/call-vet.ts#callVetLivestock`; `livestock-value.ts#removeHeadAndValue`.
- **Scheduler/Night caller**: recovery writes happen in the agent phase; Night consumes the
  persisted stamps (`labor-system.ts#runNightDomainPasses`).
- **Persisted state**: stamps/reserves/siting/controls/carcass disposition/head/value.
- **Observation/alert**: gate 6.
- **Recovery action**: table below.
- **Buyer/disposal gate**: gate 8.
- **Ledger/NAV**: each row posts cash and changes herd/NAV state once (except the noted repeats).
- **Evidence class**: source-verified.

## Recovery menu

| Action | Public call | Cost (source) | Bounded gain | Residual damage |
|---|---|---|---|---|
| Walk | `perform_species_chore choreId=walk_guardian_dogs` | 800 c | Walk freshness restart; +1 health (capped 100) | Health/yard/assignment unchanged; later phases can pay again |
| Yard water | `perform_species_chore choreId=water_yard` | 400 c | +40 L, `yardSiting.water=true`, water care stamp | Secured/sheltered unchanged |
| Yard repair | `perform_species_chore choreId=repair_yard` | 12,000 c | Secured+sheltered true | Needs `housing==='confined'` or `housingId`; does not restore walk |
| Feed | `manage_livestock action=feed` with a real feed lot | Inventory value | Reserve + care stamp | Requires owned feed |
| Water | `manage_livestock action=water` | No cash; ≤1 day need | Reserve + care stamp | Requires a working water source |
| Vet (disease) | `manage_livestock action=call_vet` after `issue_vet_script` | Vet-visit script fee + 8,000 c × reputation multiplier | Closes disease/quarantine, +10 health | **Does not stamp `care.lastVet*`**, so the care "vet overdue" reason persists |
| Vet care task | `husbandry_task task=vet` | 15,000 c (`CARE_TASK_SPECS.vet`) | +5 health and a vet care stamp | No disease clearance |
| Hygiene | `manage_predation action=hygiene` | 1,200 c | Bedding 95, pests re-rolled, care stamps | Repeats in the same phase charge again before the care guard |
| Predator controls | `manage_predation action=install` | 8,000-35,000 c | Efficacy 0.25-0.7, decays to 0.3 floor over 730 d | Cap 8 controls; trapping needs `permit:true` |
| Carcass disposal | `manage_predation action=dispose method=...` | 400/600/1,800 c | Clears one carcass, sets method (attractance/disease factors) | Repeats charge again; no carcass required |
| Guardian assignment | `manage_predation action=assign_guardian` | 0 c | One-time link | **No unassign/reassign exists** (`GD-NO-UNASSIGN`) |
| Bite liability | none | - | - | **Unreachable** (`GD-BITE-UNREACHABLE`) |
| Replacement | `buy_livestock species=guardian_dog` | 40,000 c + 45 c starter feed | New head | Restock into a retained herd keeps the old walk stamps |

## Required proofs

- Reachable paid action with bounded gain and residual damage: **met** for care/water/repair/
  hygiene/controls/disposal/replacement.
- Yard repair must run through the paid chore path and restore deterrence only for a fit, freshly
  walked dog: **met** - `repair_yard` writes `yardSiting` only; `guardianWalkReduction` still
  applies freshness, head, health and water gates.
- Reassignment: **not met** - `guardianHerdIds` has one writer (`assignGuardian`, append) and no
  removal anywhere in `src/farmbench`.
- Retries cannot double-charge or double-heal: **partially met** - `performSpeciesChore` guards
  before paying; `chooseDisposalMethod` and `checkBarnHygiene` pay before `recordCareTask`, whose
  same-tick guard then no-ops, so a same-phase retry charges cash twice for one effect
  (`GD-DOUBLE-CHARGE-DISPOSAL`).

## Evidence

Source-verified: `species-husbandry.ts#SPECIES_CHORES` lines 176-240 and `performSpeciesChore`
lines 275-595; `predation.ts` lines 695-817; `care.ts` lines 511-592, 745-752;
`livestock/call-vet.ts`; `registry/animal-care.ts` husbandry task table;
`registry-livestock-sales.ts#buyLivestock`.
