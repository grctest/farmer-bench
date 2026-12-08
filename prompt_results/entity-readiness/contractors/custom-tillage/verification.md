# Verification - custom tillage

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, `BASE_POOL_CREW_DAYS.till = 30`.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: no-till refusal (298), trafficability (310), `WO-CONTRACTOR-TILL` (1062), `applyFieldOperationCompletion` (1082), single ledger posting (~1085).

## Not Verified

- Runtime dispatch, residue effects and reputation deltas.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against the current tree, source-only (no dispatcher probe; runtime not re-probed).

Re-verified (source-verified):
- `src/farmbench/engine/contractor-capacity.ts:67,80,86,96,102` - `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, 3-week spread, `BASE_POOL_CREW_DAYS.till = 30`, 25% cancellation; `src/farmbench/engine/commercial-helpers.ts:13,24-28` - 2.5x cap = 6,250c/acre.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts:298-309` - no-till refusal via `tillageSystemForbids` with `TILLAGE_SYSTEM_CONFLICT`; `:310-321` - `isTrafficable`/`soilTrafficabilityReason` refusal `FIELD_NOT_TRAFFICABLE`.
- `hire-contractor.ts:1057-1084` - immediate till builds `WO-CONTRACTOR-TILL` (1062) and calls `applyFieldOperationCompletion` (1082); `src/farmbench/engine/coop-system.ts:865-876,1072-1134` - booked till applies the same completion at Night, skips no-till fields without charge, and defers/forfeits untrafficable fields.
- `src/farmbench/engine/crop-operations.ts:1711-1800` - till completion moves residue, compaction and seedbed state.
- `src/farmbench/engine/coop-system.ts:578-636` - 25% forfeiture and -3 standing; `:1248-1275` - +2 on honour.

Corrected:
- "9-week scan" -> eight-week booking horizon and scans (`contractor-capacity.ts:415`, `hire-contractor.ts:493-528`).

Queries used: `grep CONTRACTOR_SERVICES|hireContractorToolEntry|getContractorMarketToolEntry`, `grep nextWeekWithCapacity`, `grep nine-week|9-week|eight-week|8-week`, `grep PEAK_WEEK`, `grep tillageSystemForbids|isTrafficable`; reads of `contractor-capacity.ts`, `commercial-helpers.ts`, `hire-contractor.ts`, `coop-system.ts`, `crop-operations.ts`, `lat.md/machinery-labor.md`.

Evidence classes: 10 source-verified, 0 committed-artifact, 0 runtime-probed, 0 historical. Runtime not re-probed.

### NEW-01 (Low, source-verified) - lat.md publishes the wrong till peak week

- File/symbol: `lat.md/machinery-labor.md:79` vs `src/farmbench/engine/contractor-capacity.ts:80`.
- Why: the doc says `6` for till/plant/drill; source has `plant: 6`, `drill: 6`, `till: 5`. An agent planning spring tillage from the docs expects the crunch one week later than the seeded bell curve.
- Fix: change the lat.md sentence to name till separately (`5`) or link `PEAK_WEEK` instead of copying values.
- Positive regression: a doc-consistency check asserts every published constant equals its source symbol.
- Negative regression: changing `PEAK_WEEK.till` does not silently desynchronise the docs.

### NEW-02 (Low, source-verified) - contractor standing shifts the quoted rate, not only capacity

- File/symbol: `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:381-400`), `#reputationAdjustedContractorCapacityPct` (`:499-514`); intent `lat.md/machinery-labor.md:81`.
- Why: `remainingCapacityPct` is reputation-adjusted before `contractorQuotedRateCents` prices the booking, so score 0 pays more and score 100 less for the same physical week. The design says standing is a priority signal; the physical cap at `:385-395` bounds headcount only.
- Fix: price from the physical `quote.remainingCapacityPct`; use the adjusted figure only for `availableCrewDays` (shared with custom-spraying and custom-trucking - one fix in `contractor-capacity.ts`/`machinery.ts#contractorMarketView`).
- Positive regression: score 0/50/100 on one week -> identical `rateCents`, different available crew-days (0.8/1.0/1.2 of physical, capped).
- Negative regression: score 100 cannot book more crew-days than the physical pool and score 0 is not charged above the published quote.
