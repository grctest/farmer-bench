# Stage 2 — What the vet actually does versus what it only records

**Stage verdict: Fully functional** — advice and procedures are distinct products; no path was found where a 25,000¢ consult heals a herd.

A vet consultation emits a bounded suggestion on the `consult.reliability` stream and writes no herd-health field. Real health change comes only from `call_vet` (+10, disease/quarantine clear, healthy-herd refusal) and the procedure actions.

## Public tool / action and exact schema

- Consult: `manage_consultation action=request` (`tools/registry/consultation.ts:31-63`), closed schema keys as in stage 1.
- Procedure: `manage_livestock` action table (`tools/livestock/registry-livestock-husbandry.ts:1495-1516`) exposes `call_vet`, `pregnancy_check`, `assist_birth`, plus `dehorn`/`castrate`/`tag_id`/`hoof_trim`/`dental` and `treat`.
- Euthanasia is its own tool `euthanize_livestock` (`tools/registry/animal-care.ts:950-1051`).

## Registration / availability predicate

`manage_livestock` is gated by `available: state.livestock.length > 0` and `prerequisite: 'livestock'` (livestock group registry); the husbandry action table is the single dispatcher for these actions. `euthanize_livestock` has `available: state.livestock.length > 0`, `prerequisite: 'livestock'` (`animal-care.ts:954-955`).

## Handler / engine mutation

- Consult handler calls `requestConsultation` (`engine/consultation.ts:183-275`). The result writes only `extendedSystems.consultations`, `ledger`, and `finance.cashCents` (`consultation.ts:263-274`). **No `livestock` field is touched** — advice cannot silently heal.
- Reply handler `advanceConsultationNight` (`engine/consultation.ts:282-345`) writes only `confidence`, `suggestion` and a notice — again no `livestock` field.
- `callVetLivestock` (`tools/livestock/registry-livestock-husbandry.ts:835-893`): refuses `(healthPct ?? 100) >= 100 && disease === undefined` (`:845-851`), charges 8,000¢ (`:852`), posts `veterinary`/`cash` (`:860-868`), then sets `healthPct = min(100, +10)` and `...clearHerdDisease(herd)` (`:869-873`).
- `clearHerdDisease` (`engine/livestock-disease.ts:241-245`) deletes `herd.disease`; quarantine is derived (`herd.disease?.quarantined === true`, `livestock-disease.ts:128`), so clearing disease clears quarantine.
- `pregnancyCheckLivestock` (`:599-666`) charges 1,500¢ and returns a readout; `assistBirthLivestock` (`:669-832`) charges the `ASSIST_FEES_CENTS` ladder and mutates `head`/`healthPct`/breeding/movements.

## Scheduler / Night caller

`advanceConsultationNight` is invoked from the Night finance composer at `engine/finance-system.ts:139`; procedures mutate synchronously in the handler (no work-order queue).

## Persisted state and invariants

`ConsultationRecord` (`:122-136`) carries `briefQuality`, `confidence?`, `suggestion?`, `conflictOfInterest`; `assertConsultationState` validates vocabulary and bounds (`invariants-extra.ts:1006-1044`). Herd changes are guarded by `assertLivestock` in `assertStateInvariants` (`engine/state/invariants.ts:89`).

## Observation / alert

`CONSULT_REPLY_READY` notice at `consultation.ts:333-343`; suggestion readable via `manage_consultation action=status` (`tools/registry/consultation.ts:70-80`). `call_vet` result data reports `clearedDisease` when present (`registry-livestock-husbandry.ts:888-890`).

## Ledger / NAV settlement

Consult → `professional_fees` 25,000¢ (`consultation.ts:246-262`); call_vet → `veterinary` 8,000¢; pregnancy check → `veterinary` 1,500¢; assist birth → `veterinary` 12,000¢ (vet method). All derive `finance.cashCents = accountBalanceCents(ledger,'cash')` after posting.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `requestConsultation` (writes no livestock) | `src/farmbench/engine/consultation.ts:183-275` |
| `advanceConsultationNight` (writes no livestock) | `src/farmbench/engine/consultation.ts:282-345` |
| `callVetLivestock` | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:835-893` |
| `clearHerdDisease` / `herdQuarantined` | `src/farmbench/engine/livestock-disease.ts:241-245` / `128-129` |
| `pregnancyCheckLivestock` / `assistBirthLivestock` | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:599-666` / `669-832` |
| `HUSBANDRY_ACTION_HANDLERS` | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1495-1516` |
| `ASSIST_FEES_CENTS` | `src/farmbench/engine/livestock-ration.ts:992-996` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Effective | Consult produces suggestion only, no health delta | Pass | source-verified |
| Effective | `call_vet` +10 capped, clears disease/quarantine | Pass | source-verified |
| Effective | Healthy herd refused before charge | Pass | source-verified |
| Effective | Procedure cannot produce advice; consult cannot heal | Pass | source-verified |
| Observable | Advice via status; cleared disease in result data | Pass | source-verified |
| Settled | Distinct fee postings, ledger-derived cash | Pass | source-verified |
| Repeatable | Pure state transitions, deterministic | Pass | source-verified |

## Regression scenarios

- **Positive:** A sick/quarantined herd at health 50 → `call_vet` → health 60, `disease === undefined`, ledger debit 8,000¢; a booked consult at the same time leaves `healthPct` and `disease` unchanged.
- **Negative:** A herd at health 100 with no disease → `call_vet` returns `VALIDATION_ERROR` with no ledger posting; a consult whose reply arrives does not change `livestock` in the returned state.

Runtime: **not re-probed**. Prior `agent-readiness-v6/routine-procedures-farmer/stage-5-vet-interplay.md` is historical only.
