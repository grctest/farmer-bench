# Stage 6: Gate independence

**Auditor question.** Fail each gate in turn; every failure must block the premium, not just warn.

## Design claim

No single gate may be advisory.

## Source-verified evidence

`specialtyIdentityGates` sets each gate from persisted evidence and `allMet` is the AND of all of them (`:1173-1179`); `passedSpec = usesPersistedGates && gates?.allMet === true` (`markets-specialty.ts:1262`). The settlement path returns before pricing when `!gates.allMet` (`:1187-1258`), and `market-system.ts:1171` blocks the lot independently. `usesPersistedGates` requires a contract or persisted lot/field identity, so a lot with no identity earns no IP premium — fail-closed by default.

## Runtime / artifact evidence

Source-verified AND chain; no per-gate runtime probe was executed.

## Verdict

**WORKS — each gate independently blocks the premium.**

## Fix

Add a table-driven test that flips each gate false and asserts `INVALID_SALE`/`IDENTITY_GATES_FAILED`.

