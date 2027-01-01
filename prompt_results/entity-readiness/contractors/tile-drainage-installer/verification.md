# Verification

Static re-verification on 2026-12-28 against the current `src/`, `lat.md/` and committed test tree. No dispatcher probe, no `bun test`, and no live provider call were run.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read from the current `src/` tree; symbol/constant/schema present and used by the traced code path |
| `committed-artifact` | Existing committed tests or reports; used only to confirm acceptance expectations, never to assert current runtime behaviour |
| `runtime-probed` | A fixed-seed dispatcher invocation; **none were performed** |
| `historical` | Prior audit notes; not relied on for current status except where re-verified in source |

## Method

1. Read design docs: `lat.md/machinery-labor.md`, `scheduler.md`, `simulation.md`, `land-water.md`, `crop-operations.md`, `weather.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md` (non-test docs only; `lat.md/tests/**` and `lat.md/.cache/**` excluded).
2. Traced `TOOL_REGISTRY` → `exportToolSchemas` → `providerVisibleTools` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → handlers:
   - `get_machinery_status` / `get_contractor_market` / `get_shared_market` / `get_contractor_rate` / `get_drainage_status`
   - `hire_contractor` / `cancel_contractor_booking` / `install_tile` / `repair_tile` / `manage_water_ops`
3. Followed engine mutations: `contractorWeekQuote` → `bookContractor` → `contractorTileInstallEffect` → `installTile`; `settleDueContractorBookings` → `postLedgerEntry` → `adjustReputation`; `settleFieldWeatherAndSoil` → `blowoutProbabilityForField` → `applyTileBlowout`; `repairTileBlowout`; `setOutletBlocked`.
4. Followed observation/ledger/scoring/invariants: `buildObservation`, `contractorMarketView`, `observe-views.ts` quote strips, `scoreFarmRun`/`fieldTileValueCents`, `assertStateInvariants`.
5. Executed a read-only `exportToolSchemas()` projection to confirm the provider schema shape for `hire_contractor` (static registry read; not a dispatcher call). This confirmed the generated schema is 413 keys wide, includes the tiling-relevant keys and the required alternatives, and that `fieldId` is canonicalised to `field_id`.
6. Inspected the committed acceptance regression `tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` as an artifact to compare expectations; this is a `committed-artifact`, not a current-pass claim.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/**/*.ts` |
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
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` (re-exported from `contractor-terms.ts`) | yes | yes | yes | 13 |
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
| `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` | yes | yes | yes | 4 |

`CONTRACTOR_SERVICES` is a module-private array in `src/farmbench/tools/registry/machinery.ts` (F-10). It exists and is used; it is not exported, which matters only because the prompt cites it as a named symbol.

## Additional symbols traced (not in the prompt anchor list)

| Symbol | File | Role |
|---|---|---|
| `contractorAdjustedRemainingPct` | `src/farmbench/engine/contractor-capacity.ts` | reputation/arena-adjusted remaining pct |
| `contractorAvailableCrewDays` | `src/farmbench/engine/contractor-capacity.ts` | physically capped available crew-days |
| `nextWeekWithCapacityFor` | `src/farmbench/engine/contractor-capacity.ts` | capacity-aware next-week scan |
| `contractorWeekQuote` | `src/farmbench/engine/contractor-capacity.ts` | published quote row |
| `CONTRACTOR_SERVICE_LABELS` | `src/farmbench/engine/contractor-capacity.ts` | "Tile drainage installation" display name |
| `contractorTileInstallEffect` | `src/farmbench/engine/coop-system.ts` | durable tile install |
| `settleDueContractorBookings` | `src/farmbench/engine/coop-system.ts` | Night settlement / forfeiture |
| `settleBookingForfeiture` | `src/farmbench/engine/coop-system.ts` | 25% penalty + −3 standing |
| `contractorBookingAlerts` / `tillBookingAlerts` | `src/farmbench/engine/observe-alerts.ts` | booking alerts (no tiling alert) |
| `installTile` / `DEFAULT_TILE_SYSTEM` | `src/farmbench/engine/tile-drainage.ts` | drainage asset |
| `tileDrainageForSoilWater` / `effectiveDrainageCoefficientMmPerDay` / `drainageTrafficabilityGain` | `src/farmbench/engine/tile-drainage.ts` | physical drainage effect |
| `stormTileBlowoutProbability` / `applyTileBlowout` / `repairTileBlowout` / `tileBlowoutCooldownActive` | `src/farmbench/engine/tile-drainage.ts` | blowout lifecycle |
| `setOutletBlocked` | `src/farmbench/engine/tile-drainage.ts` | outlet maintenance |
| `fieldTileValueCents` | `src/farmbench/engine/scoring.ts` | NAV valuation of tile |
| `externalLaborAllowed` | `src/farmbench/engine/labour-management.ts` | external-labour gate |
| `PUBLISHED_CONTRACTOR_SERVICES` | `src/farmbench/tools/registry/advanced-systems.ts` | shared market enum |

