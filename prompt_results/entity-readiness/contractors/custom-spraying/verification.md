# Verification - custom spraying (`spraying`)

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

## What was done

1. Read the full audit prompt (`prompts/plan-prompt/contractors-02-custom-spraying.md`).
2. Read the design corpus first, as instructed: every non-test Markdown file directly under `lat.md/` (including the focused pages `machinery-labor`, `scheduler`, `simulation`, `crop-operations`, `compliance-trade`, `community-welfare`, `events-markets`, `finance`, `finance-night`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`), plus root `README.md` and `CHANGELOG.md`. The two UI pages (`web-client.md`, `operator-dashboard.md`) were read for contractor/spraying relevance only, since the audit scope is the engine/tool surface.
3. Derived the current implementation from source, starting at the registry: `hire_contractor` (`hire-contractor.ts`), `get_contractor_market`/`get_machinery_status` (`machinery.ts`), `get_shared_market` (`foundation.ts`), `spray_field` (`field-work.ts` -> `registry-work-orders.ts#createSprayWorkOrder`), then the engine: `contractor-capacity.ts`, `commercial-helpers.ts#contractorRate`, `coop-system.ts#settleDueContractorBookings`/`boundSprayApplication`/`settleBookingForfeiture`, `crop-operations.ts#applySprayWorkOrder`, `work-order-label-checks.ts`, `application-constraints.ts`, `crop-completion.ts`, `registry-work-order-activation.ts`, `registry-work-order-zones.ts`, `scheduler/index.ts`, `labor-system.ts#runNightDomainPasses`, `observe.ts`/`observe-views.ts`/`observe-alerts.ts`, `scoring.ts#outstandingObligationsCents`, `reputation.ts`, `invariants-extra.ts#assertScheduledItems`, `registry.ts#availableToolsForState`, `dispatcher.ts` external-labour gate, `tool-codes.ts`.
4. Followed callers and writers for every named helper, and checked success and rejection paths, duplicate registrations, schema parity, caller-controlled economics, integer quantities, ids, phase/horizon bounds, persistence across a tick and year boundary.
5. Read committed tests as artifacts (not executed) where they pin intent: `tests/unit/entity-readiness/contractors-custom-spraying.test.ts`, `tests/contractor-quote.test.ts`, `tests/unit/engine/contractor-forfeiture.test.ts`.

## Evidence classes used

| Class | Meaning here | Count |
|---|---|---|
| source-verified | Claim re-derived from current source at the cited symbol/line | All findings and most matrix rows |
| committed-artifact | Claim supported by a committed test or doc artifact, read but not executed | CS-01..CS-10, contractor-quote, contractor-forfeiture pins |
| runtime-probed | Claim supported by an executed dispatcher/engine run | **None** - no probe was authorized or run |
| historical | Prior report content or changelog context | Prior custom-spraying report (superseded), CHANGELOG entries |

Source-derived arithmetic is used only to prove bounded facts (pool sizes, booked shares, rate values, window arithmetic). It is not used to claim that a dispatcher path succeeds.

## What was NOT run

- No `bun test` and no check chain (`check`, `typecheck`, lint, cycles, size gates).
- No dispatcher/engine probe, no fixed-seed 365-day run, no `createRun`/`invokeTool` execution.
- No live model provider.
- No file outside `prompt_results/entity-readiness/contractors/custom-spraying/` was modified. Source, tests, catalogs, configuration and `lat.md/` were read-only.

## Citation resolution

Every `src/farmbench/...ts#symbol` named in the audit prompt was resolved against the current tree: `ContractorService`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `contractorPoolCrewDays`, `contractorBookedShare`, `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE`, `contractorQuotedRateCents`, `bookContractor`, `nextWeekWithCapacity`, `CONTRACTOR_CANCELLATION_PCT`, `cancellationPenaltyCents`, `reputationAdjustedContractorCapacityPct`, `CONTRACTOR_SERVICES`, `hireContractorToolEntry`, `getContractorMarketToolEntry`, `exportToolSchemas`, `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` - all exist; some are private or live in different modules than the prompt's path suggests (for example `CONTRACTOR_SERVICES` is a private local in `machinery.ts` and the published service ids are `CONTRACTOR_SERVICE_IDS` in `contractor-capacity.ts`; `settleDueContractorBookings` is in `coop-system.ts`).

## Limits of this audit

- Runtime behavior (dispatch, booking, settlement, observation) is reasoned from source only and is explicitly **not re-probed**. A claim that a path "works" at runtime would be unsupported; the verdicts therefore separate "implemented and wired" from "observed working".
- Economic viability is not established by one seed (and no seed was run). The economic section reasons from the published rate curve and pool arithmetic. The 900¢ base rate is a reference, not a profitability proof.
- The standard opening includes `sprayer_pull_60ft`; the prompt's "does not own a qualified rig" persona is a counterfactual on the same state. Both are discussed.
- Committed tests are dated evidence of intent; they were read, not executed, so they are not proof that today's source passes them.

## How to reproduce the audit

Read the cited symbols in the listed files at the recorded lines; the evidence matrix in each stage document gives one row per check. For a runtime promotion of any finding, an authorized fixed-seed dispatcher probe would be required (e.g., `createRun({seed: 'subq-audit-spraying-2026'})` -> `hire_contractor {service:'spraying', bookOnly:true, startDay:...}` -> `spray_field {bookingId:..., productId:..., rateLPerAcre:...}` -> Night -> assert the settlement and standing), which this audit was not authorized to run.
