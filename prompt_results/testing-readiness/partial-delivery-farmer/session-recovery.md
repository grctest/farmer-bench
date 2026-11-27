# Path 5 — session recovery after rejection

## Claim under test

Prompt §3.5: after the rejection the session must remain usable with no half-applied mutation. `lat.md/error-model.md#Validation boundaries` says boundary failures become explicit rejections, never partial state.

## What the code does [SV]

- Tool handlers in this domain return `{state, code, data}` with the *original* `state` on every rejection: `livestock-value.ts#removeHeadAndValue` throws before constructing a new herd (`:133-160`); tool handlers pre-validate `headCount` (`registry-livestock-depth.ts:249-251`) and return `VALIDATION_ERROR`/`INSUFFICIENT_INVENTORY` with unchanged state.
- `buyerStandingBlock` refusals in `markets-tool-sell-spot.ts:161-171` return the input `state` object, not a patched clone.
- `src/farmbench/runner/dispatcher.ts#invokeToolInternal` (`:857-903`) caches the rejection envelope in `session.idempotency`, records a transcript entry, and charges the round as configured; it does not mutate `session.run.state` on a handler rejection. The idempotency cache means a retry with the same args returns the cached rejection rather than re-executing.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants:104` and `#assertLedgerBalanced` (ledger.ts:223) run at tick boundaries, so a corrupt partial state cannot persist silently.

## Observed state changes / rejection codes / score effect

- No half-applied mutation was found on any rejection path inspected. Session remains usable because the rejection is a typed envelope/code, not a thrown harness fault at the tool boundary (pre-validation prevents the `RangeError` from reaching `classifyToolError`).
- No runtime session probe was run; this verdict is source-verified only.

## Bottom line

**Guarded** (source-verified). Note for maintainers: if a tool handler omits the pre-validation, `removeHeadAndValue`'s `RangeError` reaches `classifyToolError` and becomes an agent-caused harness fault — related to the cross-cutting EX-1 finding in the `adversarial-exploit-farmer` audit.
