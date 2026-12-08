# Veterinarian (`vet`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-10-veterinarian.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.** (unchanged by the enhancement pass - see below)

`SPECIALISTS.vet = { label: 'Veterinarian', costCents: 25_000, lagDays: 2, accuracy: 0.9, bias: 0.04, conflict: false }` (`src/farmbench/engine/consultation.ts:36-43`) - every prompt-cited term matches. The 25,000c is a base fee: `requestConsultation` prices the booking with `reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet))` (`consultation.ts:400-411`), which is exactly 1.0 at the neutral score 50 (`reputation.ts:108-129`); the flat 25,000c holds only at neutral standing.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Specialist identity/discovery | Fully functional | `SPECIALISTS` table, `isSpecialistId`, `SPECIALIST_TOPICS`; `manage_consultation` tool |
| 2 | Fee and lag | Fully functional | 25,000c base fee scaled by vet standing (1.0 at neutral); reply after `lagDays` through `advanceConsultationNight` (527) |
| 3 | Accuracy/bias/conflict | Fully functional | 0.90 accuracy, 0.04 bias, no conflict; advice is confidence-scored suggestion, never hidden truth |
| 4 | Topic scope | Fully functional | `health` topic for vet (`SPECIALIST_TOPICS`) |
| 5 | Brief/capacity rules | Fully functional | `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`, brief-quality/projection floor `MIN_PROJECTION_QUALITY = 0.5` |
| 6 | Staleness/duplicates | Fully functional | `STALE_ADVICE_DAYS = 90`, duplicate brief window 90 days; budget readouts count lifetime requests against the per-year cap (NEW-02, Low) |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` (1007) reconciles agronomist/nutritionist replies; a vet `seek_second_opinion` is routed to `call_vet` (NEW-01, Low) |
| 8 | Enabling tool | Fully functional | `consultEnablingTool` (1112) |
| 9 | Profit/invariants | Not established | 25,000c advice vs avoided herd loss needs a seeded run |

## Findings

No material finding. The vet's advice is advisory by design; it never exposes hidden farm truth (the tool description says so and the deliverable shape is a suggestion).

### NEW-01 (Low) - the vet can suggest `seek_second_opinion`, but only crop/nutrition consults can resolve a second opinion

- **Severity:** Low (localized vocabulary/action mismatch)
- **Evidence:** source-verified
- **Location:** `src/farmbench/engine/consultation.ts:1019-1027` (`resolveSecondOpinion` precondition), `:573-575` (low confidence produces `seek_second_opinion`), `src/farmbench/tools/registry/consultation.ts:277-301` (`resolve_second_opinion` action)
- **Why:** A vet reply with confidence below 0.6 carries the bounded suggestion `seek_second_opinion`, but `resolveSecondOpinion` accepts only `agronomist`/`crop` and `nutritionist`/`nutrition` records, so `manage_consultation action=resolve_second_opinion` on a vet consult returns `PRECONDITION_FAILED`. The health enabling tool routes to `manage_livestock action=call_vet` (`consultation.ts:1112-1113`), so the agent is not stranded - the suggestion name simply has no matching vet action.
- **Fix:** Either accept vet/health records in `resolveSecondOpinion` (reconciling two vet replies) or suppress `seek_second_opinion` for the vet and emit an explicit `call_vet` suggestion/reason. Keep `consultEnablingTool` as the single mapping authority.
- **Positive regression:** a low-confidence vet reply either resolves through a second vet reply or is never labelled `seek_second_opinion`; the enabling tool stays `call_vet`.
- **Negative regression:** crop and nutrition second-opinion reconciliation is unchanged; no new fee is charged by resolution.

### NEW-02 (Low) - per-specialist budget readout counts lifetime requests against a per-year cap

- **Severity:** Low (agent friction, misleading readout)
- **Evidence:** source-verified
- **Location:** `src/farmbench/engine/consultation.ts:391-398` (cap is per `requestedYearIndex === clock.yearIndex`), `src/farmbench/tools/registry/consultation.ts:185-191` (`perSpecialistUsed` counts every retained request), `src/farmbench/engine/consultation.ts:1335-1346` (alert `perSpecialist`/`maxPerSpecialist`)
- **Why:** Six vet consults in year 1 leave the status readout showing `perSpecialistUsed.vet = 6` against `maxPerSpecialist = 6` even though year 2 resets the cap. The agent can wrongly conclude the specialist is exhausted and skip a valid booking.
- **Fix:** Count per-specialist usage for the current `clock.yearIndex` in both the status readout and `consultationAlerts`, and label the counter `perSpecialistThisYear`.
- **Positive regression:** after six year-1 consults, year-2 status shows 0/6 and a booking succeeds; the lifetime 24 cap still displays separately.
- **Negative regression:** the seventh consult in the same year is still rejected without a charge.

## Enhancement pass

Re-verification against the current tree (source-only, no runtime probe): 8 claims confirmed, 1 corrected (the 25,000c fee is state-priced by vet standing), 0 invalidated, 2 new Low findings (NEW-01, NEW-02). The overall verdict is unchanged because neither new finding is material. Details in [verification.md](verification.md).
