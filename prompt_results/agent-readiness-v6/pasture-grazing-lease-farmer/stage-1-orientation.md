# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are forage demand, leased acres/AUM, standing forage, paddock rest, residual, water, fence and density visible before grazing?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_herd_status` (`foundation.ts:282`), `get_field_status`, `manage_pasture action=status` (`field-work.ts:1507`), `check_rotation` (`housing.ts:1142`), `get_lease_status` (`leasesToolEntries`) |
| Engine reads | `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa` (54), `#grazingDaysAvailable` (74), `#stockingDensityAuHa` (138), `src/farmbench/engine/grazing.ts#checkRotation` (512), `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` |
| Persisted state | paddocks, field pasture acres/forage, herd paddock id, water, fences
| Observation | reserve/grazing days, rotation readiness, asset watch for failed fences
| Ledger/NAV | read-only
| Invariant | `src/farmbench/engine/housing.ts#validatePaddockState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
