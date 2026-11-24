# 05 — Infrastructure

Ditches, culverts, lanes and entrances must have dues and failure-blocked work.

## Intended behavior

`lat.md/land-water.md#Water operations` describes the infrastructure register.

## What works now (source-verified)

- Infrastructure register/inspect/repair tools remain wired (`src/farmbench/tools/registry/infrastructure.ts`), with owner-only night failures intact (W-01).
- Effective drainage is reported on infrastructure assets (`infrastructure.ts:606,680`).

## What is broken or missing now

- **D-05 residual:** `decayTileCondition`, `tileAnnualMaintenanceCents`, `waterwayAnnualMaintenanceCents` and `yardRunoffRouting` remain caller-free (`src/farmbench/engine/tile-drainage.ts:472,531,538,556`), so no tile ageing, upkeep charge or runoff contamination settles.

## Exact fixes

1. Wire maintenance/condition helpers into the upkeep pass; surface dues in observation.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
