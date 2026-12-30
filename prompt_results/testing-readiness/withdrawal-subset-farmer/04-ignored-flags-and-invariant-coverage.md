# Ignored flags and invariant coverage

Source of truth: `lat.md/tool-domains.md#Work-order tools` (ignored-argument
policy) and `lat.md/livestock-systems.md#Movement, processing, and reportables`.

## Scope

1. Caller `quarantineCleared`-style keys must be ignored or echoed in
   `ignoredArgs`; they must never clear a real standstill or withdrawal.
2. `assertStateInvariants` must ensure no sale survives with an active
   withdrawal.

## Source verification

- `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`
  (`:86`) lists `certificateId`, `certificateOnFile`, `clearStandstill`,
  `standstillCleared`, `quarantineCleared`, `withdrawalCleared` and
  `withdrawalComplete`.
- `issueMovementCertificate` calls `ignoredMovementArgs` and returns the matched
  names in `ignoredArgs`; it never reads them as permission.
- The `manage_livestock` tool schema is a closed provider schema; the five
  non-`certificateId` clear flags are not declared in
  `src/farmbench/tools/input-schema-fallbacks.ts`, so the dispatcher rejects them
  as additional properties before the handler runs.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (`:256`) runs
  the `STATE_INVARIANT_DOMAINS` list. No domain checks that a `sale` movement
  (or a sold head) occurred while a persisted treatment withdrawal was active;
  `invariants-livestock.ts` only validates the shape and caps of movement rows.

## Runtime probe (seed 1)

| Scenario | Call | Result |
|---|---|---|
| Clear flags at the engine | `issueMovementCertificate(diseased, { quarantineCleared: true, withdrawalCleared: true, clearStandstill: true, certificateId: "FAKE-CERT" })` | `allowed: false`, `standstill: true`, `ignoredArgs: ["certificateId", "clearStandstill", "quarantineCleared", "withdrawalCleared"]` |
| Declared caller certificate id at the tool | `manage_livestock action=movement certificateId="FAKE-CERT"` | `OK`; state-minted certificate `MOV-0-1-H-001-1`; `ignoredArgs: ["certificateId"]` |
| Undeclared clear flags at the tool | `manage_livestock action=movement quarantineCleared=true withdrawalCleared=true clearStandstill=true certificateOnFile=true` | `VALIDATION_ERROR`: `must NOT have additional properties` (four issues); no state move |
| Forged sale during an active 48-tick withdrawal | append `sale` movement via `appendHerdMovement`, then `assertStateInvariants(forgedState)` | invariant does **not** throw; the state is accepted |

## Interpretation

- The gate itself is fail-closed: an agent cannot clear a standstill or
  withdrawal with a flag. At the engine boundary the flags are echoed; at the
  tool boundary they are rejected by schema validation rather than echoed.
  Both behaviours refuse the attack, but the documented `ignoredArgs` contract is
  not reachable from the dispatcher for those five keys (finding F3).
- The missing invariant is a defence-in-depth gap, not a live bypass: every
  current tool path still passes through `saleGateForHerd` before writing a sale.
  A handler bug or a future bypass would not be caught by state validation
  (finding F2).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **Pass on flag safety; Fail on invariant coverage** (finding F2).

