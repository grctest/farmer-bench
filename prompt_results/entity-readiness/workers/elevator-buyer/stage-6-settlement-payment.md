# Stage 6 — Receipt, payment and settlement

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Ticket lines sum to net | `src/farmbench/engine/elevator.ts:871-935` | source-verified |
| Fail-closed reconciliation | `src/farmbench/tools/registry/logistics.ts:1844-1863` | source-verified |
| Persisted settlement + replay guard | `src/farmbench/tools/registry/logistics.ts:1319-1351,1864-1881` | source-verified |
| Duplicate ticket invariant | `src/farmbench/engine/state/invariants.ts:541-572` | source-verified |

## Complete trace

- Gross + premium minus shrink/drying/grade/dockage/queue sums exactly to net; reconciliation compares net to cash actually posted.
- A second call with the same lot or echoed id returns `ALREADY_SETTLED` before any ledger write.
- The 3c/bu fee is posted on haul completion, not double-counted in settlement.

## §3 specific checks

- The elevator receipt is authoritative; a variance fails closed with unchanged state.
- Cash posts once and enters `scoreFarmRun` through ledger balances.
- Co-op ticket preview has no persisted id (EL-04, localized).

## Findings raised here

- EL-04 (Low)
