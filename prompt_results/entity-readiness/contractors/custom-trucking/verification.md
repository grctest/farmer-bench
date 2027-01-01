# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe was run: `bun test`, the full check chain and a live
model provider were not executed.

## Source symbol anchors

All 26 anchors named by the prompt resolved (file present, symbol present).
Occurrence counts are approximate identifier matches across `src/farmbench/*.ts`.

| Anchor | File | Symbol | Notes |
|---|---|---|---|
| `src/farmbench/engine/contractor-capacity.ts#ContractorService` | yes | yes | exported union includes `trucking` |
| `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS` | yes | yes | `trucking: 900` |
| `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK` | yes | yes | `trucking: 31` |
| `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` | yes | yes | `3` |
| `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` | yes | yes | `trucking: 50` |
| `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` | yes | yes | seeded 0.85–1.15 |
| `src/farmbench/engine/contractor-capacity.ts#contractorBookedShare` | yes | yes | Gaussian around peak |
| `src/farmbench/engine/commercial-helpers.ts#contractorRate` | yes | yes | 1+1.5·booked², 10c ceil, 2.5× cap |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` | yes | yes (re-export) | `2.5` |
| `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents` | yes | yes | delegates to `contractorRate` |
| `src/farmbench/engine/contractor-capacity.ts#bookContractor` | yes | yes | capacity gate, offer ignored |
| `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` | yes | yes | used by combine observation |
| `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | yes | yes (re-export) | `0.25` |
| `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents` | yes | yes | locked cost × 0.25 |
| `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | yes | yes | 0.8 + score/250 |
| `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | yes | yes (module-local) | includes `trucking` once |
| `src/farmbench/tools/registry/machinery.ts#hireContractorToolEntry` | yes | yes (re-exported) | order 72 |
| `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` | yes | yes | order 71.9 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | provider-visible schemas |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | phase tick + invariants |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | contractor block + allowExternalLabor |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | balanced double entry |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | NAV + profit |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | hub |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | `85` |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | referenced per prompt note |

## Additional symbols checked in this pass

| Symbol | File | Exists |
|---|---|---|
| `CONTRACTOR_SERVICE_IDS` | `contractor-capacity.ts` | yes |
| `CONTRACTOR_SERVICE_LABELS` | `contractor-capacity.ts` | yes |
| `CONTRACTOR_SERVICE_ENABLING_TOOL` | `contractor-capacity.ts` | yes |
| `contractorAdjustedRemainingPct` | `contractor-capacity.ts` | yes |
| `contractorAvailableCrewDays` | `contractor-capacity.ts` | yes |
| `nextWeekWithCapacityFor` | `contractor-capacity.ts` | yes |
| `contractorAllocationFactor` | `contractor-capacity.ts` | yes |
| `CONTRACTOR_CANCELLATION_PCT` | `contractor-terms.ts` | yes |
| `CONTRACTOR_BOOKING_SETTLE_STANDING` | `contractor-terms.ts` | yes |
| `CONTRACTOR_BOOKING_CANCEL_STANDING` | `contractor-terms.ts` | yes |
| `settleDueContractorBookings` | `coop-system.ts` | yes |
| `settleBookingForfeiture` | `coop-system.ts` | yes |
| `contractorBookingFieldEffect` | `coop-system.ts` | yes |
| `contractorBookingAlerts` | `observe-alerts.ts` | yes |
| `tillBookingAlerts` | `observe-alerts.ts` | yes |
| `contractorMarketView` | `machinery.ts` | yes |
| `cancel_contractor_booking` | `machinery.ts` | yes |
| `sharedMarketReport` | `foundation.ts` | yes |
| `PUBLISHED_CONTRACTOR_SERVICES` | `advanced-systems.ts` | yes |
| `availableToolsForState` | `registry.ts` | yes |
| `externalLaborAllowed` | `labour-management.ts` | yes |
| `EXTERNAL_LABOR_GATED_TOOLS` | `tool-codes.ts` | yes |
| `cdlGateForHaul` | `task-assignments.ts` | yes |
| `FARM_CDL_EXEMPT_MILES` | `task-assignments.ts` | yes |
| `axleLimitLb` | `calibrated-livestock.ts` | yes |
| `operatorQualifiedForOperation` | `scheduler/index.ts` | yes |
| `haulComplianceVerdict` | `scheduler/index.ts` | yes |
| `recordedOnlyContractorBookingsForState` | `workforce.ts` | yes |
| `bookedCrewDaysForWeek` | `hire-contractor.ts` | yes |
| `contractorContext` | `hire-contractor.ts` | yes |
| `nextAvailableWeekForService` | `hire-contractor.ts` | yes |
| `assertScheduledItems` | `invariants-extra.ts` | yes |
| `outstandingObligationsCents` | `scoring.ts` | yes |