## Source files cited (all present)

`src/farmbench/engine/contractor-capacity.ts`, `contractor-terms.ts`, `commercial-helpers.ts`, `coop-system.ts`, `tile-drainage.ts`, `agronomy-field-weather.ts`, `soil.ts`, `scheduler/work-orders.ts`, `crop-operations.ts`, `reputation.ts`, `ledger.ts`, `scoring.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `tick.ts`, `labour-management.ts`, `water-operations.ts`, `infrastructure-assets.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `state/invariants-foundation.ts`, `state/foundation-seams.ts`, `run-config.ts`; tools `registry.ts`, `registry/machinery.ts`, `registry/machinery/hire-contractor.ts`, `registry/foundation.ts`, `registry/advanced-systems.ts`, `registry/field-work.ts`, `registry/infrastructure.ts`, `registry/water-operations.ts`, `registry/markets.ts`, `input-schema-fallbacks.ts`, `registry-types.ts`; runner `dispatcher.ts`, `tool-validation.ts`.

## Design docs read

`lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/land-water.md`, `lat.md/crop-operations.md`, `lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/engine-support.md`, `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md`, `lat.md/spatial-internals.md`, `README.md`, `CHANGELOG.md`.

## What was verified vs. not verified

Verified from source:

- Service id, labels, constants, registry uniqueness, provider visibility, external-labour hiding, quote/status/shared-market surfaces.
- Booking validation (`fieldId`, integer acres, crew-day derivation, phase, horizon, overlap, cancellation term, no capacity mint from price).
- Tile installation path (`contractorTileInstallEffect` → `installTile`), Night settlement, cancellation forfeiture, reputation deltas, ledger structure, NAV inclusion, observation/alert projections, invariants.

Not verified (and explicitly not claimed):

- That a live dispatcher round accepts/commits these calls (no fixed-seed probe was authorised/run).
- That a 365-day fixed-seed run can reach a terminal state or that tile drainage is profitable.
- That the committed acceptance test file currently passes (it expects a 9-week surface that the source does not implement — F-02).
- That modeled storm/outlet probabilities are calibrated; only that they are wired and state-changing.

## Evidence summary

| Check | Result |
|---|---|
| Prompt source anchors | 26 checked, 26 present; 1 expected non-export (`CONTRACTOR_SERVICES`, private duplicate) |
| Cited source files | all present |
| Design doc files | all present |
| Committed acceptance regression inspected | yes (expects 9-week horizon, `structures` debit, tile install, standing +2/−3) |
| Runtime probes | 0 performed |
| High findings | 1 (F-01 NAV basis mismatch) |
| Medium findings | 5 (F-02, F-03, F-04, F-05, F-06) |
| Low findings | 6 (F-07, F-08, F-09, F-10, F-11, F-12) |
| Critical findings | 0 |

## Limits

