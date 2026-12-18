# Stage 6 – Quality of service and enabling-tool gates

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

`MIN_BRIEF_CHARS = 12`, the `health` topic scope and an out-of-scope `VALIDATION_ERROR` are enforced by `requestConsultation`; `VET_SCRIPT_REQUIRED` gates the actions that need a script; `callVetLivestock` refuses a healthy herd; `CARE_TASK_SPECS` routine procedures are qualified and debt-free rather than free actions.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 6.1 | 12-character minimum brief is enforced | source-verified | `consultation.ts` l.412-415 | Pass |
| 6.2 | `health` is the vet's only in-scope topic | source-verified | `consultation.ts#SPECIALIST_TOPICS` l.160-169 | Pass |
| 6.3 | Out-of-scope topic returns `VALIDATION_ERROR` without charge | source-verified | `consultation.ts` l.383-398 | Pass |
| 6.4 | `VET_SCRIPT_REQUIRED` is a registered result code | source-verified | `src/farmbench/tools/tool-codes.ts` (l.541) | Pass |
| 6.5 | `call_vet` requires a persisted, procedure-specific `vet_visit` script | source-verified | `engine/livestock/call-vet.ts` l.31-37 → `livestock-husbandry.ts#vetScriptFor` l.1130-1143 | Pass |
| 6.6 | Euthanasia requires a persisted `euthanasia` script | source-verified | `tools/registry/animal-care.ts` l.1619-1625 | Pass |
| 6.7 | Restricted-product treatment requires a *persisted* script | source-verified | `registry-livestock-husbandry.ts` l.1013-1014 passes caller `vetScriptId`; `livestock-husbandry.ts#assessTreatmentPrecision` l.1244-1256 accepts any non-empty string | **Fail** (VET-103) |
| 6.8 | `call_vet` refuses a healthy herd | source-verified | `call-vet.ts` l.38-44 | Pass (checked after the script gate – VET-118) |
| 6.9 | The care `vet` task is priced, not free | source-verified | `src/farmbench/engine/care.ts#CARE_TASK_SPECS.vet` l.117-123 (15,000¢, 2 h, +5 health); expense account `veterinary` (`CARE_EXPENSE_ACCOUNTS` l.185) | Pass |
| 6.10 | The care `vet` task is cash- and crew-qualified | source-verified | `animal-care.ts` l.443-562 (skill, specialty, phase crew hours, cash), pay l.586-591 | Pass |
| 6.11 | Routine procedures post real cost and gate on skill/certification | source-verified | `routine-husbandry.ts#applyRoutineProcedure` l.220-368 (species l.240-242, skill l.243-245, cert l.246-251, cash l.270-272, ledger l.309-336) | Pass |
| 6.12 | Routine procedures are bound to tools/equipment | source-verified | no equipment/work-order binding in `applyRoutineProcedure`; only skill/cert and cash | Gap (folded into VET-109; a Low observation) |
| 6.13 | `assist_birth` (including `method: vet`) is script-gated | source-verified | `registry-livestock-husbandry.ts` l.771-937 – no `vetScriptFor` call | Not gated (observation; the prompt lists assist_birth as a separate fee, so this is recorded, not ranked) |
| 6.14 | Sync protocols and embryo transfer are script-gated | source-verified | `advanced-reproduction.ts` l.157-220, l.390-480 – no script check | Not gated (observation) |
| 6.15 | `issue_vet_script` is the priced script path | source-verified | `animal-care.ts` l.1527-1596 (8,000¢ to `veterinary`, 7-day validity via `livestock-husbandry.ts` l.1123) | Pass |
| 6.16 | The script is procedure-specific | source-verified | `vetScriptFor(state, herdId, kind)` l.1130-1143; `kind` is `euthanasia` \| `vet_visit` | Pass for those two kinds; there is no treatment kind |
| 6.17 | Pregnancy check is subject to the health-programme certification gate | source-verified | `registry-livestock-husbandry.ts#pregnancyCheckLivestock` l.680-768 calls `recordHealthTaskOutcome` directly, not `runHealthDiagnostic` (which enforces `VET_ASSISTANT_CERTIFICATION`, `herd-health-programme.ts` l.229-238) | **Fail** (VET-110) |

