# Stage 3 — Housing and stocking

Goal: housing kind, capacity, stocking density, failed barns, fence/water
gates, 21-day paddock rest and residual limits are live and feed the welfare
score.

Seed / ruleset / opening / horizon as in the README (seed 1 intended,
`realism_v1`, layer herd `H-001` 60 head, 365 days). No runtime probe.

## Evidence matrix

| # | Claim | Evidence | Class |
|---|---|---|---|
| 3.1 | `HOUSING_KINDS` = freerange, pasture, confinement, freestall, brooder, pen | `src/farmbench/engine/housing.ts:29-37` | source-verified |
| 3.2 | `HOUSING_GUIDE_MATRIX` carries per-kind disease, predation, feed multiplier, egg premium, cost and `welfareHousingPoints` (20 range/pasture, 12 indoor, 10 pen) | `housing.ts:188-286` | source-verified |
| 3.3 | `welfareHousingPoints` is a direct input to `herdWelfare`'s `housingScore`; an unassigned herd falls back to `herd.housing === 'range' ? 20 : 12` | `livestock-welfare.ts:107-117` | source-verified |
| 3.4 | Space score uses `HERD_HOUSING_CAPS` density and charges 0/10/20/25 points at ≤1.0/0.85/0.6 thresholds; overstocked also adds an `overstocked` issue | `livestock-welfare.ts:98-106` | source-verified |
| 3.5 | `checkHousingCapacity` returns `HOUSING_FULL` when `assigned + incoming > capacityHead` | `housing.ts:668-685` | source-verified |
| 3.6 | `move_herd` subtracts failed-barn capacity loss (20 head per failed barn) and reports the reduced `capacityHead` on refusal | `src/farmbench/tools/registry/housing.ts:463-500` | source-verified |
| 3.7 | `move_herd` refuses a broken paddock fence with `FENCE_DOWN` | `registry/housing.ts:441-460` | source-verified |
| 3.8 | `AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty` (cap 2 pts), `overstockingMortalityUplift` (cap 0.05) | `src/farmbench/engine/housing-grazing.ts:38-200` | source-verified |
| 3.9 | Night livestock tick applies the overstocking condition penalty and mortality uplift from `stockingDensityAuHa` over the assigned pasture acres | `src/farmbench/engine/livestock-tick.ts:1326-1345` | source-verified |
| 3.10 | 21-day rest (`PADDOCK_REST_DAYS_REQUIRED = 21`), 8 cm residual (`RESIDUAL_MIN_CM = 8`), rotation gate and Night rest clock | `src/farmbench/engine/grazing.ts:68-70`, `:256`, `:512`, `:388` | source-verified |
| 3.11 | `create_housing` caps caller capacity to a catalog facility or barn floor area; a failed barn returns `HOUSING_FULL` at capacity 0 | `registry/housing.ts:259-340` | source-verified |
| 3.12 | Tool registrations: `create_housing` 81.3, `move_herd` 81.4, `fence_check` 81.5, `rotate_pasture` 81.6, `check_rotation` 81.7, `establish_paddock` 81.75, `graze_paddock` 81.8, `heat_paddock_water` 81.9, `assign_pasture` 82, `get_herd_guide` 7.6 (`observe`, `*`) | `registry/housing.ts:1078-1342` | source-verified |
| 3.13 | `grazingDaysAvailable` is a pure read used by `grazingReserveView` (observation tail), not a settlement authority | `housing-grazing.ts:75-99`, `:239` | source-verified |
| 3.14 | Housing invariants validate housing/paddock shapes | `housing.ts:312`, `:361`, `:727` | source-verified |

## End-to-end trace

1. **Exposed** — all housing/paddock actions are one registry entry each in
   `housingToolEntries` (`registry/housing.ts:1078-1342`), domain `livestock`,
   phase `M/A/E` (except `get_herd_guide`, domain `observe`, phase `*`).
   `get_herd_guide` returns `HOUSING_GUIDE_MATRIX` rows + provenance via
   `getHousingGuide`.
2. **Reachable** — available with a livestock domain; `move_herd` finds the
   housing and herd from real state ids; `rotate_pasture`/`graze_paddock` need
   `state.paddocks`.
3. **Executed** — `invokeMoveHerd` → occupancy via `housingOccupancy` →
   `checkHousingCapacity` (failed-barn adjusted) → writes `herd.housingId`,
   `housing`, `shelterKind`, `paddockId`. `invokeRotatePasture` →
   `checkRotation` (rest/fence/water) → `restPaddockGrowth`.
4. **Effective** — `herdWelfare` reads the housing kind to score 20/12/10
   housing points and the herd head/cap ratio for space; the Night tick reads
   paddock density for condition penalty and mortality uplift.
5. **Observable** — observation `welfare.components.space/housing` and
   `issues`; farming alerts for overstocked/confined; `check_rotation` for the
   21-day rest; `get_herd_guide` publishes the matrix.
6. **Settled/durable** — no direct cash in move/rotate; housing/paddock state
   persists and is validated by `assertHousingInvariants`; failed barn repair
   is a separate `repair_structure`/`repair_infrastructure_asset` cash path.
7. **Repeatable** — rest clock resets on rotation; repeated moves re-run the
   same gates.

## Notes / defects

- **WP-08 (Low, still open)** — `herdWelfare` scores bedding staleness only for
  `layer`/`broiler` (`isLitter`); every housed mammal keeps the full 10-point
  bedding score however stale `care.lastBeddingDay` is. Confirmed at
  `livestock-welfare.ts:143-155`.
- `herdWelfare` falls back to the `herd.housing` string when no housing entry
  matches, which cannot distinguish freestall from confinement (both 12
  points) — acceptable, not a defect.
