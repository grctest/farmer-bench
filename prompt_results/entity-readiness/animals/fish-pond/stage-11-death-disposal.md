# Stage 11 - Death, disposal and disease failure

## Verdict

**Partial.** Deaths are inevitable, integer, removed from the pond's sellable count and never converted to cash; each death posts a real 5c disposal cost. But the survival floor prevents any total loss (FP-26), disease has no durable named state beyond a number (FP-04), and the dead-fish refusal path is unregistered and has no cure (FP-21).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Night mortality; `POND_MORTALITY` notice; `worstNightDeaths` stamp | source-verified | pass |
| Reachable | Any stocked pond | source-verified | pass |
| Executed | `deaths = fingerlings - surviving`; disposal `deaths*5` posted `losses`/`cash` | source-verified | pass |
| Effective | Sellable stock falls; harvest uses the reduced count; no cash is ever created by a death | source-verified | pass |
| Observable | `POND_MORTALITY`, health/survival in status, `worstNightDeaths`/date | source-verified | pass |
| Durable failure | Survival floor 40 stops loss; disease pressure is persisted but not a named case | source-verified | partial |
| Rollback | Season-end harvest is refused `OUT_OF_SEASON` (registered) with no state change; harvest after mortality works on survivors | source-verified | pass |
| Dead-fish ledger | No dead-fish lot or receivable exists; the only dead guard is `DEAD_FISH_NOT_SALEABLE` (unregistered, no enabling path) | source-verified | partial |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `harvest_fish_pond`, `sell_fish`, `manage_fish_pond`; mortality itself is a Night system with no tool. |
| Registration / availability | As stage 5/6/7. |
| Handler | `advanceAquacultureNight` (mortality), `harvestFishPond`, `sellFish`. |
| Engine mutation | `fingerlings` reduced by integer deaths; `survivalPct` floored at 40; `healthPct` floored at 30; `worstNightDeaths` retained (`animal-enterprises.ts:902-984`). |
| Scheduler / Night caller | `aquaculture` TickSystem (`systems.ts:116-126`). |
| Persisted state / invariants | Fingerlings integer 0..cap; survival/health 0..100 (`invariants-extra.ts:229-257`). |
| Observation / alert | `POND_MORTALITY` (the mass branch is dead), `pond:*:health`, `pond:*:disease` (`observe-alerts.ts:1969-2014`). |
| Ledger / NAV | Disposal `losses` debit / `cash` credit; dead stock is never an asset. |
| Exact source symbols | `FISH_DAILY_MORTALITY_RATE`, `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH`, `POND_MASS_MORTALITY_SHARE`, `worstNightDeaths`. |
| Evidence class | source-verified |

## Findings

- **FP-26 (Medium)** - no total-loss or collapse path: the 40% survival floor and 30% health floor keep a neglected pond alive forever. A water-quality collapse, drought or disease can only reduce the harvest, never fail the pond. Fix: allow survival to reach 0 with a durable `POND_COLLAPSED` state and a recovery/restock path, and fire the mass-mortality marker from the real per-night share. Regression: positive - a fully fouled pond loses all stock and stays observably failed; negative - a healthy pond never collapses.
- **FP-04 (Medium)** - disease failure is a number, not a case: treat subtracts 50 pressure and adds 5 health, with no pathogen, no persistence of a case, and no consequence after the visit beyond the routine tick.
- **FP-21 (Critical)** - `DEAD_FISH_NOT_SALEABLE` and `NO_SURVIVORS` are unregistered; a dead lot would be reported as a harness fault, and there is no tool that could clear it.
- Note: disposal cost is charged even when cash is insufficient (negative cash possible, FP-37).

## Proposed regressions

- Positive: after N Nights, `sum(deaths) + fingerlings == stocked` (until the floor, after which the ledger must explain the floor) and disposal cents equal `5 * deaths`.
- Negative: a dead or zero-quantity fish lot cannot mint cash and returns a registered refusal with a named cure.
