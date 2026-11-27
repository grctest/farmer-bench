# Verification record — `plant` custom-hire audit

## Authorizations and non-claims

- **No dispatcher probe was authorized or run.** Runtime behavior is **not re-probed**. There is no `runtime-probed` claim anywhere in this audit folder.
- `bun test`, the full `bun run check` chain, and all live model providers were **not** invoked.
- No source, test, catalog, configuration or `lat.md/` file was modified. No sibling folder under `entity-readiness/contractors/` was written to.
- `plans/` and `deferred/` were not consulted for status; the current map used was `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus all other non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`.
- Prior audits were not used to establish current status; findings were formed from `src/` first.
- No seed-1 or generic reference profitability is claimed; root `README.md` is a `committed-artifact` stating FarmBench is partial and publishing only scripted-driver NAVs.
- Source-derived arithmetic is used only to prove defects/impossibilities (e.g. fractional cents rejected by `ledger.ts#validateEntries`), never runtime success.

## Persona / scenario recorded for source reasoning

Fixed seed parameter `farmbench` (the default used by publish/handler reads when no seed is supplied), `standard` ruleset, default opening farm, one 365-day season / 1460 phase ticks. This is a reasoning context, not a completed run.

## Gate-by-gate result

| Gate | Result | Decisive source evidence | Class |
|---|---|---|---|
| **Exposed** | pass | One registry entry per tool (`registry.ts#TOOL_BY_NAME` 432–441); `plant` present once in `machinery.ts#CONTRACTOR_SERVICES` (100); closed generated schemas include all handler keys (`input-schema-fallbacks.json#tools.hire_contractor`); provider view `registry.ts#exportToolSchemas` (586–645) | source-verified |
| **Reachable** | partial | Phase `M/A/E`, state filter `registry.ts#availableToolsForState` 510–512, dispatcher gates 967–979 / 1014–1035 / 1106–1135; failed by enterprise-use booking (CP-11) and `bookOnly` default-today (CP-07) | source-verified |
| **Executed** | partial | Immediate redirect `machinery.ts` 974–993; dispatch validation/normalization `dispatcher.ts` 1169, 1387; work-order completion `scheduler/index.ts` 1660–1691; failed by booking not consumed in `plant_field` (CP-06) and no booking linkage in Night settlement (CP-01) | source-verified |
| **Effective** | partial | Capacity/rate math correct (`contractor-capacity.ts` 90–136, 385–400; `commercial-helpers.ts` 8–18); failed by cost-without-stand and stand-without-seed-draw (CP-01), ungated Night plant effect | source-verified |
| **Observable and recoverable** | partial | `ENABLING_TOOL_REQUIRED` names `plant_field`; `CONTRACTOR_UNAVAILABLE` is domain rejection with `nextAvailableWeek`; failed by observation omissions and missing alerts (CP-09), quote divergence (CP-08) | source-verified |
| **Settled and durable** | partial | Single `contractor_expense`/cash posting at Night (`coop-system.ts` 480–492, dedupe 417–418), 25% cancel posting (`machinery.ts` 1459–1475), NAV cash + crop value (`scoring.ts` 508, 951–962); failed by penalty-free lapse (CP-05), missing +2 (CP-04), fractional-cent throw (CP-03) | source-verified |
| **Repeatable and economical** | partial / not verifiable | Pure reseeded pool/share make season paths repeatable in principle; no runtime season run; source proves unsafe guard paths (CP-02, CP-03) and economic mis-settlements (CP-01, CP-04, CP-05) | source-verified / non-claim |

## Trace completeness check (per §3 requirement)

Each stage document contains: public tool/action with exact schema; registration and availability predicate; handler; engine mutation; scheduler/Night caller; persisted state and invariants; observation/alert; ledger/NAV settlement; exact source symbols with file:line; evidence class. A helper/constant/notice without a live caller is treated as a gap, not a loop:
- live: `contractorWeekQuote`, `bookContractor`, `contractorAdjustedRemainingPct`, `contractorRate`, `reputationAdjustedContractorCapacityPct`, `settleDueContractorBookings`, `cancel_contractor_booking` (all have traced callers);
- dead or non-consequential: `CONTRACTOR_BOOKING_CANCELLATION_PCT` alias and `contractorBookingCancellationCents` in `coop-system.ts` (233–243, source-verified no live caller for the latter), `ContractorBooking.cancellationPenaltyCents` (CP-10), `planted_recorded` branch (CP-12), `endDay`/`grade`/`boundaryId` (CP-11).

