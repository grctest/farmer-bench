# Stage 2: Leasing — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — mutual exclusivity, AUM conversion and field materialization are live; result mislabels consumed rate inputs.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Either acres or AUM required | `REQUIRED_TOOL_ARGS.lease_pasture` `tools/registry.ts:302-310`; mutually-exclusive branch `grazingLeaseCents` `parcel-transfers.ts:208` | source-verified | pass |
| AUM→acre conversion | `GRAZING_ACRES_PER_AUM` at `registry/leases.ts:993,1013`; `clampAnimalUnitMonths` `:998-1001` | source-verified | pass |
| Field binding/materialization | `registry/leases.ts:979,1016,1061,1081-1109` sets `pastureAcres`/`forageKgHa` | source-verified | pass |
| Engine price | `grazingLeaseCents` `:1026-1037`; caller rate clamped to published band `:964-971` | source-verified | pass |
| Later rent via Night | structure `'grazing'` `registry/leases.ts:1069`; `payableLeaseInstallmentCents` returns ordinary rent for grazing (`lease-engine.ts:354-364`) | source-verified | pass |
| Misleading `ignoredArgs` | `registry/leases.ts:956-960` lists rate/AUM args as ignored though used `:964-971` | source-verified | gap (F2) |

## Complete trace
- **Tool**: `lease_pasture` (leases, M/A/E); handler creates agreement + field + parcel once.
- **Dispatcher**: required alternatives enforce one basis; `lot_id` alias irrelevant here.
- **Observation**: status returns `pastureAcres`, `fieldId`, `basis`, `animalUnitMonths`.
