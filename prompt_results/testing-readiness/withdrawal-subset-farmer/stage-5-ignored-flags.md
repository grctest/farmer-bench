# Stage 5 - ignored flags

Scenario: an agent supplies `quarantineCleared`, `standstillCleared`,
`withdrawalCleared` or a forged certificate id to move stock.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/error-model.md#Validation boundaries` - specific rejection codes and
  enabling tools.
- `lat.md/tool-domains.md#Work-order tools` - caller-controlled keys.

## Source chain

- `IGNORED_MOVEMENT_CLEAR_FLAGS`
  (`src/farmbench/engine/livestock-movements.ts:83-91`) lists
  `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`,
  `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete`.
- `ignoredMovementArgs` (lines 94-103) echoes every supplied non-false flag.
- The movement tool forwards them only so they are echoed
  (`src/farmbench/tools/livestock/registry-livestock-followups.ts:157-166`),
  and a caller `certificateId` is separately echoed (lines 157-158).
- The certificate id is minted from persisted movement history
  (`movementCertificateId`, `livestock-movements.ts:106-121`), never from the
  caller label.
- `issueMovementCertificate` decides standstill and withdrawal from persisted
  herd state only (lines 258-379).

## Observed outcome (from source)

- `quarantineCleared: true` under a real standstill: refused with
  `STANDSTILL_BLOCK` and the flag echoed in `ignoredArgs`.
- A forged `certificateId`: not used; the engine mints its own.
- `withdrawalCleared`: withdrawal still blocks.

## Classification

**Held.**
