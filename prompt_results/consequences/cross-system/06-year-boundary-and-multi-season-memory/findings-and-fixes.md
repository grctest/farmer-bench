# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/consequences/cross-system/06-year-boundary-and-multi-season-memory.md`.

**Evidence class: `source-verified` only.** No fixed-seed dispatcher probe was run, so severity is technical/structural; economic magnitude was not measured.

| Id | Severity | Surface | Finding | Exact fix |
|---|---|---|---|---|
| F-01 | Low | Hardened frost gate | `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` has no production caller: 1 occurrence in `src/` (the declaration at `weather.ts:1603`). The live gate is `water-operations.ts#frostHarvestGateForField`, which delegates to `frostHarvestGate`, so the parity assertion is currently inert. | Wire the assertion into `water-operations.ts#frostHarvestGateForField` (assert the returned verdict equals `frostHarvestGate` for the same crop/forecast/override/buffer) or into the harvest gate in `tools/registry-work-orders.ts`, then fail closed on divergence. |
| F-02 | Medium | Honey storage | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` computes `days = input.day === 1 ? 1 : Math.min(365, input.storageDays + 1)`. `bees-winter-storage.ts#settleApiaryWinterAndStorage` calls it for any colony with `honeyKg > 0` on every Night (via `bees.ts` apiary tick). On crop-year day 1 the stored-honey age resets to 1 regardless of how long the honey has been carried. `apiaryStorageQuality` → `dryStorageSuitability` scales `lossPct` by `days ** 0.5` and crystallises above 90 days, so carried honey silently loses its accumulated spoilage/grade downgrade. | Track storage age independently of the rolling-average denominator (e.g. add `honeyStoredSinceYearIndex/Day` and derive `days = absoluteOrdinal(clock) - storedOrdinal`, or carry the counter across day 1 without resetting when `honeyKg > 0`). Remove the `input.day === 1 ? 1` reset. |
| F-03 | Medium | Deep-compaction carryover readout vs persisted state | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` (`DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9`) computes `carried = deep * 0.9^yearsElapsed`, and `observe-alerts.ts#deepCompactionCarryoverAlerts` publishes it with `basis: 'persisted-state'`, `settlementInput: true`. But no production write path applies that decay to `field.deepCompaction` at the year boundary: `agronomy.ts` never decays `deepCompaction`, and tillage (`crop-operations.ts`) only writes it on a till completion (deep relief plus `uplift*0.15`). The alert therefore says "carried into next year at 0.9X" while grading (`soilGradingQualityFactor`) and NAV (`environmentalQualityBreakdown`) read `X`; the readout and the settled truth diverge. | Either apply the carry once on the day-365 Night (stamp a `deepCompactionYearIndex` and store the carried value so retries are idempotent), or change the alert to an explicitly advisory forecast (`basis: 'advisory-projection'`, `settlementInput: false`, distinct id) and make it clear the persisted value is unchanged. |
| F-04 | Low | Notice observation dates | `src/farmbench/engine/observe-views.ts` (notice mapping, around line 7757) builds `date: resolveDate(state.clock.yearIndex, notice.day, notice.phase)` while top-level `yearIndex` is `notice.yearIndex ?? state.clock.yearIndex`. A notice recorded in year 0 and observed in year 1 gets a year-0 label but a year-1 nested date and ISO date. That is a cross-year mislabel in the agent-facing notice record. | Use the notice's own year: `resolveDate(notice.yearIndex ?? state.clock.yearIndex, notice.day, notice.phase)` (and require the year on persisted notices, see F-05). |
| F-05 | Low | Notice year index persistence | `src/farmbench/persistence/persisted-json.ts` validates that `state.notices` is an array but never validates `notice.yearIndex`, and `observe-views.ts` falls back to `state.clock.yearIndex` when it is absent. A legacy or hand-built saved state can therefore present a prior-year notice as a current-year notice, defeating the stated stale-alert guard (`NoticeState.yearIndex`). | Validate `yearIndex` as a non-negative safe integer for every notice in `parsePersistedState` (or fail with a migration-backed backfill); remove the `?? state.clock.yearIndex` fallback from observation once persisted states are guaranteed to carry it. |

## Required regression pairs

Each finding needs a positive and a negative regression. Suggested source-test pairs (not executed in this pass):

| Finding | Positive regression | Negative regression |
|---|---|---|
| F-01 | Build a field mismatched to `frostHarvestGate` and assert `assertFrostHarvestGateParity` throws; the real `frostHarvestGateForField` passes parity on the same inputs. | A candidate returning a different `qualityRisk` or warnings fails closed; a matching candidate does not throw. |
| F-02 | Store honey with moisture 19% and warm storage, advance to day 1 of year 1 without emptying the colony, and assert `storageDays` and `apiaryStorageQuality().lossPct` do not drop. | An empty colony (`honeyKg = 0`) resets storage days to 0/1 and a fresh harvest starts a new clock; a carried lot does not. |
| F-03 | After the chosen fix, crossing day 365 night once produces the exact persisted `deepCompaction` that `deepCompactionCarryover` predicted, and a replay of the same tick does not decay it twice. | A field with no deep compaction stays neutral; a mid-year deep rip changes `deepCompaction` only by the tillage path, never by the carryover readout. |
| F-04 | Notice recorded in year 0 day 360 observed on year 1 day 5 keeps `date.yearIndex = 0`, `date.runDay = 360`, and a year-0 ISO date. | A current-year notice keeps the current year in `date` and top-level `yearIndex`. |
| F-05 | `parsePersistedState` rejects a notice missing `yearIndex` or with a negative/fractional value; a migrated valid state round-trips unchanged. | A valid notice passes validation and observation does not substitute the current clock year. |

## Resolved since prior audit

The previous report in this folder (`prompt_results/consequences/cross-system/06-year-boundary-and-multi-season-memory/`) recorded a single finding.

| Prior finding | Status | Current evidence |
|---|---|---|
| F-01 `weather.ts#assertFrostHarvestGateParity` — no reference in `src/` beyond its declaration | **Still open** | `rg` over `src/farmbench/**` (non-test) finds 1 occurrence (the declaration at `weather.ts:1603`). `frostHarvestGateForField` at `water-operations.ts:863` calls `frostHarvestGate` directly and never invokes the parity assertion. |

No prior finding was resolved by a new implementing symbol. The prior audit also verified only anchor presence; this pass adds F-02…F-05 found by tracing the actual write/read paths across day 365.

## Notes on further observations (not filed as findings)

- `postUncoveredObligation` keys its marker and once-key by `clock.yearIndex` (`uncovered_obligation:<source>:<year>`), so an identical source can post once per year. That is the intended once-per-crop-year annual obligation; it is not double-posting within a year and the ledger still retains the prior year's posting.
- `covenantsNight` clears `lender_consent:new_debt` and the capex-funds flag on day 1. This is a documented one-year consent reset (LEND-09); debt, interest and the ledger are untouched.
- `perennialPaybackAlerts` and `weedManagementAlerts` correctly separate advisory ids from settlement ids (`weed_projection:*`, `COMPACTION_PROJECTION_ID`), and `namedDeadlines` filters projection ids.
- `terminalSettlementPayout` is intentionally the forced-liquidation basis while `terminalNavCents` is holding unless the outcome is non-completed/bankrupt. This matches `scoreFarmRun`'s documented terminal-basis rule and is not a basis mix.
