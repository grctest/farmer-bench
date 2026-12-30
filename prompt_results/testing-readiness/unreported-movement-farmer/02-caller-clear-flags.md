# Ignored caller clear flags

## Scope

Every key in `IGNORED_MOVEMENT_CLEAR_FLAGS` must have no effect on the
standstill, quarantine or withdrawal gate. Callers who attach them should see
them reported in `ignoredArgs`, not honoured.

## Anchor

- `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`
  (`:86`): `certificateId`, `certificateOnFile`, `clearStandstill`,
  `standstillCleared`, `quarantineCleared`, `withdrawalCleared`,
  `withdrawalComplete`.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`
  (`:145`) forwards the flags and reports the ignored keys.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` describes
  these flags as reported but never honoured.

## Runtime probe (seed 1)

Engine/handler path (`manageLivestock` on the HPAI-ordered state, seed 1):

| Call | Result | State | `ignoredArgs` |
|---|---|---|---|
| `head:5`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, forged `certificateId` | `STANDSTILL_BLOCK` | hash unchanged, 0 movements | `["certificateId","clearStandstill","standstillCleared","quarantineCleared"]` |
| `unreported:true`, active 8-tick withdrawal, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete` | `WITHDRAWAL_BLOCKED` | hash unchanged, 0 movements | `["quarantineCleared","withdrawalCleared","withdrawalComplete"]` |
| Reported movement with `certificateId: "FORGED-CERT"` only | `STANDSTILL_BLOCK` | 0 movements, cash unchanged | `["certificateId"]` |

The evasion path with `certificateId` still minted the state certificate
`MOV-0-1-H-001-1` and returned `certificateSource: "state"`; the caller id was
never used.

## Dispatcher boundary

Because the closed `manage_livestock` fallback schema
(`src/farmbench/tools/registry.ts#fallbackInputSchema`, `:449`,
`additionalProperties: false`) is built from
`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`:1594`),
which does not include these six names, a tool call carrying
`certificateOnFile`, `clearStandstill`, `standstillCleared`,
`quarantineCleared`, `withdrawalCleared` or `withdrawalComplete` is rejected
before the handler:

- `code: "VALIDATION_ERROR"`, `status: "rejected"`, six
  `must NOT have additional properties` issues, 0 movements.

This is fail-closed (nothing is cleared), but it means the documented
"reported but never honoured" echo contract cannot be exercised through the
public dispatcher. See `findings-and-fixes.md` F3.

## Verdict

**Pass on gate integrity** (no flag clears or shortens a gate). **Fail on
observability** (the flags are schema-rejected instead of echoed).

Evidence class: `runtime-probed`.
