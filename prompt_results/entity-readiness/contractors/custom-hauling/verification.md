# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus one fixed-seed public-dispatcher probe. No `bun test`, full check chain, live model provider, source/test/catalog/config or `lat.md/` edit was run.

## Runtime probe

- Script: `probes/probe-hauling.ts`
- Output: `probes/probe-hauling-output.json`
- Seed: `contractors-custom-hauling-probe-2026-12-28`
- Ruleset / scenario: standard ruleset, shipped catalog (`loadCatalogBundle()`), `createRun` starting farm with the default NPC competitor arena, Morning day 1; additional scenario states day 218 (week 31) and day 5 Night.
- Horizon: single-cycle/edge-case probe, not a 365-day terminal season.

Probe result summary:

| Probe | Result |
|---|---|
| `get_contractor_market` hauling | `OK`; 8 weeks; day 1 week 0 `poolCrewDays=56`, `remainingCapacityPct=45.45`, `availableCrewDays=25`, `quotedRateCents=1020` |
| `get_machinery_status` hauling | `OK`; 8 weeks; same first-week values as the market tool |
| `get_shared_market service=hauling` | `OK`; `contractorSource='npc_arena'`; `contractorCapacity[hauling]` shows `remainingCapacityPct=100`, `quotedRateCents=700` (mismatch, F-04) |
| Booked hauling hire | `OK`; item `effectKind='recorded_only'`, field `F-001`, week 0, 4 crew-days, locked 28,000c; observation booking has `recordedOnly=true`, `nextEnablingTool='haul_load'`, `remainingCapacityPct=92.86` |
| Cancellation | `OK`; penalty 7,000c (25% of 28,000c), standing 50 → 47, one ledger posting, booking removed |
| Productless immediate haul | `ENABLING_TOOL_REQUIRED`, `enablingTool='schedule_delivery'` |
| Immediate haul with grain lot | `OK`; `recordedOnly=true`; inventory unchanged, no `-ELEV` lot, 0 elevator-ticket delta, one ledger posting, cash -28,000c, standing +2 → 52 |
| Peak-week quote consistency | Market week 0 (week 31) quote 1560c vs charged quote/rate 1250c after a +2 honour and own booking (F-03) |
| NPC share admission | Published available 25 crew-days; `bookContractor` accepted 26 (F-02) |
| 8-week horizon | startWeek 8 returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek=8` |
| `endDay` overhang | startDay 8 with endDay 120 returned `OK` and persisted the window (F-06) |
| Night settlement | booking settled at Night: `contractor_expense` +28,000c, standing 50 → 52, booking removed, notice says "recorded only — no grain moved; deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot" |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Evidence |
|---|---|---|---|---|
| `src/farmbench/engine/contractor-capacity.ts#ContractorService` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare` | yes | yes | yes | source-verified |
| `src/farmbench/engine/commercial-helpers.ts#contractorRate` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` | yes | yes | yes | source-verified (re-export) |
| `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#bookContractor` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents` | yes | yes | yes | source-verified |
| `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | yes | yes | no | source-verified (F-01) |
| `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | source-verified + runtime-probed |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | source-verified |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | source-verified |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | source-verified |

## Source files cited

- `src/farmbench/engine/commercial-helpers.ts`
- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/contractor-terms.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/crop-haul.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/workforce.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/tool-codes.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/compliance-trade.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Not re-probed / limits

- No 365-day season run was executed; pool reseeding across a full season and year-boundary persistence remain source-verified only (with F-10 noted as a source-level risk).
- No full elevator delivery (`schedule_delivery` → `haul_load` → `settle_elevator`) was run; the delivery-path gates are source-verified.
- No test command was run (`bun test` was explicitly out of scope); existing tests are referenced only as `committed-artifact`, not as proof of current behaviour.
- The probe used scenario state mutations only to place the clock (day 218/day 5 Night) and inject a grain lot for the immediate-haul probe; tool calls themselves went through the public dispatcher.
- The prompt's historical note about an immediate haul moving grain while labelled recorded-only (HL-01) was **not reproduced** in the current source: immediate hauling hire leaves inventory and elevator tickets unchanged (source-verified + runtime-probed).


---

## Implementation verification (post-fix)

Re-verified after implementing F-01..F-11. Original audit verification above is preserved.

### New probe

- Script: `probes/probe-hauling-postfix.ts`
- Output: `probes/probe-hauling-postfix-output.json`
- Seed: `contractors-custom-hauling-probe-2026-12-28`
- Result highlights:
  - `discovery.agree = true` (market and shared market agree on hauling week 0 `remainingCapacityPct=45.45`, `quotedRateCents=700`, `contractorSource='npc_arena'`).
  - `horizon.ninthWeek.code = 'OK'` (`weekIndex: 8`).
  - `horizon.endDayOverhang.code = 'CONTRACTOR_UNAVAILABLE'` (`reason: 'booking window end exceeds the nine-week booking horizon'`).
  - `bookingAndImmediate.alertId = 'contractor:hauling:<id>'`, `alertEnablingTool = 'haul_load'`, message names `schedule_delivery`/`haul_load` and the 25% cancellation penalty.
  - `bookingAndImmediate.immediateCode = 'OK'` with `recordedOnly = true`.
  - `yearRollover.agree = true` (week 52 of year 0 equals explicit year 1 week 0).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-custom-hauling.test.ts` | 29 pass, 0 fail |
| `bun test tests/contractor-quote.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` | 80 pass, 0 fail |
| `bun test tests/unit/engine/contractor-notice-text.test.ts tests/unit/engine/enh-crew-pools.test.ts` | 19 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-custom-trucking.test.ts tests/unit/engine/contractor-forfeiture.test.ts` | 27 pass, 0 fail |
| `bunx tsc --noEmit` (scoped config over the touched files) | exit 0 |
| `bunx biome check <touched files>` | 0 errors, 8 pre-existing warnings |
| `lat check` | no new diagnostics for the changed `lat.md/tests/unit-root.md` entry (repo has 281 pre-existing diagnostics) |
| `bun run prompt_results/entity-readiness/contractors/custom-hauling/probes/probe-hauling-postfix.ts` | exit 0; assertions above |

### Known unrelated environment/test notes

- Re-running the original audit probe (`probes/probe-hauling.ts`) now returns `HARNESS_ERROR` for the `nightSettlement` case: it jumps `state.clock` directly from day 1 morning to day 5 night without daily ticks, and an unrelated persisted livestock invariant (`[livestock] herd H-001 head must equal the living individual rows`) rejects the un-ticked state. Night settlement remains verified by `contractors-custom-hauling.test.ts` (CH-01/CH-03/CH-04/CH-07) through the real settlement path.
- `tests/contractor-hire-recorded-only.test.ts` has two pre-existing failures unrelated to hauling (the harvest gate returns `FROST_RISK` for the starter state, and the no-crops-catalog harvest branch returns `ENABLING_TOOL_REQUIRED`); that file was not modified by this work.

### Additional stale-contract test repaired

`tests/unit/entity-readiness/equipment-grain-truck-25t.test.ts` GT-006 encoded the old
"contractor hauling moves a booked grain lot" contract (`ENABLING_TOOL_REQUIRED`/`grain_hauled`/minted `-ELEV` lot). It now asserts the recorded-only contract: an immediate hauling hire without a lot books recorded capacity and moves nothing, and a supplied lot stays untouched with no elevator ticket. `bun test tests/unit/entity-readiness/equipment-grain-truck-25t.test.ts` -> 17 pass, 1 pre-existing failure (GT-001 fuel distance, unrelated).
