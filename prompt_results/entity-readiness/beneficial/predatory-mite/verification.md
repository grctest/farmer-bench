# Verification - predatory mite release

## Method

Source-first audit of the current tree (`src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/agronomy.ts`):

- Profile: `targetPestIds: ['corn_rootworm']`, 0.25 efficacy, 2,000c/acre, 28 days.
- The prompt's header (read directly from `prompts/plan-prompt/beneficial-04-predatory-mite.md`) names gray_leaf_spot as the target.
- Suppression floor 0.4; shared release/cap/ledger/seam machinery.

## Not verified

- Whether gray_leaf_spot exists as a targetable entity elsewhere in the pest model (it is a disease profile in `PEST_PROFILES`), so the mismatch could be a naming issue rather than a missing capability.
- Any runtime effect or economic outcome (no probe).
