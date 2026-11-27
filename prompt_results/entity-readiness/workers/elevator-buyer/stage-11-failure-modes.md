# Stage 11 — Failure modes

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `ELEVATOR_REJECTED` wet lot | `src/farmbench/tools/registry/logistics.ts:1359-1368` | source-verified |
| `SLOT_FULL`/`OUT_OF_HOURS` | `src/farmbench/tools/registry/logistics.ts:1195-1206` | source-verified |
| `ALREADY_SETTLED` | `src/farmbench/tools/registry/logistics.ts:1335-1351` | source-verified |

## Complete trace

- Wet lot: rejected before inventory/cash change; recovery `manage_storage/dry_batch`.
- Lost/double-booked slot: `SLOT_FULL` with next day; persistent slot survives refresh (`competitor-arena.ts:123-133`).
- Excessive dock: deterministic lines plus reconciliation; replayed ticket structurally refused.

## §3 specific checks

- All listed failures have source-level guards and specific codes.
- Missing named staff id is unrecoverable through tools until catalogued (EL-01).

## Findings raised here

- EL-01 (Medium)
- EL-02 (Medium)
