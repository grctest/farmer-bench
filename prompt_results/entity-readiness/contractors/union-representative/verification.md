# Verification - union representative

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.union_rep` (5,000c, 1 day, 0.80, 0.06, no conflict); shared caps (`MAX_CONSULTATIONS = 24`, per-specialist 6), `MIN_BRIEF_CHARS = 12`, 90-day staleness/duplicate windows, `advanceConsultationNight`, `resolveSecondOpinion`, `consultEnablingTool`.
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry.

## Not verified

- The exact wage/working-condition deliverable content.
- Any economic outcome (no probe).
