# Verification and method — custom drilling (`drill`)

Re-derived source-first on 2026-12-28 for
`prompts/plan-prompt/contractors-09-custom-drilling.md`. No runtime probe was
run.

## Method

- Read the non-test `lat.md/` current-implementation docs (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
  `CHANGELOG.md`. Treated `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md` and `lat.md/lat.md` as the implementation map. Did not use
  `plans/` or `deferred/` to establish current status.
- Re-derived every claim from current `src/farmbench/**`; prior reports were
  not used to establish status.
- No `bun test`, full check chain, live model provider, or fixed-seed
  dispatcher probe was run. `prior/` and `probes/` were left untouched (they
  do not exist in this folder).
- Fixed audit context (recorded, not executed): ruleset `standard`; seed
  `custom-drilling-audit-2026-12-28`; opening scenario
  `buildStartingState(catalog)` (default opening fleet includes `planter_8row`
  and `row_crop_tractor_150`); horizon 365 days / 1,460 ticks.

## Evidence classes

| Class | Meaning here |
|---|---|
| `source-verified` | Confirmed by reading the named current source symbol and its call sites |
| `committed-artifact` | A committed test/file exists but its current behaviour was not executed |
| `runtime-probed` | A live dispatcher run was executed — **none in this report** |
| `historical` | Describes a prior audit note, not current truth |

All findings in this report are `source-verified`. The committed test
`tests/unit/entity-readiness/contractors-custom-drilling.test.ts` exists and
exercises several paths (CD-01..CD-13); it is recorded as
`committed-artifact` only and was not executed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/contractor-capacity.ts#ContractorService` | yes | yes | yes | 41 |
| `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS` | yes | yes | yes | 6 |
| `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK` | yes | yes | yes | 14 |
| `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` | yes | yes | yes | 2 |
| `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` | yes | yes | yes | 7 |
| `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` | yes | yes | yes | 5 |
| `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare` | yes | yes | yes | 4 |
| `src/farmbench/engine/commercial-helpers.ts#contractorRate` | yes | yes | yes | 9 |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` | yes | yes | yes | 4 |
| `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents` | yes | yes | yes | 22 |
| `src/farmbench/engine/contractor-capacity.ts#bookContractor` | yes | yes | yes | 9 |
| `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` | yes | yes | yes | 17 |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | yes | yes | yes | 13 |
| `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents` | yes | yes | yes | 9 |
| `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | yes | yes | **no** | 5 |
| `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | yes | yes | yes | 6 |

## Source files cited

- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/commercial-helpers.ts` — present
- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/contractor-capacity.ts` — present
- `src/farmbench/engine/contractor-terms.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/input-market.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry-work-order-planting.ts` — present
- `src/farmbench/tools/registry-work-order-zones.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/catalog.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Re-verification of prompt "current implementation notes"

| Note | Result |
|---|---|
| `REPUTATION_TRUSTED_MIN_SCORE` newly exported in `reputation.ts` | confirmed (`= 85`) |
| `carryoverPlantBackDays` exported in `application-constraints.ts` | confirmed, consumed by `plant_field` |
| Labels resolved against `PEAK_WEEK`/service catalog | confirmed (`CONTRACTOR_SERVICE_LABELS`; `PEAK_WEEK.drill = 6`) |
| `externalLaborAllowed` gate | confirmed in `availableToolsForState` and dispatcher `EXTERNAL_LABOR_GATED_TOOLS` |
| Night +2 / −3 settlement | confirmed in `settleDueContractorBookings` / `settleBookingForfeiture` |
| Drill booking still needs owned drill/operator | **open** (F-01) |
| Completed drill cancellable for 25% | **open** (F-02) |
| Horizon eight weeks, not nine | **open** (F-07) |
| No runtime probe | confirmed (none run) |

## Summary

- Anchors checked: 26
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 1 (`CONTRACTOR_SERVICES` — F-11)
- lat.md references unresolved: 0
- Runtime probes executed: 0

## Limits of this pass

- Source arithmetic can prove an impossibility or an inconsistency (for
  example F-03's quote/charge divergence), but it cannot prove that a dispatcher
  path succeeds.
- The fixed-seed 365-day run described in stage 12 is therefore reported as
  **not verifiable**, not as pass/fail.


---

## Implementation verification — 2027-01-01

The audit above is the original 2026-12-28 source-first pass. This section
records the implementation pass that closed every finding, and supersedes the
"open" rows of the table above.

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-custom-drilling.test.ts` | **24 pass / 0 fail**, 141 `expect()` calls, 6.5 s |
| `bun test tests/contractor-quote.test.ts` | **18 pass / 0 fail**, 107 `expect()` calls, 6.7 s |
| `bunx biome check src/farmbench/tools/input-schema-fallbacks.ts tests/unit/entity-readiness/contractors-custom-drilling.test.ts` | clean ("No fixes applied") |
| `bunx lat check` | no diagnostics under `lat.md/machinery-labor.md` (the tree reports 297 pre-existing errors elsewhere) |

Not run (out of scope / compute-limited, per the harness rules): the full test
suite, `bun run types`, golden/reference regeneration, and any 365/730-day
sweep.

### Regression tests added

The custom-drilling test file now carries one executable regression per
finding, in addition to the pre-existing CD-01..CD-13 acceptance tests:

- `F-01 a booked drill completes with no owned plant-capable machine`
- `F-02 a fulfilled drill cannot be cancelled for the 25% penalty`
- `F-03 a published drill quote is the rate the booking locks`
- `F-04 shared-market blocks agree on drill capacity`
- `F-05 drill quote strip publishes the soil-temperature gate`
- `F-06 observation publishes seed readiness for the booked drill`
- `F-08 a multi-week window is gated per week`
- `F-09 a next-year drill booking is quoted against the next crop year`
- `F-11 CONTRACTOR_SERVICES is exported and carries drill once`
- `F-12 written seed terms reject a mismatched enabling call`
- `F-14 cancelling a live booking is not external-labour gated`

F-07 (nine-week horizon) and F-13 (documented equivalence of drill and plant
agronomy) are covered by `tests/contractor-quote.test.ts` and `lat.md`
respectively.

### Re-verification of the 2026-12-28 "open" rows

| Row | 2027-01-01 result |
|---|---|
| Drill booking needs owned drill/operator (F-01) | **closed** — contractor binding in `bindRunnableCropWorkOrder` |
| Completed drill cancellable for 25% (F-02) | **closed** — `BOOKING_ALREADY_ENABLED` refuses the forfeiture |
| Horizon eight weeks, not nine (F-07) | **closed** — `CONTRACTOR_QUOTE_WEEKS = 9` on every surface |
| `CONTRACTOR_SERVICES` unexported (F-11) | **closed** — exported from `registry/machinery.ts` |

### Remaining artifact drift

`docs/reference/tools/machinery-4.json` still embeds the pre-F-10
`cancel_contractor_booking` schema (no `id` property). It was not regenerated
by this pass; `tests/unit/tools/reference-drift.test.ts` compares only tool
counts and names, so the suite stays green. Regenerate with the normal
reference refresh (`bun run docs:tools`) when the tree is next rebuilt.