- Source-derived arithmetic (e.g. F-01's NAV delta) is conditional on the traced path executing; it is not a runtime measurement.
- No live provider, no full check chain, no `bun test`.
- Prior audit folders (including `agent-readiness-v6`, `agent-environmental-readiness-v2`, etc.) were not used to establish current status.

---

# Implementation verification (2026-12-31)

Post-implementation re-verification after applying the F-01..F-12 fixes. The
original audit sections above are preserved as the audit-time record.

## Commands run and results

| Command | Scope | Result |
|---|---|---|
| `bun test tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` | acceptance + new F-01..F-12 regressions | **36 pass / 0 fail** (210 expects) — previously 20 tests with 2 failures on the 9-week scan |
| `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts tests/unit/entity-readiness/contractors-custom-spraying.test.ts` | shared quote-strip length changes in sibling contractor tests | **63 pass / 0 fail** (after updating the 8→9 week assertions) |
| `bun test tests/contractor-quote.test.ts` | shared contractor quote surface | **18 pass / 0 fail** (after updating 8→9 week assertions) |
| `bun test tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` | shared quote-strip length | **all combine-harvest tests pass** (0 fail) |
| `bunx biome format --write <13 touched files>` | formatting | formatted 13 files, fixed 3 |
| `bunx biome check <touched src files>` | lint | 0 errors; 14 pre-existing warnings (unused-import / noShadow, not introduced here) |
| `bunx tsc --noEmit` | full type check (required for `WorkOrderEffectData` change) | exit 0 |
| `lat check` | design-doc graph after editing `lat.md/tests/unit-root.md` | 300 pre-existing repo-wide errors; none attributable to this change |

## Source changes

- `src/farmbench/engine/contractor-capacity.ts` — added `CONTRACTOR_QUOTE_WEEKS = 9`; `bookContractor` candidate scan uses it.
- `src/farmbench/engine/coop-system.ts` — `contractorTileInstallEffect(state, fieldId, acres, { paidRateCentsPerAcre })`: paid basis in `TileSystem.installCostCentsPerAcre`, derived geometry, `installYearIndex`, trafficability gate; settlement passes locked rate and reports trafficability reason.
- `src/farmbench/engine/scheduler/work-orders.ts` — new `tile_install` variant on `WorkOrderEffectData`.
- `src/farmbench/engine/observe-alerts.ts` — `tillBookingAlerts` includes `tiling` with `cancel_contractor_booking` + penalty.
- `src/farmbench/engine/observe-views.ts` — quote strip length uses `CONTRACTOR_QUOTE_WEEKS`.
- `src/farmbench/tools/registry/foundation.ts` — shared market week block uses `CONTRACTOR_QUOTE_WEEKS`; descriptions updated to nine weeks.
- `src/farmbench/tools/registry/machinery.ts` — `get_machinery_status` / `get_contractor_market` use `CONTRACTOR_QUOTE_WEEKS`; descriptions updated.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — nine-week horizon via `CONTRACTOR_QUOTE_WEEKS`; tiling booking rate enforcement (F-07); tiling trafficability gate (F-12); tiling immediate install passes paid rate; `custom_hire` operation + `tile_install` effect (F-11).
- `tests/...` — new F-01..F-12 regression blocks in `contractors-tile-drainage-installer.test.ts`; stale 8-week expectations in `contractor-quote.test.ts`, `contractors-custom-tillage.test.ts`, `contractors-custom-combine-harvest.test.ts`, `contractors-custom-spraying.test.ts` updated to 9 weeks.
- `lat.md/tests/unit-root.md` — quote-surface test description updated from eight to nine weeks.

## Known pre-existing unrelated failures (not introduced or fixed here)

- `tests/unit/entity-readiness/contractors-contractor-only-capacity.test.ts` — 4 failures where `plant_field` rejects `contractorBookingId` (`additionalProperties`); pre-existing in the tree, outside this entity's scope.
- `tests/unit/tools/shared-market-service.test.ts` — 2 failures (default service expectation `drill` vs `plant`; `baling` accepted by the service enum); pre-existing, unrelated to the tiling changes.
