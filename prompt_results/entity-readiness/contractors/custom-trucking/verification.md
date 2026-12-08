# Verification - custom trucking

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.trucking = 900`, `PEAK_WEEK.trucking = 31`, `BASE_POOL_CREW_DAYS.trucking = 50`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: recorded-only set (618, 641), enabling tool (684), contractor haul branch (785), single ledger posting (~1085).

## Not verified

- Runtime dispatch and reputation deltas.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against the current tree, source-only (no dispatcher probe; runtime not re-probed).

Re-verified (source-verified):
- `src/farmbench/engine/contractor-capacity.ts:66,79,86,95,102` - `BASE_RATE_CENTS.trucking = 900`, `PEAK_WEEK.trucking = 31`, 3-week spread, `BASE_POOL_CREW_DAYS.trucking = 50`, 25% cancellation; `src/farmbench/engine/commercial-helpers.ts:13,24-28` - 2.5x cap = 2,250c/acre.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts:60-64,618,641,684` - trucking is in `RECORDED_ONLY_CONTRACTOR_SERVICES`, the booking is `effectKind: 'recorded_only'`, and the response names `nextEnablingTool: 'haul_load'`.
- `src/farmbench/engine/coop-system.ts:821-826,1218-1247` - a recorded-only booking returns without a field effect and still posts its locked cost once.
- `src/farmbench/engine/crop-haul.ts:360-405` and `src/farmbench/tools/registry/logistics.ts:717,1092` - the real delivery path gates payload, GVW and spring-frost axle limits.
- `src/farmbench/engine/coop-system.ts:578-636,1248-1275` - 25% forfeiture/-3 standing on cancellation, +2 on honour.

Corrected:
- "9-week scan" -> eight-week booking horizon and scans (`contractor-capacity.ts:415`, `hire-contractor.ts:493-528`).
- "standing adjusts capacity" -> standing also shifts the rate (`contractor-capacity.ts:381-400`).
- "one distance basis per booking" -> the distance basis is echoed only on the immediate haul response, not on a booked window (`hire-contractor.ts:1166-1174`).

Not re-derived: the prompt's dist-fuel caveat (full one-way distance per load; two trucks double-charge) lives on the road-haul fuel path (`src/farmbench/engine/machinery-system.ts:800-835`, `src/farmbench/engine/elevator.ts:105-118`), outside this recorded-only hire; it keeps its original evidence class and was not runtime-probed. The haul freight formula is `distanceKm * loads * centsPerKm` per order with already-charged distance subtracted, so a source-only double-charge was not reproduced.

Queries used: `grep CONTRACTOR_SERVICES|hireContractorToolEntry|getContractorMarketToolEntry`, `grep nextWeekWithCapacity`, `grep nine-week|9-week|eight-week|8-week`, `grep HaulLoadGate`, `grep freightCostCents|distanceKm \*`, `grep distanceChargeCount|distanceKmBasis`; reads of `contractor-capacity.ts`, `hire-contractor.ts`, `coop-system.ts`, `crop-haul.ts`, `elevator.ts`, `machinery-system.ts`, `logistics.ts`, `lat.md/machinery-labor.md`.

Evidence classes: 10 source-verified, 0 committed-artifact, 0 runtime-probed, 0 historical. Runtime not re-probed.

### NEW-01 (Low, source-verified) - the trucking response names a haul that never moved grain

- File/symbol: `src/farmbench/tools/registry/machinery/hire-contractor.ts:785-829` (lot/bushel validation) and `:1166-1174` (echoed `hauledLotId`, `hauledBushels`, `dest`, `distanceKmBasis`, `distanceChargeCount`).
- Why: trucking matches no field-effect branch, so `next` remains `state`; inventory is never debited, yet the response fields are named as past-tense outcomes. An agent that reads `hauledBushels` can believe delivery happened and skip `haul_load`.
- Fix: rename to `referencedLotId`/`referencedBushels` (or add `grainMoved: false`), and keep `nextEnablingTool: 'haul_load'` on the same object.
- Positive regression: hire trucking for a 1,000 bu lot -> response says `grainMoved: false`, inventory unchanged; a following `haul_load` debits the lot.
- Negative regression: no path can return `grainMoved: true` without an inventory debit.

### NEW-02 (Low, source-verified) - contractor standing shifts the quoted rate, not only capacity

- File/symbol: `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:381-400`), `#reputationAdjustedContractorCapacityPct` (`:499-514`); intent `lat.md/machinery-labor.md:81`.
- Why: the reputation-adjusted remaining share is the rate input, so score 0 pays more and score 100 less for the same physical week; the physical cap at `:385-395` bounds headcount only.
- Fix: price from the physical `quote.remainingCapacityPct`; use the adjusted figure only for `availableCrewDays` (shared with custom-spraying and custom-tillage - fix once).
- Positive regression: score 0/50/100 on one week -> identical `rateCents`, different available crew-days (0.8/1.0/1.2 of physical, capped).
- Negative regression: score 100 cannot book more crew-days than the physical pool and score 0 is not charged above the published quote.
