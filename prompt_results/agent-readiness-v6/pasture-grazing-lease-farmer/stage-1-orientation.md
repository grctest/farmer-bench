# Stage 1: Orientation — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — herd, field, lease and paddock status expose demand, acres/AUM, forage, rest, residual, water, fence and density.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Herd/field/pasture/lease reads | `get_herd_status`, `get_field_status`, `manage_pasture action=status`, `check_rotation`, `get_lease_status` | source-verified | pass |
| Rest/residual gates published | `PADDOCK_REST_DAYS_REQUIRED=21` `grazing.ts:80`, `RESIDUAL_MIN_CM=8` `:82`; `checkRotation` `:361-398` | source-verified | pass |
| Stocking density visible | `stockingDensityAuHa` `housing-grazing.ts:98`, `grazingDaysAvailable` `:76` → reserve report `livestock-reserves.ts:361,407` | source-verified | pass |
| Observation enabling tools | `observe.ts:224` names `check_rotation`; housing registry descriptions name fence/heat tools | source-verified | pass |

## Complete trace
- **Tools**: `housingToolEntries` `tools/registry/housing.ts:734` (single spread `registry.ts:156`), `leasesToolEntries` `registry/leases.ts:222`.
- **State**: `field.pastureAcres`/`forageKgHa`, `state.paddocks`, `state.leases.agreements`.
