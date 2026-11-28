# Stage 7 — Safety, food-safety and traceability

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `lotConsumptionBlock` gate on donation lot | `src/farmbench/tools/registry/community.ts:1266-1279` | source-verified |
| `neighbourSaleBlock` residue/trace gates | `src/farmbench/engine/community.ts:325-379` | source-verified |
| `chainAuditReport` traceability | `src/farmbench/engine/chain-audit.ts` | source-verified |
| Specific enabling tools on rejection | `src/farmbench/engine/food-safety.ts`, `community.ts:325-379` | source-verified |

## Complete trace

- Product donation requires sound, traceable, non-residue-held lot; honey/finished goods use withdrawal/traceability gates; rejection codes name the enabling tool (`record_chain_audit`, `dry_batch`, etc.).
- Gates are evaluated from persisted state after lot resolution, so a caller cannot swap in a sound label.
- Safety failure does not improve standing — `commitDonation` not reached.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Unsafe/untraceable lot cannot be donated — yes. Observable before donation — via `get_community`/lot status. Non-destructive rejection — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
