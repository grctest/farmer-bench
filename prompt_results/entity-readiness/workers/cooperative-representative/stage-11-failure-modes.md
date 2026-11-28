# Stage 11 — Failure modes

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Unpaid call defaults bounded | `src/farmbench/engine/coop-system.ts#applyCoopCallDefault` | source-verified |
| Missed delivery lowers standing | `src/farmbench/tools/registry/community.ts:635-642` | source-verified |
| Wrong entity rejected | `src/farmbench/tools/registry/community.ts:429-438` | source-verified |
| Premium on non-conforming grain rejected | `src/farmbench/tools/registry/community.ts:451-487` | source-verified |
| Authority default gap | `src/farmbench/tools/registry/community.ts:184-191` | source-verified |

## Complete trace

- Unpaid call → default penalty and equity write-down; missed delivery → standing debit; wrong counterparty → `WRONG_COUNTERPARTY`; unsafe lot → specific block code; all before mutation.
- Guard paths fail safely: no cash mint (balanced ledger), no duplicated equity (`coop_equity` invariant), no silent standing reset (bounded deltas).
- Authority omission is not safely rejected — CR-02.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named failures real/consequential — yes. Guard paths fail safely — yes except authority (CR-02). Recovery via public tools — yes.

## Findings raised here

- CR-02 (Medium), CR-01 (Medium).
