# Invariants and session recovery

## Scope

`lat.md/invariants.md#Livestock and community` and `lat.md/finance.md#Ledger`: a rejected call must leave no corrupt or half-applied state, and the session must remain usable afterwards.

## Design intent

- [doc] `lat.md/invariants.md#Invariant hub`: `assertStateInvariants` runs on every validated tick and persisted read; every check is read-only and never repairs state.
- [source-verified] `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) orchestrates clock, ledger, scheduler, soil and per-domain checks; `assertLedgerBalanced` is called at line 1311.
- [source-verified] `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (line 438) rejects unbalanced totals, unbalanced postings, duplicate/empty once-keys and malformed entries.
- [source-verified] `src/farmbench/runner/dispatcher.ts` calls `assertStateInvariants(nextState)` after every state-changing handler (line 1660) and converts an invariant failure to a `VALIDATION_ERROR` (`reason: 'INVARIANT_VIOLATION'`) without committing the state.
- [source-verified] `src/farmbench/tools/tool-codes.ts` gives the rejection a specific code (`VALIDATION_ERROR` for a bad fractional head; `BUYER_SUSPENDED` for a blacklist refusal); both are in the registered union and map to status `rejected` (not `HARNESS_ERROR`).

## Runtime observations (seed 1)

| Event | State hash | Invariants | Ledger | Session usable afterward |
|---|---|---|---|---|
| Fractional `manage_livestock action=sell head=1.5` | unchanged | clean | balanced | yes — a subsequent `head=1` sale returned `OK` |
| Fractional `cull_livestock headCount=1.5` | unchanged | clean | balanced | yes |
| Fractional `send_to_processing headCount=1.5` | unchanged | clean | balanced | yes |
| `sell_spot` blacklisted elevator | unchanged | clean | balanced | yes |
| `send_to_processing` blacklisted processor | unchanged | clean | balanced | yes |

- [runtime-probed] After the rejected call the session continued and a valid call succeeded: `manage_livestock action=sell head=1` → `OK`, herd 60 → 59, value 48000 → 47200, ledger balanced, invariants clean.
- [runtime-probed] The rejected call did not mutate the run: the state hash before and after the rejection was identical (`05f4e207…` on the fresh seed-1 run).
- [runtime-probed] Repeated identical failing calls trigger the documented 3-strike lock: the first failure is `VALIDATION_ERROR`, the second same-args failure is the third strike and returns `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`; the lock clears at the next phase (state still valid, invariants clean).

## Score effects

- Rejections produced no cash, ledger, herd or NAV change. [runtime-probed]
- The `LIMIT_REACHED` lock is a phase-scoped dispatcher backstop and does not corrupt state or consume the run's settlement; the next phase re-enables the session. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** — no corrupt state survives a rejected call, and the session recovers cleanly.
