# Verification

Source re-verification on 2026-12-28 against the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md` tree, plus two fixed-seed probes in `probes/` (seed `cch-audit-01`). **No full 365-day dispatcher run was performed**; the probes cover discovery, one booking/cancel cycle, and a one-day immediate-vs-booked settlement comparison. Evidence class is `source-verified` unless marked `runtime-probed`; `tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` is treated as a committed artifact, not as proof of today's runtime.

## Method

1. Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`; focused on `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crop-operations.md`, `crops.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `community-welfare.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
2. Starting at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, traced `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState`/`isToolAvailableInPhase` → dispatcher admission → `hireContractorToolEntry`/`getContractorMarketToolEntry`/`get_machinery_status`/`get_shared_market` → engine helpers → Night settlement → observation → ledger/scoring → invariants.
3. Verified constants and formulas by reading the exact exported symbols and their callers; re-derived the key arithmetic by hand (not by executing the engine).
4. Ran only static inspection commands (source reads, ripgrep, JSON schema key inspection), a small in-process schema introspection of `exportToolSchemas()` to confirm the exported `hire_contractor` input surface, and two fixed-seed probe scripts under `probes/`; no `bun test`, no full check chain, no model provider, no 365-day dispatcher run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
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
| `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | yes | yes | no (module-private) | 5 |
| `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 3 |

Additional symbols verified by reading (not in the prompt's anchor list): `contractorAvailableCrewDays`, `contractorAdjustedRemainingPct`, `contractorWeekQuote`, `nextWeekWithCapacityFor`, `contractorServiceEnablingTool`, `bookedCrewDaysForWeek`, `contractorContext`, `contractorMarketView`, `contractorBookingWorkOrder`, `contractorBookingFieldEffect`, `deferUnharvestedContractorBooking`, `settleDueContractorBookings`, `settleBookingForfeiture`, `applyHarvestCompletion`, `harvestGateOutcome`, `workWindowBlock`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `contractorBookingCancellationCents`, `contractorForfeitureCents`.

## Source files cited

- `src/farmbench/engine/contractor-capacity.ts` — present
- `src/farmbench/engine/contractor-terms.ts` — present
- `src/farmbench/engine/commercial-helpers.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/harvest.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/record-state.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/competitor-arena.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/advanced-systems.ts` — present
- `src/farmbench/tools/harvest-gates.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/providers/prompt.ts` — present
- `src/farmbench/runner/play.ts` — present
- `src/farmbench/validity/performance.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/tool-domains.md` | yes |

## Provenance of the current-implementation notes

- `REPUTATION_TRUSTED_MIN_SCORE` is exported (`reputation.ts:90`, value 85) and used by `reputationBand`; the contractor counterparty record uses the same 0..100 score.
- `frostHarvestGateForField` is exported (`water-operations.ts`) and is called by the harvest frost path; the booked settlement path does not call the shared harvest gate (see `CH-01`).
- The three prompt-listed resolved items (mature-only synthetic harvest, Night +2/−3 exactly once, compact observation contractor slice) are present in the current source as described.

## Runtime probes (seed `cch-audit-01`, `createRun` default ruleset, day 1 / day 100 / day 150)

| Probe | Path | Command | Key output |
|---|---|---|---|
| Discovery + booking/cancel | `probes/probe-cch-audit.seed-cch-audit-01.ts` | `bun prompt_results/entity-readiness/contractors/custom-combine-harvest/probes/probe-cch-audit.seed-cch-audit-01.ts` | `machineryStatusWeekCount: 8`; `contractorSource: npc_arena`; week-0 `get_machinery_status` `45.45% / 5070 / 12 crew-days` vs observation `100% / 3500 / 27`; `get_shared_market` `contractorCapacity` `100% / 3500` vs `contractor.weeks[0]` `45.45% / 5070`; immediate immature hire `CROP_NOT_MATURE`; booking locks `140000c` (cash delta 0); cancellation `35000c`, standing 50 → 47; pool week 30 = 26, share week 30 = 0.706; rates `3500 / 4820 / 8650 / 8750`. |
| Immediate vs booked settlement | `probes/probe-booked-vs-immediate.ts` | `bun prompt_results/entity-readiness/contractors/custom-combine-harvest/probes/probe-booked-vs-immediate.ts` | Mature corn: immediate 7401 bu vs booked 7552 bu (CH-02); untrafficable field: immediate `PRECONDITION_FAILED` (stand stays mature) vs booked settled −140000 (CH-01); full bin: both settle, `binFullNotices: 0` (CH-05); repeat Night pass: score 52→52, cash unchanged (idempotent). |

Raw outputs are stored alongside the scripts as `.out` files.

## Summary

- Anchors checked: 26; missing: 0; zero-caller anchors: 0; unexported anchors: 1 (`CONTRACTOR_SERVICES`, module-private).
- lat.md references unresolved: 0.
- Runtime probes: 2 scripts (seed `cch-audit-01`); 0 full-year runs.
- Findings: 9 (1 High, 4 Medium, 4 Low); 5 of them reproduce in the probes (CH-01, CH-02, CH-03, CH-04, CH-05).

## Post-remediation verification (2026-12-31)

All commands were run from the repository root on the fixed tree.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` | PASS — 51 tests, 143 expect() calls (includes the new CH-01…CH-09 regression tests) |
| `bun test tests/unit/entity-readiness/contractors-harvest-gates.test.ts` | PASS — 6 tests, 22 expect() calls |
| `bun prompt_results/entity-readiness/contractors/custom-combine-harvest/probes/probe-booked-vs-immediate.ts` | PASS — immediate and booked both `7288` bu; untrafficable booked deferred (`bookedStandAfter: "mature"`, `bookedCashDelta: 0`); full bin immediate `BIN_FULL` (`immediateCashDelta: 0`) and booked deferred (`binFullNotices: 1`) |
| `bun prompt_results/entity-readiness/contractors/custom-combine-harvest/probes/probe-cch-audit.seed-cch-audit-01.ts` | PASS — observation week 0 `45.45% / 12 / 3500` equals `get_machinery_status` and both `get_shared_market` blocks; booking/cancel cycle unchanged |
| `bunx biome check --write <13 touched files>` | PASS — 6 files reformatted, 0 errors (13 pre-existing warnings in unchanged code paths) |
| `lat check` | Not completed — exceeded ~40s on this limited machine; `lat.md` was not modified by this work |

### New/updated regression tests

- `CH-01 booked harvest defers on an untrafficable field with no charge`
- `CH-01 booked harvest defers outside a dated harvest window`
- `CH-02 booked and immediate contractor harvests price identical combine loss`
- `CH-05 a full grain bin blocks both immediate and booked contractor harvests`
- `CH-06 booked harvest persists a completed work order`
- `CH-03 observation booking quote uses the booking year`
- `CH-03 observation quote strip matches get_contractor_market`
- `CH-04 get_shared_market blocks agree on the same week`
- `CH-07 observation falls back to the run weather seed`
- `CH-08 CONTRACTOR_SERVICES delegates to CONTRACTOR_SERVICE_IDS`
- `CH-09 the ninth week is outside the eight-week booking horizon`
- `tests/unit/entity-readiness/contractors-harvest-gates.test.ts`: non-trafficable field now expects the shared `FIELD_NOT_TRAFFICABLE` refusal code.
