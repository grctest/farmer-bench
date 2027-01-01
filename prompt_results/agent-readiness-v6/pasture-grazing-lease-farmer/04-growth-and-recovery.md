# Growth and recovery

## Scope

Distinguish field-pasture intake/regrowth from paddock `restPaddockGrowth`; verify `rotate_pasture` rests the vacated paddock, parasite load decays, degraded ceilings recover and there is no invented public `rest_paddock` action.

**Stage status: Partial — the paddock rest/recovery engine is live on Night, but it is unreachable from the public opening because paddock creation is blocked, and the field-level pasture path runs in parallel with the paddock path.**

## Evidence matrix

Evidence classes: `SV` = source-verified; `CA` = committed-artifact lead; no `RP` claim is made. Baseline for all evidence: seed `scenario-farm-year` (canonical `farm-year-1y`; no persona seed exists), ruleset `realism_v1`, opening `buildStartingState` (`home_place_40`, 40 leased acres, 60 layers, no paddocks), horizon 365 days.

| Gate | Tool / action and relevant provider schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol / class |
|---|---|---|---|---|---|---|---|---|
| Field pasture Night regrowth | No direct action; existing field `pastureAcres>0` | `livestock` Night system runs unconditionally | `livestock.ts` Night loop adds `pastureGrowthKgHa(rain, nitrogen, stage, droughtFactor)` capped at 4,000 kg/ha | `createLivestockSystem` Night pass | `FieldState.forageKgHa`; no explicit invariant beyond finite/non-negative | Field status only via `manage_pasture action=status` / `get_observation` | No posting | `src/farmbench/engine/livestock.ts` Night loop; `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa` — SV |
| Paddock Night rest/regrowth | No public `rest_paddock`; `state.paddocks` only; Night clock | `advancePaddocksNight` called from `livestock.ts` when `state.paddocks` is defined | For occupied paddocks sets `restDays=0`; for others increments rest, calls `paddockGrowthKgHa` in season, `recoverForageCeilingKgHa` after 21 days, `decayParasiteLoad` per day | `createLivestockSystem` Night pass | `PaddockState.restDays`, `forageKgHa`, ceiling, `parasiteLoad`; `validatePaddockState`/`assertHousingInvariants` | `get_observation.infrastructure.derived.graze` shows rest, parasite band, residual, rotation gate | No posting | `src/farmbench/engine/grazing.ts#advancePaddocksNight`, `#recoverForageCeilingKgHa`, `#PARASITE_DECAY_PER_REST_DAY`; `src/farmbench/engine/livestock.ts` — SV |
| Rotate-on-exit rest | `rotate_pasture` as in Stage 3 | `housingToolEntries`; phase `M/A/E` | `invokeRotatePasture` calls `restHousingPaddock`, which invokes `restPaddockGrowth(..., { days: 7, cropYearDay })` | Also Night `advancePaddocksNight` | Vacated paddock rest is immediately increased by 7, then +1 nightly; ceiling/forage/parasite recover immediately | `check_rotation` and `get_observation.graze` show accelerated rest | No posting | `src/farmbench/tools/registry/housing.ts#invokeRotatePasture`, `#restHousingPaddock`; `src/farmbench/engine/grazing.ts#restPaddockGrowth` — SV |
| Overgrazing / residual | `graze_paddock`; schema has `days`, `paddock_id`, `herd_id` | `housingToolEntries`; phase `M/A/E` | `grazePaddock` computes residual loss; if below 8 cm, multiplies `forageCeilingKgHa` by 0.9, raises parasite load, resets `restDays=0` | Night uses degraded ceiling for future growth | `PaddockState.residualCm`, `forageCeilingKgHa`, `parasiteLoad` | Return `overgrazed`; `get_observation.graze` shows residual band and rest | No posting | `src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM`, `#grazePaddock` — SV |
| Public rest action check | No `rest_paddock` registry entry | `rg` across `src/farmbench/tools` finds no such name | n/a | n/a | n/a | n/a | n/a | `src/farmbench/tools/registry/housing.ts#housingToolEntries` — SV |

## Numeric source-derived facts

- `PADDOCK_REST_DAYS_REQUIRED = 21` and `RESIDUAL_MIN_CM = 8` (`grazing.ts`).
- `PARASITE_GAIN_PER_GRAZE_DAY = 0.05`, `PARASITE_DECAY_PER_REST_DAY = 0.95`, clean floor `0.01`; a single graze day raises load by 0.05 and a rest day multiplies by 0.95.
- Overgrazing multiplies the forage ceiling by `0.9`; recovery after the 21-day rest is `ceiling + deficit * 0.02` per extra rest day, so a fully degraded ceiling requires more than 21 days to reach its maximum.
- Field regrowth is stage-based (`0.4`, `0.6`, `1.0` of 45 kg/ha in early/peak/late; 0 outside days 1–245) and uses field soil nitrogen; paddock growth uses the analogous `paddockGrowthKgHa` with default nitrogen 40. Nightly slack is therefore not tied to the leased field's actual soil state.

## Complete trace

1. During Night of each crop day, `advancePaddocksNight` runs before livestock advancement. For each unoccupied paddock it increments rest, regrows forage (season only), recovers a degraded ceiling once extra rest exists and decays parasites; occupied paddocks are pinned to `restDays: 0` so they cannot accrue rest while still carrying a herd.
2. `restPaddockGrowth` is a pure helper called from `intercropping` and from `rotate_pasture`'s `restHousingPaddock` adapter. It is not exposed as a public action.
3. When a herd is rotated, `invokeRotatePasture` calls `grazePaddock` on the destination (restDays reset to 0, parasite +0.05/day) and `restPaddockGrowth` with a fixed 7 days on the vacated paddock. That immediate 7-day rest is the gap identified as F12.
4. The field-level pasture path regrows all `pastureAcres` fields nightly in `livestock.ts` and feeds the herd through `pastureIntake` independently of paddocks (F9). Thus there are two different regrowth clocks and sources for the same leased ground.
5. No public `rest_paddock` tool exists; the only rest paths are the vacated-paddock side effect of `rotate_pasture` and the Night clock.

## Findings touched

- **F12 (Medium):** rotate grants 7 rest days/regrowth immediately.
- **F9 (High):** field-level regrowth/intake is independent of paddock rest, bypassing rotation.
- **F1 (Medium):** field intake sequentially debits fields while density uses all grazeable acres.
- **F3 (Medium):** no paddock removal means a capped paddock graph cannot be pruned.

Runtime behaviour was not re-probed; all statements are source-verified.

## Post-remediation status (2026-12-31)

**Functional.** Field-level intake now debits every eligible pasture field proportionally (F1), and a herd with a persisted paddock draws only that paddock instead of the field pool (F9). Paddock Night rest still owns decay under `advancePaddocksNight` and `rotate_pasture` no longer grants instant rest (F12). Verified by the F1/F9/F12 regression tests.

