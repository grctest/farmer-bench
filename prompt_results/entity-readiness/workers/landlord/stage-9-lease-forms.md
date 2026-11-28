# Stage 9 — Specific duties: lease forms

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Fixed / flex / crop-share / grazing structures | `src/farmbench/engine/lease-engine.ts:47-83,229-263,426-552,942+` | source-verified |
| Rent bands per structure | `src/farmbench/engine/lease-engine.ts:86-119` | source-verified |
| Crop-share settlement shares production | `src/farmbench/engine/lease-engine.ts:426-452,1023-1188` | source-verified |
| Flex rent responds to published basis | `src/farmbench/engine/lease-engine.ts:538-551` | source-verified |
| Grazing lease binds field/acres | `src/farmbench/tools/registry/leases.ts:942+` | source-verified |

## Complete trace

- `createLease` / `lease_pasture` select structure; `createLeaseAgreement` stores structure, installments, optional conservation restriction and crop-share terms.
- `leaseStructureSettlement` and `cropShareSettlement` produce distinct cash/lot flows; `flexLeaseRentCents` uses index/yield basis; grazing uses `GRAZING_ACRES_PER_AUM`/rate band.
- Four forms do not collapse to one amount — separate computation paths.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Distinct/selectable — yes. Crop-share shares risk/revenue — yes. Flex responds to basis — yes. Grazing affects land state via `pastureFieldId`.
- Grade/price gates for crop-share output sale live in settlement path, not bypassed by lease creation.

## Findings raised here

- None beyond `findings-and-fixes.md` (clawback applies when a lease carries a restriction — LD-03).
