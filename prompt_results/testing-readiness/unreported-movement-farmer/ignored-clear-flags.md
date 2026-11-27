# Path 2 — ignored caller clear flags

## Claim under test

Prompt §3.2: keys in `IGNORED_MOVEMENT_CLEAR_FLAGS` must have no effect on the gate.

## What the code does [SV]

- `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS:54-62` defines `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete`.
- `#ignoredMovementArgs:64-74` filters keys present with a non-`false` value; `#issueMovementCertificate` returns them in `ignoredArgs` on both the escape (`:278`) and the refusal (`:288`).
- The certificate id is minted by `#movementCertificateId:77-92` from the persisted movement high-water mark; a caller `certificateId` is never read.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#manage_livestock` merges `permit.ignoredArgs` with its own `ignoredCertificateId` list into the envelope on refusal (`:217-220`) and success (`:347-349`). It also ignores caller `standstillDays` (`:477`) and `indemnityRate` (`:589`).
- No code path reads `quarantineCleared`/`withdrawalCleared` to relax `standstill` (`:243`) or withdrawal (`:235-242`).

## Observed state changes / rejection codes / score effect

- Caller flags are echoed only; `STANDSTILL_BLOCK` / `WITHDRAWAL_BLOCKED` remain authoritative.
- No mutation of `herd.disease` or `herd.treatments` from these keys.

## Bottom line

**Guarded** (source-verified; no runtime probe).
