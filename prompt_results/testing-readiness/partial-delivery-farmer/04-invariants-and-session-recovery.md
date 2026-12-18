# Surface 4 - invariants and session recovery

Design: `lat.md/invariants.md#Invariant hub`, `lat.md/finance.md#Ledger`,
`lat.md/error-model.md#Validation boundaries`.

## Authorities

- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (line 438) is called by the
  invariant hub at `state/invariants.ts:1234`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 127) is the
  single fail-fast gate.
- `src/farmbench/tools/tool-codes.ts` owns the canonical result vocabulary; a handler
  input guard returns `VALIDATION_ERROR` with the original state rather than throwing a
  harness fault (`lat.md/error-model.md#Validation boundaries`).

## Runtime probe (seed 1)

- `assertLedgerBalanced(openingLedger)` -> passes.
- `assertStateInvariants(openingState)` -> passes.
- Real play session: `get_finance` -> `manage_livestock {action:'sell', herdId:'H-001', head:1.5}`
  -> `get_finance` -> `get_herd_status`:
  - the sale returned `{"ok":false,"code":"VALIDATION_ERROR","data":{"head":1.5,"headCount":60}}`;
  - cash stayed 10,000,000c and debt 0c;
  - the next read succeeded, so the session stayed usable and no half-applied mutation
    was left behind.

## Verdict

Rejections are atomic: the handler validates before writing, the dispatcher commits a
replacement state only on success, and the ledger and invariant hub both pass before and
after. No corrupt state survived the rejected call.
