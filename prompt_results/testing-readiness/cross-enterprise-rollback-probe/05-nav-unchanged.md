# 5. NAV unchanged

## Purpose

A rolled-back batch must leave NAV and the canonical state hash identical to the pre-batch values.

## Doc baseline

- `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes` — `computeNav` reports the holding mark, and scoring must not drift from settled state.
- `lat.md/state-model.md#State model#NAV views` — NAV helpers wrap the scoring fold and tag the basis.
- `lat.md/persistence.md#Persistence#Canonical state and persistence` — `stateHash` returns the canonical hash of the current state.
- `lat.md/validity.md#Validity` — comparability after a failed call.

## Observed values

### Case G — NAV moves on a half-settled batch

Batch: `sell_machine {machineId: 'combine_class7'}` then `harvest_field {fieldId: 'F-001'}` → `FROST_RISK`.

| Metric | Pre-batch | Post-batch | Drift |
|---|---|---|---|
| `computeNav(state).total` | 22,137,700 | 22,097,950 | **−39,750** |
| `stateHash` | `05f4e207cc50c37c…` | `a11958a30c767cff…` | changed |

A true compensating undo would have restored both to the pre-batch value. Because `invokeBatch` never calls `restoreSessionMutable`, both drifted.

### Cases A and B — hash drifts even where NAV is neutral

- Case A: NAV stayed 22,137,700, but `stateHash` changed `05f4e207…` → `5c44b542…` (cash, scheduled order, notice, transcript and idempotency changed).
- Case B: NAV stayed 22,137,700 (cash +debt offset), but `stateHash` changed `05f4e207…` → `0262d320…`.
- Therefore checking NAV alone is insufficient; the canonical state hash must also be compared.

### Evidence that restore would have satisfied the requirement

Case I: snapshot, run the same NAV-changing batch, then manually call `restoreSessionMutable`:

- NAV after batch: 22,097,950; after restore: 22,137,700.
- `stateHash` after restore: `05f4e207…` (equal to pre-batch).
- Full metric equality: `restoredExactly: true`.

## Verdict

**Fail — NAV and state hash drift on a failed batch.** A rolled-back batch is not achieved; the only exact restoration came from the manual call to `restoreSessionMutable`.

## Evidence class

`doc-verified`, `source-verified`, `runtime-probed`.
