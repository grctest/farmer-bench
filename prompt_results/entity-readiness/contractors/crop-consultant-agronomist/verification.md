# Verification - crop consultant / agronomist

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.agronomist` (15,000c, 3 days, 0.86, 0.12, conflict true); shared caps, brief rules, staleness, second opinion and enabling-tool helpers.
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry.
- `lat.md/tool-catalog.md`: advisory, confidence-scored replies.

## Not verified

- Runtime dispatch and the exact advice-quality model.
- Any economic outcome (no probe).