## Key source-symbol index

| Symbol | Location |
|---|---|
| `ContractorService`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS` | `src/farmbench/engine/contractor-capacity.ts:14`, `:26`, `:39`, `:52`, `:55` |
| `CONTRACTOR_RATE_CEILING_MULTIPLE`, `CONTRACTOR_CANCELLATION_PCT` | `src/farmbench/engine/contractor-capacity.ts:68`, `:71` |
| `contractorPoolCrewDays`, `contractorBookedShare`, `contractorWeekQuote`, `nextWeekWithCapacity`, `bookContractor` | `src/farmbench/engine/contractor-capacity.ts:90`, `:115`, `:229`, `:177`, `:265` |
| `contractorAdjustedRemainingPct`, `cancellationPenaltyFromCostCents`, `reputationAdjustedContractorCapacityPct` | `src/farmbench/engine/contractor-capacity.ts:327`, `:359`, `:385` |
| `contractorRate` | `src/farmbench/engine/commercial-helpers.ts:8` |
| `CONTRACTOR_SERVICES`, `machineryToolEntries`, `bookedCrewDaysForWeek`, `contractorContext` | `src/farmbench/tools/registry/machinery.ts:92`, `:180`, `:105`, `:121` |
| `get_machinery_status`, `get_contractor_market`, `hire_contractor`, `cancel_contractor_booking` | `src/farmbench/tools/registry/machinery.ts:183`, `:844`, `:887`, `:1431` |
| `TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas` | `src/farmbench/tools/registry.ts:380`, `:498`, `:520`, `:586` |
| `EXTERNAL_LABOR_GATED_TOOLS`, `DOMAIN_REJECTION_CODES` | `src/farmbench/tools/tool-codes.ts:95`, `:503` |
| `invokeTool` phase/availability/validation gates | `src/farmbench/runner/dispatcher.ts:1014`, `:1106`, `:1169`, `:1387` |
| `createPlantingWorkOrder` | `src/farmbench/tools/registry-work-order-planting.ts:385` |
| `requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder` | `src/farmbench/engine/input-market.ts:1232`, `:1285` |
| `applyCropWorkOrderCompletion`, `applyPlantCompletion` | `src/farmbench/engine/crop-completion.ts:1397`, `:439` |
| `CONTRACTOR_BOOKING_KIND`, `contractorBookingFieldEffect`, `settleDueContractorBookings` | `src/farmbench/engine/coop-system.ts:230`, `:321`, `:402` |
| `contractorBookingEffectInput`, `runNightDomainPasses`, `createLaborSystem` | `src/farmbench/engine/labor-system.ts:553`, `:582`, `:623` |
| `postLedgerEntry`, `validateEntries`, `accountBalanceCents` | `src/farmbench/engine/ledger.ts:132`, `:389`, `:194` |
| `adjustReputation`, `getCounterpartyReputation` | `src/farmbench/engine/reputation.ts:119`, `:84` |
| `runTick`, `CANONICAL_SYSTEM_ORDER` | `src/farmbench/engine/tick.ts:80`, `:26` |
| `scoreFarmRun`, NAV cash/crop values, `assertStateInvariants` | `src/farmbench/engine/scoring.ts` (`:508`, `:951`), `src/farmbench/engine/state/invariants.ts` |
| `Observation.contractor`, `buildObservation` | `src/farmbench/engine/observe.ts:1503`, `:buildObservation` |
| `get_competitors` / `contractorSource`, `get_shared_market` / `sharedMarketReport` | `src/farmbench/tools/registry/advanced-systems.ts:1780`, `src/farmbench/tools/registry/foundation.ts:612` |

## Evidence-class tally

- `source-verified`: all stage-matrix rows and all 12 findings.
- `committed-artifact`: design-doc intent (`lat.md/*.md`), root `README.md`/`CHANGELOG.md` status prose, published scripted-driver NAV figures, `input-schema-fallbacks.json` as a generated artifact.
- `runtime-probed`: none.
- `historical`: none used to establish status (prior audits not consulted for status).

## Bottom line

Overall **Partially functional**; technical support **partially supported**; economic viability **not verifiable** and source-proven mis-settlements exist. Critical 3 / High 5 / Medium 3 / Low 1. No runtime success asserted.
