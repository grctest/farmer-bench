# Stage 7 — Food safety and traceability

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `lotConsumptionBlock` | `src/farmbench/engine/food-safety.ts` | source-verified |
| Specific refusal codes | `src/farmbench/engine/community.ts:310-316` | source-verified |

## Complete trace

- Hold, withdrawal, residue, traceability and soundness are read from the actual lot, not a caller label.
- Violations return specific codes with enabling tools (`record_chain_audit`, `manage_storage`, withdrawal wait).
- Lot status and donation records are observable through `get_community`/`buildObservation`.

## §3 specific checks

- A residue-held or untraceable lot cannot be donated.
- A violated gate is non-destructive with a recovery path.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
