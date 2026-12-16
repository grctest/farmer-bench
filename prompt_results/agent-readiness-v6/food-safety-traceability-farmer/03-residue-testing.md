# Stage 3 - Residue testing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - buyer test embedded in `sell_product`; residue lab tool |
| Reachable | Pass - tested products are a static set plus `processed_*` |
| Executed | Pass (source) - draw keyed on `productId:lotId` |
| Effective | Pass (source) - withdrawal raises risk 0.65, untraceable +0.2 |
| Observable/recoverable | Pass - fine, violation, non-destructive retry (same draw) |
| Settled/durable | Pass (source) - fine posts once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Tested product selection is static | `src/farmbench/engine/food-safety.ts#residueTestRequired`, `#RESIDUE_TESTED_PRODUCTS` | SV |
| Outcome is state/seed derived | `#residueTestOutcome` (draw on `events` stream keyed by product:lot) | SV |
| Fee and fine are published | `#RESIDUE_TEST_FEE_CENTS` (1,500), `#RESIDUE_TEST_FINE_CENTS` (30,000) | SV |
| Withdrawal probe scopes to source herd when lineage complete | `#lotWithdrawalProbe` | SV |
| Lab tool is agent-invocable once | `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries` | SV |

## Trace

- Tool: `sell_product` (buyer test), residue lab.
- Availability: saleable lot.
- Handler mutation: cash/inventory, violation record.
- Night: none.
- Persisted state: violations, lot flags.
- Observation: safety status.
- Ledger/NAV: fine reduces cash/NAV.
- Rejection/recovery: refused lot can be held/disposed; retry is the same draw.

## Notes

The seeded draw is stable per lot, so retrying cannot reroll a failure.
