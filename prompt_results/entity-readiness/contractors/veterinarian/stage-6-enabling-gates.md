# Stage 6 — Quality of service and enabling-tool gates

**Stage verdict: Partially functional** — brief/topic gates and healthy-herd refusal are real, but `VET_SCRIPT_REQUIRED` gates only one treatment product, not the "vet-signed" procedures or `call_vet` (finding `VET-03`).

## Public tool / action and exact schema

`manage_consultation action=request` (brief/topic gates), `manage_livestock` actions `call_vet|pregnancy_check|assist_birth|dehorn|castrate|tag_id|hoof_trim|dental|treat` (`tools/livestock/registry-livestock-husbandry.ts:1495-1516`), and `euthanize_livestock` (`tools/registry/animal-care.ts:950`).

## Registration / availability predicate

`manage_livestock` is livestock-domain and requires a herd; procedures therefore cannot run on an empty farm. `euthanize_livestock` requires `state.livestock.length > 0` (`animal-care.ts:954`) and validates `headCount` as a safe positive integer ≤ `herd.head` (`:967-981`) plus a non-empty `reason` (`:982-989`).

## Handler / engine mutation

- `MIN_BRIEF_CHARS = 12` and `health` scope are enforced in `requestConsultation` (`consultation.ts:196-212`); out-of-scope returns `VALIDATION_ERROR` with `field:'topic'` and no charge.
- `callVetLivestock` refuses a healthy herd before charging (`registry-livestock-husbandry.ts:845-851`).
- `VET_SCRIPT_REQUIRED` is defined in `tools/tool-codes.ts:483` and raised only by `assessTreatmentPrecision` (`engine/livestock-husbandry.ts:874-920`) when `RESTRICTED_PRODUCTS = ['controlled-sedative']` (`:834`) is handled without `vetScriptId` (`:908-919`). It is consumed by the `treat` handler (`registry-livestock-husbandry.ts:969-970`).
- `CARE_TASK_SPECS.vet` (`engine/care.ts:104-110`) is a *paid* care task (15,000¢, +5 health, 2 hours, `health-withdrawal` duty) posted through `CARE_EXPENSE_ACCOUNTS.vet = 'veterinary'` (`care.ts:138`). It is distinct from the 8,000¢ `call_vet`.
- `ROUTINE_PROCEDURES` (`engine/routine-husbandry.ts:26-80`) publish per-procedure cost/skill/welfare bands; `applyRoutineProcedure` gates on `minSkill` and cash (`:195-199`), posts to `veterinary` (`:243-254`) and rolls a seeded complication. Skill is derived by `routineOperatorSkill(state, operatorId)`, and caller `skill` is reported as `ignoredArgs` (`registry-livestock-husbandry.ts:718-722, 827`).
- `euthanize_livestock` charges 15,000¢ + 2,500¢/head (`animal-care.ts:1001-1003`) but does **not** check `VET_SCRIPT_REQUIRED` despite the "signed by a vet" description (`:957`).

## Scheduler / Night caller

These are synchronous handler mutations; no work-order queue and no Night system binds staff/tools for them. The scheduler's capacity/qualification rules (`lat.md/scheduler.md`) therefore do not price these chores — consistent with the documented caveat that many livestock chores mutate herd state directly.

## Persisted state and invariants

Herd `treatments`/withdrawal and `care` ledgers persist and are checked by `assertLivestock` via `assertStateInvariants` (`engine/state/invariants.ts:89`). `assertRoutineState`/`assertCareState` bound records.

## Observation / alert

`get_herd_status` publishes care-due reasons including `vet` (`care.ts:254`), withdrawal and quarantine (`lat.md/livestock.md:11`). No observation correlates a vet script requirement with a procedure — finding `VET-03`.

## Ledger / NAV settlement

`veterinary` account is in `CHART_OF_ACCOUNTS` (`ledger.ts:107`); all procedure fees debit it and credit `cash`, refreshing `finance.cashCents` from the ledger.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `MIN_BRIEF_CHARS` / scope gate | `src/farmbench/engine/consultation.ts:80`, `196-212` |
| `VET_SCRIPT_REQUIRED` raise | `src/farmbench/engine/livestock-husbandry.ts:908-919` |
| `RESTRICTED_PRODUCTS` | `src/farmbench/engine/livestock-husbandry.ts:834` |
| `CARE_TASK_SPECS.vet` / `CARE_EXPENSE_ACCOUNTS` | `src/farmbench/engine/care.ts:104-110`, `128-140` |
| `ROUTINE_PROCEDURES` / `applyRoutineProcedure` | `src/farmbench/engine/routine-husbandry.ts:26-80`, `195-254` |
| `euthanize_livestock` | `src/farmbench/tools/registry/animal-care.ts:950-1051` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Reachable | Herd prerequisite for procedures | Pass | source-verified |
| Effective | Brief/topic/healthy-herd gates | Pass | source-verified |
| Effective | Routine procedures skill/cash gated, caller `skill` ignored | Pass | source-verified |
| Effective | `VET_SCRIPT_REQUIRED` gates vet-signed procedures | **Fail** | source-verified |
| Observable | Due-vet and withdrawal reasons published | Pass | source-verified |
| Settled | Procedure fees posted once to `veterinary` | Pass | source-verified |
| Repeatable | Guard paths fail safely | Partial | source-verified |

## Regression scenarios

- **Positive:** `manage_livestock action=treat product=controlled-sedative` without `vetScriptId` returns `VET_SCRIPT_REQUIRED` with no charge or treatment; with a recorded script it succeeds. Routine `dehorn` by a low-skill worker is rejected even with caller `skill:1`.
- **Negative:** After `VET-03` fix, `euthanize_livestock` with no script on file returns `VET_SCRIPT_REQUIRED` and leaves `head`, cash and ledger unchanged; with a script it charges 15,000¢ + 2,500¢/head.

Runtime: **not re-probed**. See `VET-03` in `findings-and-fixes.md`.
