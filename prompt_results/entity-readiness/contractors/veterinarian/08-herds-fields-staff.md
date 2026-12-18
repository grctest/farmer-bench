# Stage 8 – Interaction with fields, herds, machines and staff

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

The consultation and procedures reach real herd state: `callVetLivestock` clears disease/quarantine and adds health, care tasks change animal state, routine dehorn/castrate/tag/hoof-trim/dental work is bound to qualified staff and tools. A herd procedure is distinct from crop-field work, and `COUNTERPARTY.vet` standing, not a caller label, governs the relationship.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 8.1 | `call_vet` writes real herd state (+10 health, disease cleared) | source-verified | `engine/livestock/call-vet.ts` l.70-74; `livestock-disease.ts#clearHerdDisease` l.392-396 | Pass |
| 8.2 | Disease quarantine is cleared with the disease | source-verified | `disease.quarantined` lives on the removed object (`livestock-disease.ts` l.183-184, l.241-247, l.328, l.345); `clearHerdDisease` removes it | Pass for disease quarantine |
| 8.3 | Reportable-disease standstill/control zone is preserved | source-verified | `src/farmbench/engine/livestock-reportable.ts#orderStandstill` writes `disease: {pathogen, severity, daysRemaining, quarantined, controlZoneMiles…}` (l.241-249); `call-vet.ts` clears the whole object | **Fail** – the order is erased (VET-104) |
| 8.4 | Bought-in quarantine is preserved by a vet call | source-verified | `herd.quarantineUntilDay` is a separate field (`livestock-sale-gate.ts` l.541-552); `call-vet.ts` does not touch it | Pass (correct separation; the prompt's "clears quarantine" is only the disease quarantine) |
| 8.5 | Material-vector episodes are preserved by a vet call | source-verified | `livestock-sale-gate.ts` l.554-591; no write in `call-vet.ts` | Pass |
| 8.6 | Care tasks change animal state | source-verified | `care.ts#recordCareTask` l.515-592 (health delta, care ledger, diagnostics for `vet`); `animal-care.ts` l.586-615 | Pass |
| 8.7 | Routine procedures are bound to qualified staff | source-verified | `routine-husbandry.ts#routineOperatorSkill` l.132-142; `#routineProcedureQualified` l.172-187; `applyRoutineProcedure` l.243-251 | Pass |
| 8.8 | Routine procedures are bound to tools/equipment | source-verified | no machine, implement, restraint or work-order read in `applyRoutineProcedure` (l.220-368) | Gap – skill/cert only (recorded under VET-109) |
| 8.9 | Routine procedures consume the per-herd phase chore allowance | source-verified | `registry-livestock.ts#DIRECT_LIVESTOCK_CHORE_ACTIONS` l.219-246 excludes dehorn/castrate/tag_id/hoof_trim/dental; `chargeDirectChore` only for members (l.343-368) | Observation – they are immediate actions outside the allowance |
| 8.10 | Herd procedures are distinct from crop-field work | source-verified | `manage_livestock` domain `livestock` (`registry-livestock.ts#livestockToolEntries`, `livestock.ts` l.88-101) vs field_work tools; the vet handler only touches `state.livestock` | Pass |
| 8.11 | Vet standing, not a caller label, governs pricing/standing | source-verified | `call-vet.ts` l.45-53, l.76-90; `registry-livestock-husbandry.ts` l.1013-1036 does not read a standing arg; committed test `contractors-veterinarian.test.ts` l.130-151 | Pass for standing; the `vetScriptId` string is still caller-controlled (VET-103) |
| 8.12 | Purchase/restock cannot shed a quarantine through a caller `veterinaryCleared` flag | source-verified | `registry-livestock-sales.ts` l.1930-1941 echoes the flag; l.2279-2283 passes `veterinaryCleared: false`; `livestock-movements.ts#migrateHerdHealthStamps` l.735-779 | Pass |
| 8.13 | The sale gate's enabling tool for a disease quarantine is the vet-clear action | source-verified | `livestock-sale-gate.ts#livestockSaleEnablingTool` l.124-137 maps `QUARANTINE_BLOCK` → `manage_livestock action:standstill_status` (a read) | Gap (VET-112) |

**Loop dimensions** – Tool/schema: `manage_livestock` actions `call_vet`, `pregnancy_check`, `assist_birth`, `dehorn|castrate|tag_id|hoof_trim|dental`; `husbandry_task`; `quarantine_herd`. Registration/availability: livestock tools gated on a herd (`livestock.ts` l.98-99, l.161); `quarantine_herd` order 81.12. Handler: `callVetLivestock`, `pregnancyCheckLivestock`, `assistBirthLivestock`, `routineProcedureHusbandry`, `husbandry_task`, `quarantineHerd`. Engine mutation: herd health/disease/head/breeding, care ledger, procedure records. Scheduler/Night: synchronous actions; Night livestock tick advances disease, mortality and gestation independently. Persisted state/invariants: herd state, `procedures` cap, `vetScripts`, health 0..100 (`invariants-livestock.ts` l.546-549). Observation/alert: herd care rows (`observe-views.ts` l.4762-4818); sale-gate enabling tools (`livestock-sale-gate.ts` l.124-137). Ledger/NAV: `veterinary`/`cash`. Source symbol: `callVetLivestock`, `clearHerdDisease`, `applyRoutineProcedure`. Evidence class: source-verified (no runtime probe).

## Full trace

- **Herds.** `manage_livestock action=call_vet` → `callVetLivestock` (`call-vet.ts` l.23): script read (`vetScriptFor`) → healthy refusal → fee from persisted vet standing → `postLedgerEntry` (`veterinary` debit, `cash` credit) → `clearHerdDisease` + `healthPct` cap → `adjustReputation(vet, +1)`. The herd patch persists on the herd; the cash field is re-derived from the ledger.
- **Staff.** Care: `husbandry_task` resolves `SKILL_REQUIRED_FOR_CARE_TASK` (`workforce.ts` l.103-112) and `SPECIALTY_FOR_CARE_TASK` (l.123-133) for hired operators, with the owner exempt. Routine: `routineOperatorSkill` reads the worker's skill; `routineProcedureQualified` accepts a `livestock_safety` certification or the `stockperson` specialty.
- **Machines.** Neither the consult nor any vet procedure binds a machine; the only equipment-adjacent vet path is the milking-parlor requirement on dairy `collect` (out of vet scope).
- **Fields.** No vet action touches crops or fields. The copper/mineral readout (`livestock-nutrition.ts#assessCopperRisk` l.675-699) is the only cross-enterprise read the vet-adjacent advice could point to.

## Verdict

**Partial.** The herd mutations are real and the standing authority is state-derived. The reportable-disease order is not protected from `call_vet`, the recovery hint for a quarantine does not name the clearing action, and routine procedures have no tool/equipment binding.
