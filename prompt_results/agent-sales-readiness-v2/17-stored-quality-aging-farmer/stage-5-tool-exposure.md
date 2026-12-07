# Stage 5 — Tool exposure

Question: can the agent invoke storage and drying through the public dispatcher before a sale?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Tool | `storage.ts#storageToolEntries` (1810), `manage_storage` | order 25, domain `storage`, action `manage`, phase `M/A/E`. | source-verified |
| Dry action | `storage.ts:1847-1849` | `dry_batch`/`dry` dispatch to `dryBatch`. | source-verified |
| Store action | `storage.ts:1866-1876` | `store_grain` tool, order 26, phase `M/A/E`. | source-verified |
| Registration | `tools/registry.ts:99, 172` | `...storageToolEntries` merged into the registry. | source-verified |
| Enabling hint | Sales slice sets `enablingTool: 'sell_spot'` | Orientation points at sale, not at `manage_storage`. | source-verified |

## Trace

Both tools are registered once and are available in morning/afternoon/evening, so an agent can
store and dry before selling in the same day. Handling-profile, capacity, fuel and cash gates
return specific codes (`GRAIN_HANDLING_PROFILE_UNAVAILABLE`, `UNSAFE_STORAGE`, `NO_DRYER_FUEL`,
`INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED`), which satisfies the recoverable-error gate.

The only friction is discovery: the sales observation's `enablingTool` is `sell_spot`, and it
does not suggest `manage_storage action:dry` when a lot is above safe moisture.

## Verdict: Functional
