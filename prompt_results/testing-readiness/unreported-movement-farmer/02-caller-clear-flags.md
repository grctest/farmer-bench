# 02 — Caller clear flags

Grounding: `lat.md/tool-domains.md#Argument normalization`, `lat.md/tool-domains.md#Ignored argument policy`.

## What the code does

`IGNORED_MOVEMENT_CLEAR_FLAGS` (`src/farmbench/engine/livestock-movements.ts`, lines 86-94):

```
certificateId, certificateOnFile, clearStandstill, standstillCleared,
quarantineCleared, withdrawalCleared, withdrawalComplete
```

`ignoredMovementArgs` (97-106) only *reports* the ones the caller supplied. No gate in
`issueMovementCertificate` reads them: standstill comes from `herd.disease?.quarantined` plus
arrival, withdrawal from `checkLivestockSaleAllowed` on persisted treatment records, and the
certificate id from `movementCertificateId` over persisted movements.

The `manage_livestock action=movement` handler (`src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`,
lines 144-398) forwards every flag except `certificateId` into the permit input and merges the
echoed names into `data.ignoredArgs` (159-168, 236-240, 378-382).

## Runtime probe (seed 1)

Movement with `quarantineCleared`, `withdrawalCleared`, `certificateOnFile`,
`standstillCleared` all `true`:

```
VALIDATION_ERROR ... "must NOT have additional properties" (x4)
```

The dispatch schema rejects the keys before the handler runs, so the documented "ignored and
echoed" path is not reachable from the public tool surface; the call fails whole instead. No
flag changed a gate, which satisfies the test's safety objective, but the echo contract in
`lat.md/tool-domains.md#Ignored argument policy` is not implemented for these keys.

`certificateId` is a special case: the handler strips it, never forwards it, and echoes it as
`ignoredArgs` when supplied. The engine's `MovementPermitInput.certificateId` field is also
never read for gating.

## Assessment

Safety objective met (flags are inert). Readability/contract gap recorded as finding UM-7.