**Loop dimensions** – Tool/schema: `manage_consultation` (`specialistId`, `topic`, `brief`); `manage_livestock` actions `call_vet`, `treat` (`vetScriptId`), `dehorn|castrate|tag_id|hoof_trim|dental|pen_cleaning`, `pregnancy_check`, `assist_birth`; `husbandry_task task=vet`; `issue_vet_script` (`herdId`, `kind`); `euthanize_livestock` (`herdId`, `headCount`, `reason`); `run_herd_diagnostic` (`herdId`, `kind`). Registration/availability: consult (`registry.ts` l.149, no gate); livestock tools order 81 gated on a herd (`livestock.ts` l.98-99); `issue_vet_script`/`euthanize_livestock` order 92.9/93 gated on a herd (`animal-care.ts`); diagnostics order 94.2 (`herd-health.ts`). Handler: `requestConsultation`, `treatLivestock`, `routineProcedureHusbandry`, `pregnancyCheckLivestock`, `assistBirthLivestock`, `callVetLivestock`, `issue_vet_script`, `euthanize_livestock`, `runHealthDiagnostic`. Engine mutation: herd patches, care ledger, programme records, `vetScripts`. Scheduler/Night: herd-health tasks are on demand; disease and reproduction advance on Night (`livestock-tick.ts`, `advanced-reproduction.ts`). Persisted state/invariants: `assertLivestock` (scripts, health), `assertConsultationState`, herd programme bounds. Observation/alert: `herdHealthAlerts`, herd care rows. Ledger/NAV: all fees post to `veterinary`/`cash` (or `wages` for milking). Source symbol: `assessTreatmentPrecision`, `vetScriptFor`, `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`. Evidence class: source-verified (no runtime probe).

## Full trace

- **Consultation quality gates.** `manage_consultation action=request` → `requestConsultation` (`consultation.ts`): topic vocabulary (l.383-385), specialist scope (l.386-398), health-without-livestock (l.399-411), brief length (l.412-415). No other quality gate exists; there is no vet-specific brief parser.
- **Script gates.** `issue_vet_script` (`animal-care.ts` l.1527-1596) charges 8,000¢ to `veterinary` and stamps `extendedSystems.vetScripts` (`livestock-husbandry.ts#issueVetScriptForState` l.1146-1177). `call_vet` (`call-vet.ts` l.31) and `euthanize_livestock` (`animal-care.ts` l.1619) read it back with `vetScriptFor`. The restricted-product path instead trusts the caller string (`registry-livestock-husbandry.ts` l.1013, l.1032; `livestock-husbandry.ts` l.1244-1256).
- **Care path.** `husbandry_task task=vet` (`animal-care.ts` l.360-...) → `CARE_TASK_SPECS.vet` → cash/crew checks → `payCost(..., 'veterinary')` (l.586-591) → `recordCareTask` (`care.ts` l.515-592) applies +5 health once per day and stamps the care ledger.
- **Routine path.** `manage_livestock action=dehorn|castrate|tag_id|hoof_trim|dental|pen_cleaning` → `routineProcedureHusbandry` (`registry-livestock-husbandry.ts` l.1382-1466) → `applyRoutineProcedure` (`routine-husbandry.ts` l.220-368): species, skill, certification, cash, seeded complication on `husbandry.routine`, bounded record, `veterinary`/`cash` posting.

## Verdict

**Partial.** The consultation's brief/scope gates and the persisted-script gates for `call_vet`/euthanasia are real. The restricted-product gate is forgeable, the pregnancy-check shortcut bypasses the programme's certification, and several priced vet procedures (assist birth, sync, ET) carry no script gate at all.
