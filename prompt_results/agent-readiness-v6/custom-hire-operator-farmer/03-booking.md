# Stage 3 — Booking (sell: quote/accept/post/record; buy: hire/cancel)

Horizon 365 days; seed/ruleset/scenario: not re-probed. Evidence: **source-verified**.

## Evidence matrix

| Tool / schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `quote_custom_job` (`M/A/E`) | `market-channels.ts:1227`, no hand schema | `quoteCustomJob` (read-only preflight) | none | n/a | none | offer/ownerHours/accepted/buyerStanding | none | `src/farmbench/engine/custom-job-market.ts#quoteCustomJob` | source-verified | Partial (F26-02) |
| `accept_custom_job` (`M/A/E`) | `market-channels.ts:1243`, no hand schema; handler forwards caller `hours`→offFarmHours, `completed`, `daysLate` | `acceptCustomJob` | settles revenue + standing + best-effort field effect (Stage 4); appends `acceptedOfferIds`/`settled` | none (immediate) | `customJobMarket` seam | response data | cash/custom_work net; losses liability | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`; tool wrapper lines 1249–1263 | source-verified | **Fail gate (F26-03/04)** — see Stages 4–5 |
| `post_custom_offer` (`M/A/E`) | `finance.ts:2279` | validates positive safe-integer rate/units; writes `custom_offer:<id>:<rate>:<units>:<licence>` to applications; `licenceGranted===true` self-adds `custom_work_licence` | applications seam (feeds both revenue paths) | n/a | `programsState.applications` | returns key | none | `src/farmbench/tools/registry/finance.ts#post_custom_offer` | source-verified | **Fail (F26-05)** |
| `record_ancillary_income` (`M/A/E`) | `finance.ts:2332`, action `record_ancillary` | wage-only path (caller hours+wage, owner-available gate) or posted-offer path gated by `completedHarvestWorkEvidence` (`NO_WORK_EVIDENCE`) | ledger posting with completion once-key (`custom-work:<y>:<d>:<orderId>` via `hasLedgerOnceKey`) | n/a | `extendedSystems.ancillary` cap seam (separate from accept path) | dominance notice | cash/custom_work/losses/cost accounts | `finance.ts#record_ancillary_income`, `#completedHarvestWorkEvidence` (lines 175–203) | source-verified | Partial (F26-04/05/06) |
| `hire_contractor` (`M/A/E`) | `machinery/hire-contractor.ts:190`; `available: externalLaborAllowed`; required args (`service`/`operation`, fieldId) in `registry.ts#REQUIRED_TOOL_ARGS` | validates service enum, field, acres (whole-field authoritative), capacity via `contractorWeekQuote`; immediate plant/drill rejected with enabling `plant_field`; immediate spraying needs product+rate | immediate: completed contractor order with field effect; future (`startDay`/`bookOnly`): scheduled `contractor_booking` item (no cash held) | Night settlement Stage 4 | scheduled booking items + written spec (boundary/grade/dates/rate) | refusal notices (`withContractorRefusalNotice`) | immediate: priced debit; future: Night debit or 25% forfeiture | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `#contractorWeekQuote` | source-verified | Pass |
| `cancel_contractor_booking` (`M/A/E`) | `machinery.ts:1955` | finds scheduled booking; `cancellationPenaltyFromCostCents(lockedCost)` = 25% (`CONTRACTOR_CANCELLATION_PCT` via `cancellationPenaltyCents(cost,1)`) | `settleBookingForfeiture`: posts penalty, contractor standing −3 (per Night messages), removes item | n/a | booking removed | response penalty/pct | losses/cash penalty once | `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents`, `#cancellationPenaltyCents`; `coop-system.ts#settleBookingForfeiture` | source-verified | Pass |

## Notes

- Idempotency: accept is once-per-offer (`ALREADY_ACCEPTED`); record is once-per-completed-order-per-day (ledger once-key); post is once-per-key (`ALREADY_SETTLED` on identical key — a *different* rate/units for the same offerId creates a second key/offer).
- `hire_contractor` has a gated availability predicate (`externalLaborAllowed`) plus dispatcher livestock-domain filtering in `availableToolsForState` — reachable only when external labour is allowed by state. Pass.
- F26-01 verified fixed: `FIELD_SERVICE_CONTRACTOR` maps `custom_harvest → combine_harvest` (not `till`) in `custom-job-market.ts:103–107`.

## Verdict

**Partially functional.** Buying capacity (hire/cancel) traces cleanly. Selling paths are registered and idempotent, but booking authority (who learns completed/late, who authors offers) is caller-trusted — F26-03/04/05.
