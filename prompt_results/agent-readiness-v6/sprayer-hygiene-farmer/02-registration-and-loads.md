# Stage 2 - Registration and loads

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - register/inventory actions on `manage_sprayer` |
| Reachable | Pass - real machine id for register |
| Executed | Pass (source) - bounded records with unique ids |
| Effective | **Partial** - caller `unitCostCentsPerL` can be 0 and storage is not linked to purchased pesticide lots (`H-36-2`) |
| Observable/recoverable | Pass - caps and validation codes |
| Settled/durable | Pass (source) - cash posted for the computed cost |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Registration is bounded and validates the machine | `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` | SV |
| Mode of action maps from product | `#PRODUCT_MODE` | SV |
| Inventory accepts a caller unit cost, including zero | `#inventoryPesticide` (`price < 0` rejected; 0 accepted; default `PESTICIDE_STORAGE_CENTS_PER_L`) | SV |
| Storage efficacy decays with a published half-life | `#storageEfficacyFactor`, `#STORAGE_EFFICACY_HALF_LIFE_DAYS` | SV |
| Storage records are capped | `#MAX_STORAGE_RECORDS` | SV |
| The seam is validated on caps/ids/expiry | `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` | SV |

## Trace

- Tool: `manage_sprayer action=register|inventory`.
- Availability: real machine for register; cash for inventory.
- Handler mutation: hygiene machines and storage records; cash debit.
- Night: expiry read.
- Persisted state: 12 machines, 24 storage records.
- Observation: status.
- Ledger/NAV: cash for storage cost.
- Rejection/recovery: duplicate machine, cap, insufficient funds.

## Notes

`H-36-2`: because pesticide can be stored at a caller-chosen (even zero) unit cost without consuming an input-market lot, the storage path can create spray stock cheaper than buying it.
