# Stage 5 — Task assignment, review and delegation

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `donate` validates neighbour/lot/quantity | `src/farmbench/tools/registry/community.ts:1209-1249` | source-verified |
| Authority gate + default | `src/farmbench/tools/registry/community.ts:184-191` | source-verified |
| Rejection codes non-destructive | `src/farmbench/tools/registry/community.ts:173-208` | source-verified |
| Alias normalization | `src/farmbench/tools/registry.ts:310-316` | source-verified |
| Sale-handler relabel guard | none in `trade_with_neighbour` (`community.ts:726-756`) | source-verified |

## Complete trace

- `donationPreconditions` checks kind, authority, phase and replay before any mutation; rejection returns unchanged state with `INVALID_COUNTERPARTY`/`NO_AUTHORITY`/`INTAKE_CAPACITY_EXCEEDED`/`DUPLICATE_DONATION`.
- Authority defaults to owner when omitted (FB-03).
- A caller can route the same lot through `trade_with_neighbour` as a sale (FB-01); no relabel guard exists.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Rejected donation rolls back — yes. Aliases normalize — yes. Authority — degraded (FB-03). False-sale guard — FB-01.

## Findings raised here

- FB-01 (High), FB-03 (Low).
