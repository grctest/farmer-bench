# Veterinarian (`vet`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-10-veterinarian.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`SPECIALISTS.vet = { label: 'Veterinarian', costCents: 25_000, lagDays: 2, accuracy: 0.9, bias: 0.04, conflict: false }` (`src/farmbench/engine/consultation.ts`) - every prompt-cited term matches.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Specialist identity/discovery | Fully functional | `SPECIALISTS` table, `isSpecialistId`, `SPECIALIST_TOPICS`; `manage_consultation` tool |
| 2 | Fee and lag | Fully functional | 25,000c charged on request; reply after `lagDays` through `advanceConsultationNight` (527) |
| 3 | Accuracy/bias/conflict | Fully functional | 0.90 accuracy, 0.04 bias, no conflict; advice is confidence-scored suggestion, never hidden truth |
| 4 | Topic scope | Fully functional | `health` topic for vet (`SPECIALIST_TOPICS`) |
| 5 | Brief/capacity rules | Fully functional | `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`, brief-quality/projection floor `MIN_PROJECTION_QUALITY = 0.5` |
| 6 | Staleness/duplicates | Fully functional | `STALE_ADVICE_DAYS = 90`, duplicate brief window 90 days |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` (1007) |
| 8 | Enabling tool | Fully functional | `consultEnablingTool` (1112) |
| 9 | Profit/invariants | Not established | 25,000c advice vs avoided herd loss needs a seeded run |

## Findings

No material finding. The vet's advice is advisory by design; it never exposes hidden farm truth (the tool description says so and the deliverable shape is a suggestion).
Method: [verification.md](verification.md).
