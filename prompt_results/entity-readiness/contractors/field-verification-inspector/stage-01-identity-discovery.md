# Stage 1 - Identity, service ID and discovery

Verdict: **Partially functional.** Both tools are exposed once and the schema admits all eight kinds, but there is no inspector identity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `verify_field` registered once | `registry/scheduler.ts:603` | source-verified |
| `verify_ecosystem_credits` registered once | `registry/advanced-systems.ts:2052` | source-verified |
| Eight check kinds in the schema enum | `state/foundation-seams.ts#VERIFY_CHECK_KINDS:60-69`; schema `checkKind` enum at `registry/scheduler.ts` | source-verified |
| Work-order id required through aliases | `WORK_ORDER_ID_PROPERTIES` / `WORK_ORDER_ID_ANY_OF` (`registry/scheduler.ts` schema) | source-verified |
| Agent can discover kinds before filing | tool description lists all eight; invalid kind returns `validCheckKinds` | source-verified |
| No shadow registration | per-name grep = 1 each | source-verified |
| No named inspector identity | no descriptor; standalone audits use `STANDALONE-AUDIT` | source-verified |

## Trace

`TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `verify_field` schema -> handler -> `evaluateVerificationCheck`/`recordVerificationOutcome`.

## Notes

- The missing inspector is a discovery gap (VER-06), not a hidden second registration.
