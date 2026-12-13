# Stage 2 - Outcome helpers

**Question:** do `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` have live callers?

**Answer:** yes, all three.

## What works (source-verified)

| Helper | Definition | Live caller |
| --- | --- | --- |
| `contractRollOutcome` | `src/farmbench/engine/marketing-contracts.ts:1522-1571` | `roll_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1363-1377`) |
| `contractCancelOutcome` | `marketing-contracts.ts:1588-1641` | `cancel_forward_contract` (`advanced-systems.ts:1693-1707`) |
| `forceMajeureClaimStatus` | `marketing-contracts.ts:1655-1680` | `claim_force_majeure` (`advanced-systems.ts:1861-1867`), `get_force_majeure` (`src/farmbench/tools/registry/compliance.ts:804`), `fileForceMajeureRecord` (`marketing-contracts.ts:270-277`), `get_contract_terms` (`quotes.ts:752-760`) |

- Each helper's output drives the tool's state write: roll writes `priceCentsPerUnit`, `deliveryDay`, `deliveryYearIndex` and posts the fee (`advanced-systems.ts:1380-1443`); cancel posts the spread and fee and sets the excused status (`:1708-1819`); the claim gate sets `relieved` only when granted (`:1863-1913`).
- The helpers are pure and bounded: roll/cancel reject non-positive prices, scale fees to the published band, and report ignored fee overrides (`marketing-contracts.ts:1531-1558`, `:1594-1625`).

## What is broken or missing for an agent

- The helpers are live, but their economics are not always preserved by the tool's state write: the roll helper prices the *new* contract price at spot, and the tool stores it over a min-price floor (R36-01), while the reported `structuredPayoffCents` is computed from the *old* floor (`advanced-systems.ts:1457-1464`).
- `contractCancelOutcome` treats the stored `priceCentsPerUnit` as the contract price for every variant, including basis contracts where settlement ignores it (`marketing-contracts.ts:1129-1133`). A basis cancel can therefore price a buyback against a signing-day spot that is not the contract's economic price.

## How to fix

- Resolve the economic price per variant before roll/cancel (`basis -> delivery spot + basis`, `min_price -> floor`, `hta -> locked or spot`) and write back only the fields the variant uses.
- Return the same price the tool stores.

## Evidence

- Source symbols: `contractRollOutcome`, `contractCancelOutcome`, `forceMajeureClaimStatus`.
- Live-caller chain: dispatcher -> `roll_forward_contract` (`advanced-systems.ts:1307`) -> `contractRollOutcome` (`:1365`).
- No dispatcher probe was run.
