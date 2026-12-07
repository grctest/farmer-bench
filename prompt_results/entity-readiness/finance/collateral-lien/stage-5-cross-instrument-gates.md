# Stage 5 - Cross-instrument gates

## Evidence matrix

| Gate | Enforcement | Source | Evidence |
|---|---|---|---|
| Pledged asset sale | `lienSaleGuard` at 17 direct sites + fish wrapper | see README list | source-verified |
| Fish lots | derives collateral from lots actually sold; ignores caller lot id | `engine/lender.ts:834-844` | source-verified |
| Forward delivery | guard per candidate lot | `engine/marketing-contracts.ts:1129-1136` | source-verified |
| Night limit fill | guard in Night limit-order path | `engine/market-system.ts:1425` | source-verified |
| Covenant `no_collateral_sale_without_consent` | evaluated with the other covenants | `engine/lender.ts:518-523` | source-verified |
| Insurance-maintained | covenant | `engine/lender.ts:512-517` | source-verified |

## Trace

The same marker set gates grain, equipment, livestock, storage, manure, leases, perennial blocks, machinery auction, logistics, contracts and fish. The fish path deliberately ignores the caller-supplied lot id so a pledged lot cannot be laundered through an unpledged id. No unguarded production call site was found in the `rg` enumeration.

## Limitation

Exhaustiveness cannot be proved by grep: a sale outlet that simply never calls the guard would not appear. The enumeration is evidence, not proof. No missing outlet was identified.

## Stage verdict

**Fully functional.** The shared guard is authoritative across the enumerated outlets.
