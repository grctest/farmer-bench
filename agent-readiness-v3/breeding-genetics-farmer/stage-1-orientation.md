# Stage 1 — Orientation

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` promises that breeding windows, gestation, inbreeding limits, and selection goals shape herd quality, with `DEFAULT_MAX_INBREEDING_PCT` bounding inbreeding and `MatingRecommendation` structuring advice. `lat.md/livestock.md#Detail levels` says cohort/individual detail adds genetics resolution; `lat.md/nutrient-herd-detail.md#Cohort and animal limits` bounds the genetics ledger. `lat.md/tools.md#Observations` says compact views expose farm truth without leaking hidden state. An agent should be able to open a herd, read parent EPDs, see pedigree inbreeding and headroom to the 6.25% ceiling, and know which animals are breedable.

## What works now

- `get_genetics` is registered (`src/farmbench/tools/registry/advanced-systems.ts:1607-1619`, read-only, phase `*`) and returns per-herd `ageDays`, `avgWeightKg`, the active selection `goal`, mating `recommendations`, a paged `ledger`, `ledgerTotal`, `activeHead`, and `pedigreeDepthCap: 4` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:573-631`).
- `get_advanced_reproduction_status` reports sync protocols, transfers, and pending AI (`src/farmbench/tools/registry/advanced-reproduction.ts:82-106`); seed-1 probe returned `{ herds: [], pending: 0 }` before any protocol and a populated record after booking.
- `get_observation` publishes herd `breeding` state and `calvingDue` (`src/farmbench/engine/observe.ts:684-724`) plus pending-AI alerts from `advancedReproductionAlerts` (`:922`). Probe with a booked ovsynch produced alert `repro:SYNC-H-002-0-1: "Timed AI due on H-002"`.
- `buyLivestock` now appends a genetics record per purchased head (`src/farmbench/tools/livestock/registry-livestock-sales.ts:988-1003`), so a bought replacement has a ledger row.

## What is broken / missing now

1. **No parent quality or ceiling headroom in the default observation.** The herd view (`src/farmbench/engine/observe.ts:684-724`) contains head, health, weight, breeding status and calving due date, but no EPD, selection index, inbreeding percentage, or headroom to `DEFAULT_MAX_INBREEDING_PCT`. There is no genetics alert in `buildObservation` and no breeding/genetics entry in `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`, no matching symbols). The agent must know to call `get_genetics` unprompted. (BG-10)
2. **`get_genetics` with no candidates returns no advice.** `getGeneticsStatus` only fills `recommendations` when caller-supplied sire/dam arrays are present (`src/farmbench/tools/livestock/registry-livestock-depth.ts:590-599`); the seed-1 default call returned `recommendations: []`. The advertised schema does not expose those arrays (BG-03).
3. **Ledger/pedigree reads are disconnected from the advice path.** `pedigreeInbreedingPct` and `geneticsStatusForHerd` (`src/farmbench/engine/livestock-cohorts.ts:881-937`) have zero live callers; `getGeneticsStatus` filters `state.genetics.records` only for display (`:600-608`). The agent cannot read inbreeding computed from actual parentage. (BG-04)
4. **Starter-herd orientation is misleading.** Seed-1 `get_genetics` reports the starter layer herd with `ageDays: 0`, `avgWeightKg: null`, and a fallback goal (`weaning_weight`/`calving_ease`) that is not a layer-appropriate goal, because `DEFAULT_SELECTION_GOALS` has no `layer` entry (`src/farmbench/engine/livestock-genetics.ts:82-122`).
5. **No breedable-herd signal.** A no-age purchased herd reads `ageDays: 0` until it is already unbreedable that season (BG-02); orientation gives no warning that the day-1 pre-Night window is the only viable mating opportunity. (BG-01, BG-02)

## Exact fixes

- Add a compact `genetics` block to each herd in `buildObservation` (`src/farmbench/engine/observe.ts:684`): best-sire/dam EPD summary, `selectionIndex`, `inbreedingPct` from the real ledger, and `ceilingHeadroomPct = DEFAULT_MAX_INBREEDING_PCT - inbreedingPct`. Emit a `genetics` alert when a breedable herd is open, a timed AI is due (`advancedReproductionAlerts` already exists), or inbreeding approaches the ceiling.
- Publish a breeding opportunity in `visibleProfitOpportunities` naming `get_genetics`, `manage_livestock action='mating_plan'`, `schedule_sync_protocol`, and `transfer_embryo` with their prerequisites.
- Wire `geneticsStatusForHerd` and `pedigreeInbreedingPct` into `getGeneticsStatus` so the ledger's real `sireId`/`damId` drive the reported inbreeding; add a `layer`/poultry goal or explicitly report "no selection goal" for non-breeding species.
- Expose a `breedableNow` / `daysUntilBreedable` field derived from `BREEDING_WINDOWS` and `daysSinceBirth`, and warn when an animal's projected maturity exceeds the remaining horizon.

## Findings

BG-01, BG-02, BG-03, BG-04, BG-10.
