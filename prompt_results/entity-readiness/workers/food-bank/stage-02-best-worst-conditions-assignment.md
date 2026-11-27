# Stage 2 — Best/worst conditions and donation assignment

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `resolveDonationLot` | `src/farmbench/engine/community.ts:261-271` | source-verified |
| `neighbourSaleBlock`/`lotConsumptionBlock` | `src/farmbench/engine/community.ts:325-379; src/farmbench/tools/registry/community.ts:1266-1280` | source-verified |

## Complete trace

- Product branch resolves a real lot, validates integer quantity/inventory, checks preconditions, capacity and safety before mutating inventory.
- Unsafe/held/untraceable/residue-failed lots are rejected with a specific code and enabling tool; state unchanged.
- Sound unsellable lots accept and grant +8 standing.

## §3 specific checks

- The donation path reads lot quality and neighbour record before accepting.
- Worst conditions are rejected rather than silently accepted.

## Findings raised here

- FB-01 (High)
