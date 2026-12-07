# Verification - veterinarian

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.vet` (25,000c, 2 days, 0.90, 0.04, no conflict), `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`, `MIN_BRIEF_CHARS = 12`, `STALE_ADVICE_DAYS = 90`, `CONSULT_TOPICS`/`SPECIALIST_TOPICS`, `requestConsultation` (306), `advanceConsultationNight` (527), `resolveSecondOpinion` (1007), `consultEnablingTool` (1112).
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry with alias `request_consultation`.
- `lat.md/tool-catalog.md`: consultation replies are advisory, confidence-scored suggestions, never hidden farm truth.

## Not verified

- Runtime dispatch and the exact advice-quality model.
- Any economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