## Source files cited

- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/contractor-terms.ts`
- `src/farmbench/engine/commercial-helpers.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/labour-management.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/task-assignments.ts`
- `src/farmbench/engine/calibrated-livestock.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/record-state.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/tool-codes.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md` | yes |
| `lat.md/machinery-labor.md#Contractor capacity` | yes |
| `lat.md/machinery-labor.md#Labor` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Committed test contracts (read, not executed)

- `tests/unit/entity-readiness/contractors-custom-trucking.test.ts` — CT-01..CT-17.
- `tests/contractor-hire-recorded-only.test.ts`.

These are `committed-artifact` evidence only; they were not run in this pass.

## Summary

- Prompt-named anchors checked: 26; missing: 0.
- Additional symbols checked: 34; missing: 0.
- lat.md references unresolved: 0.
- Runtime probes executed: 0.
- Overall result: **Partially functional** (source-verified), economic result
  not re-probed.

---

## Implementation re-verification (2026-12-31)

All six findings were verified against the current tree; F-02 and F-05 needed
code changes (already applied), F-01/F-03/F-04/F-06 were already enforced in
the tree and now have explicit regressions.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-custom-trucking.test.ts` | **28 pass / 0 fail** |
| `bunx biome check src/farmbench/tools/registry/machinery/hire-contractor.ts src/farmbench/engine/state/record-state.ts src/farmbench/engine/observe-views.ts tests/unit/entity-readiness/contractors-custom-trucking.test.ts` | 0 errors, 5 pre-existing warnings |
| `bun test tests/contractor-hire-recorded-only.test.ts` | 4 pass / 2 fail — pre-existing `combine_harvest` failures (`ENABLING_TOOL_REQUIRED` with no crops catalog, `FROST_RISK` on mature stand), unrelated to this change set |

### Finding → regression map

- F-01: CT-18 "the booking scan reaches nine weeks ahead and refuses the tenth"
  (week +8 accepted; week +9 `CONTRACTOR_UNAVAILABLE`, `horizonEndWeek === currentWeek + 9`).
- F-02: CT-18 "a trucking booking for a sub-area bills and persists the requested acres"
  (`acres === 10`, `lockedCostCents === 10 × quotedRatePerAcre`, `crewDays === 1`,
  `contractorSpec.acres === 10`; over-field `CAPACITY_EXCEEDED` with no booking).
- F-03: CT-18 "a pending trucking booking raises a haul_load alert until cancelled"
  (alert `contractor:trucking:<id>`, `enablingTool === 'haul_load'`, `25%` in message; removed after cancel).
- F-04: `Observation.contractor.quotes` now declares `hauling`, `tiling`, `trucking`, `baling`
  (type-only; consumed without casts by the typed test).
- F-05: CT-18 asserts `contractorSpec.startDay === 5` from the typed field;
  `observe-views.ts` no longer casts `contractorSpec`.
- F-06: CT-18 "immediate trucking needs no grain lot because it moves nothing"
  (OK, `recordedOnly: true`, `nextEnablingTool: 'haul_load'`, inventory unchanged, one ledger posting).

### Environment limits

- No 365-day dispatcher run was executed (scope/compute limit); no golden or
  reference artifacts were regenerated.
- No `bun run types` (whole-repo) was run; biome check covered the touched files.
