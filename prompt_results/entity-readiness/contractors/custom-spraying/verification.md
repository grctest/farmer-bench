# Verification

Source re-verification on 2026-12-28 against the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md` tree. **No runtime fixed-seed dispatcher probe was authorised or executed.** Evidence class for every current status claim in this report is `source-verified`; the existing test file `tests/unit/entity-readiness/contractors-custom-spraying.test.ts` was inspected only as a committed artifact and is not treated as proof of today's runtime behavior.

## Method

1. Read the non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`, focusing on `machinery-labor.md`, `scheduler.md`, `simulation.md`, `crop-operations.md`, `compliance-trade.md`, `community-welfare.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` and `tools.md`.
2. Starting at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, traced `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState`/`isToolAvailableInPhase` → `validateToolArgs` → `invokeTool` → `hireContractorToolEntry`/`getContractorMarketToolEntry`/`getMachineryStatus`/`getSharedMarket`/`spray_field` → engine helpers → scheduler/Night → observation → ledger/scoring → invariants.
3. Verified the published constants and formulas by reading the exact exported symbols and their callers; re-derived the key arithmetic by hand (not by executing the engine).
4. Ran only static inspection commands (source reads, ripgrep, JSON schema key inspection) plus one in-process schema introspection of `exportToolSchemas()` to confirm the exported `hire_contractor` input surface. No `bun test`, no full check chain, no model provider, no dispatcher run.

## Source symbol anchors (prompt section 4)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` |
|---|---|---|---|---|
| `engine/contractor-capacity.ts#ContractorService` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#BASE_RATE_CENTS` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#PEAK_WEEK` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#contractorPoolCrewDays` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#contractorBookedShare` | yes | yes | yes | 1 file |
| `engine/commercial-helpers.ts#contractorRate` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#contractorQuotedRateCents` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#bookContractor` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#nextWeekWithCapacity` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#cancellationPenaltyCents` | yes | yes | yes | 1 file |
| `engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | yes | yes | yes | 1 file |
| `tools/registry/machinery.ts#CONTRACTOR_SERVICES` | yes | yes | no (module-private) | 3 uses in file |
| `tools/registry/machinery.ts#hireContractorToolEntry` | yes | yes | yes (re-export) | 1 definition |
| `tools/registry/machinery.ts#getContractorMarketToolEntry` | yes | yes | yes | 1 |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | 1 |
| `engine/tick.ts#runTick` | yes | yes | yes | 1 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 2 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 1 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 1 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 1 |
| `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 1 |
| `engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 2 |
| `engine/application-constraints.ts#carryoverPlantBackDays` | yes | yes | yes | 2 |

Additional symbols verified by reading (not all in the prompt's anchor list): `contractorAvailableCrewDays`, `contractorAdjustedRemainingPct`, `contractorWeekQuote`, `nextWeekWithCapacityFor`, `contractorServiceEnablingTool`, `bookedCrewDaysForWeek`, `contractorContext`, `contractorMarketView`, `contractorBookingWorkOrder`, `contractorBookingFieldEffect`, `deferAwaitingEnablement`, `settleDueContractorBookings`, `settleBookingForfeiture`, `boundSprayApplication`, `applySprayWorkOrder`, `applySprayWorkOrderCore`, `createSprayWorkOrder`, `bindRunnableCropWorkOrder`, `activateCropWorkOrderCore`, `checkStandardSprayBlocks`, `applySprayLabelChecks`, `operatorQualifiedForOperation`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `contractorForfeitureCents`, `CONTRACTOR_BOOKING_SETTLE_STANDING`, `CONTRACTOR_BOOKING_CANCEL_STANDING`.

## Source files cited

- `src/farmbench/engine/contractor-capacity.ts` — present
- `src/farmbench/engine/contractor-terms.ts` — present
- `src/farmbench/engine/commercial-helpers.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/competitor-arena.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/work-orders.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-zones.ts` — present
- `src/farmbench/tools/work-order-label-checks.ts` — present
- `src/farmbench/tools/work-order-planning.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present

## Stage verdict summary

| Stage | Status | Findings |
|---|---|---|
| 1 Identity/discovery | functional with gaps | F3, F5, F7, F9 |
| 2 Effect vs record | partial | F0, F1, F4 |
| 3 Seasonal capacity | functional with gaps | F7, F11 |
| 4 Booking/capacity | functional with gaps | F4, F7, F10, F11 |
| 5 Pricing/reputation | partial | F2, F9 |
| 6 Enabling gates | partial | F1, F8 |
| 7 Cancellation/failures | functional with gaps | F4, F10 |
| 8 Dependencies | partial | F0 |
| 9 Settlement/NAV | functional (source-verified) | — |
| 10 Standing | functional (source-verified) | F2 side-effect |
| 11 Observation | partial | F3, F5, F6 |
| 12 Profit/repeatability | technical partial; economic not re-probed | F0, F10 |

## Evidence class ledger

| Claim class | What it is based on | What it does not prove |
|---|---|---|
| `source-verified` | Current `src/` symbols and callers read on 2026-12-28 | It does not prove a dispatcher path succeeds at runtime |
| `committed-artifact` | Existing tests/CHANGELOG referencing behavior | It is not proof that today's tree behaves identically |
| `runtime-probed` | None in this audit | No run was executed |
| `historical` | Prior partial reports/README from interrupted run (reviewed, superseded) | Prior claims were re-derived, not trusted |

## Guards not runtime-probed

The following paths were proven only by source reading and must be re-checked with a fixed-seed public dispatcher probe if one is later authorised: peak-week `CONTRACTOR_UNAVAILABLE`; productless `ENABLING_TOOL_REQUIRED`; booked-window no-rig failure (F0); `spray_field` PHI/REI/pollinator/drift blocks; 25% cancellation and −3; +2 settlement; cross-year booking settlement; quote/rate divergence (F2).
