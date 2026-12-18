# Verification - `combine_harvest`

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `farmbench` (engine fallback seed; `OPENING_SEED` in `src/farmbench/engine/scenario.ts:313`) |
| Ruleset | `realism_v1` (single shipped realism ruleset; zones + grid per `SPATIAL_DEFAULTS`, `src/farmbench/engine/run-config.ts:82-86`) |
| Counterfactual | zones disabled (whole-field path) only where the default path is unreachable |
| Opening scenario | `buildStartingState(catalog)`, default home-place farm, difficulty `standard`, day 1 year 0 |
| Horizon | 365 days / 4 phases / 1,460 ticks; combine peak week 30 = days 205-211 |

No runtime probe was performed. Runtime behavior is marked **not re-probed** everywhere.

## Method

1. Read the assigned prompt and the shared instructions in full.
2. Read the non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md` as required by section 1 of the prompt: `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crop-operations.md`, `crops.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `community-welfare.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
3. Resolved every named symbol in section 4 against the current tree (table below).
4. Traced source-first: registry entry -> availability -> handler -> engine mutation -> Night caller -> observation -> ledger/NAV -> invariants, for all 12 prompt stages.
5. Consulted the previous report in this folder only after the findings were formed; it is treated as **historical** and was overwritten (its CJ-A1/CJ-A2 disposition is recorded in `findings-and-fixes.md`).
6. Wrote the deliverables; no source, test, catalog, config or `lat.md/` file was modified.

## Evidence classes used

- **source-verified** - read directly from current source.
- **committed-artifact** - repo docs/tests read as dated evidence (e.g., `lat.md/tests/unit-root.md:77` pinning eight weeks).
- **runtime-probed** - none.
- **historical** - the previous report only.

## Prompt-cited symbol resolution

| Prompt citation | Result |
|---|---|
| `contractor-capacity.ts#ContractorService`, `#BASE_RATE_CENTS`, `#PEAK_WEEK`, `#SEASON_SPREAD_WEEKS`, `#BASE_POOL_CREW_DAYS` | present and used |
| `contractor-capacity.ts#contractorPoolCrewDays`, `#contractorBookedShare`, `#CONTRACTOR_RATE_CEILING_MULTIPLE` (re-export), `#contractorQuotedRateCents`, `#bookContractor`, `#nextWeekWithCapacity`, `#CONTRACTOR_CANCELLATION_PCT`, `#cancellationPenaltyCents`, `#reputationAdjustedContractorCapacityPct` | present and used |
| `commercial-helpers.ts#contractorRate` | present and used |
| `machinery.ts#CONTRACTOR_SERVICES`, `#hireContractorToolEntry`, `#getContractorMarketToolEntry` | present; `CONTRACTOR_SERVICES` exists but is private (not exported) |
| `registry.ts#exportToolSchemas` | present and used |
| `tick.ts#runTick`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | present and used |
| `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `water-operations.ts#frostHarvestGateForField` (implementation notes) | present |
| "9-week-ahead booking scan" | **absent**: the source horizon is eight weeks (`contractor-capacity.ts:254-280`; `hire-contractor.ts:502-538`; `lat.md/tests/unit-root.md:77`). Recorded as CCH-L1. |

## What was checked in source

- Service id/label, base rate 3,500, peak week 30, spread 3, pool 24, `combine_harvest -> harvest`.
- Pool draw 0.85-1.15, Gaussian booked share, remaining percentage, rate curve and 2.5x ceiling, dime ceiling.
- `bookContractor` capacity gate, offer handling, `CONTRACTOR_UNAVAILABLE`, physical cap, standing factor.
- Registration/phase/availability of `hire_contractor`, `get_contractor_market`, `get_machinery_status`, `get_contractor_rate`, `get_shared_market`.
- Immediate harvest path (synthetic `WO-CONTRACTOR-HARVEST` -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion`), Night settlement (`settleDueContractorBookings`), deferral, forfeiture, +2/-3, ledger and NAV.
- Invariants: unique inventory ids, scheduled contractor items, notices, reputation bounds.
- Regression test `tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` read as evidence of what is (and is not) covered; it is not run.

## What was not run

Per the operator's hard constraints: `bun test`, the check chain, golden/reference scripts, a live model provider, and any dispatcher probe. No fixed-seed 365-day run was executed. Statements about runtime success are deliberately absent; source-derived impossibilities (zoned harvest unreachable, duplicate lot id, perennial cost skip) are labelled as such, not as runtime results.

## Limitations

- Economic viability cannot be established source-only; the 3,500c reference rate and any one seed are insufficient.
- The opening scenario in a real season run includes competitor arenas, so `contractorSource` is `npc_arena` there; the `seeded_regional_market` branch is the no-arena fallback. Both were read, neither was probed.
- Zones-disabled reasoning is a counterfactual used only to isolate whole-field behavior.
