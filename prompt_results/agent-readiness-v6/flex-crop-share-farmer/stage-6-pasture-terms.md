# Stage 6: Pasture terms — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** for lease mechanics (rotation belongs to another loop).

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Two bases, mutual exclusivity | `REQUIRED_TOOL_ARGS.lease_pasture=[['acres','animalUnitMonths','animal_unit_months'],['rateCentsPerAcre','rate_cents_per_acre','rateCentsPerAum','rate_cents_per_aum']]` `tools/registry.ts:302-310` | source-verified | pass |
| AUM conversion | `grazingLeaseCents` `parcel-transfers.ts:208`, called `registry/leases.ts:1026` | source-verified | pass |
| Agreement + field binding | `lease_pasture` handler `registry/leases.ts:942+` → `createLeaseAgreement` with `basis`/`animalUnitMonths`/`pastureFieldId` `lease-engine.ts:158-219` | source-verified | pass |
| Later rent settlement | fixed/grazing excluded from share path; rent via `leaseRentNight` | source-verified | pass |

## Complete trace
- **Tool**: `lease_pasture` (leases, M/A/E), schema keys `acres`, `animalUnitMonths`, `rateCentsPerAum`, `rateCentsPerAcre` per fallback.
- **Engine**: `grazingLeaseCents` engine-derived; caller cannot name rent amount.
- **Observation**: `get_lease_status` reports basis and AUM/acres.
