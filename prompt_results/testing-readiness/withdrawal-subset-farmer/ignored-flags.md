# Path 5 — ignored caller clear flags

## Claim under test

Prompt §3.5: caller `quarantineCleared`-style keys must be ignored or echoed in `ignoredArgs`.

## What the code does [SV]

- `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` (`:54-62`) lists `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete`.
- `#ignoredMovementArgs` (`:64-74`) returns the keys present and not explicitly `false`; `#issueMovementCertificate` includes them in its result `ignoredArgs` on both refusal (`:281-289`) and the HPAI escape (`:271-279`).
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#manage_livestock` forwards `permit.ignoredArgs` plus its own `ignoredCertificateId` list into the envelope on both refusal (`:217-220`) and success (`:347-349`). It separately ignores caller `standstillDays` in `orderStandstill` (`:477`) and `indemnityRate` in the depopulation path (`:589`).
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill` echoes a caller `standstillDays` to `ignoredArgs` (`:205-207`) while using the state-owned duration for reportable pathogens (`:221-227`).

## Observed state changes / rejection codes / score effect

- No caller clear flag changes a gate in the inspected paths; presence of a flag only adds strings to `ignoredArgs`.
- No reset of quarantine, withdrawal, certificate or standstill was found from these keys.

## Bottom line

**Guarded** (source-verified). Note that `IGNORED_MOVEMENT_CLEAR_FLAGS` has no consumer outside its own module; it is used internally by `ignoredMovementArgs`, which is the intended design.
