# 05 - Recovery after rejection

## Intent (docs)

`lat.md/error-model.md#Validation boundaries`: boundary failures become explicit
rejections, never partial state. `lat.md/tool-domains.md#Result codes`: domain rejections
carry stable codes and `toolStatusForCode` maps them to `rejected`.

## Source truth

All the mutation handlers inspected return the original `state` alongside a failure code
before any write:

- `delegateWorkOrder` returns `{ ok: false, code }` with no state, and the tool handler
  forwards the original state on rejection (`src/farmbench/tools/registry/delegation.ts:291-303`).
- `setSpendLimit` returns `{ ok: false, state, code }` for unknown worker, invalid limit and
  `AUTHORITY_EXCEEDED` (`src/farmbench/engine/workforce.ts:881-893`).
- `planChore` returns `ok: false` with a code before the tool writes any task/audit/seam
  (`src/farmbench/tools/registry/labor.ts:1254-1267`).

## Runtime probe

Delegating a 1,000-acre order under a 100,000c limit:

```
{"ok":false,"code":"APPROVAL_REQUIRED","stateChanged":false}
```

## Assessment

Pass. The rejection is a domain code (not a harness error), the session state is unchanged,
and no half-written operator binding or ledger entry survives. The same call succeeds after
raising the limit, so the rejection is recoverable without a restart.
