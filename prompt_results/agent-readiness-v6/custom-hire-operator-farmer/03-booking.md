# Stage 3 — Booking (selling custom work, buying contractor capacity)

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run.

Persona: the operator booking work. Two directions must be distinguished: **selling** services to neighbours (`quote_custom_job` → `accept_custom_job`, or `post_custom_offer` → `record_ancillary_income`) and **buying** contractor capacity (`hire_contractor`, `cancel_contractor_booking`).

## Gate verdicts

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | **Pass** | Six tools registered once; `accept/quote` only in `market-channels`; `post/record` in `finance`; `hire` in `hire-contractor`, `cancel` in `machinery`. |
| Reachable | **Pass** | All opening-reachable in `M/A/E`; `hire_contractor` also depends on `externalLaborAllowed` (true by default). |
| Executed | **Partial** | `hire_contractor` executes real field effects and posts cash; `accept_custom_job` settles cash but creates no effective work order. |
| Effective | **Fail** for the sell side | Offers do not refresh, deadlines are not enforced, capacity is not consumed on the sell side, and completion is caller-attested. |
| Observable / recoverable | **Partial** | Rejection codes are specific (`NO_OFFER`, `ALREADY_ACCEPTED`, `LICENCE_REQUIRED`, `UNKNOWN_NEIGHBOUR`, `CAPACITY_EXCEEDED`, `CONTRACTOR_UNAVAILABLE`); accepted jobs vanish from observation and have no cancellation path. |
| Settled / durable | **Partial** | Ledger posts once per offer id and is balanced, but the liability leg is double-charged and the cap state is not shared. |
| Repeatable / economical | **Fail** on neighbour demand (three one-shot offers). |

## Evidence matrix

| Tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `quote_custom_job` | Generated fallback (COMMON keys: `offerId`/`id`; unused `hours`/`completed`/`daysLate` also present). | `marketChannelsToolEntries` order 78.5, `markets`, `M/A/E`. | `quoteCustomJob`. | None. | None. | Reads offers + `acceptedOfferIds`. | Returns offers, `ownerHours`, `accepted`, `buyerStanding`. | None. | `custom-job-market.ts#quoteCustomJob` (285–318). | source-verified |
| `accept_custom_job` | Generated fallback (`offerId`, `hours`, `completed`, `daysLate`), **no required args**. | Order 78.6, `markets`, `M/A/E`. | `acceptCustomJob(state, offerId, {offFarmHours, completed, daysLate})` at market-channels.ts 1412–1425. | Posts ledger; appends `acceptedOfferIds` and `settled` rows; may append a synthetic work order (unreachable). | No scheduler/Night caller on this path. | `extendedSystems.customJobMarket` validated by `assertExtendedSystemsState` (unique accepted ids, settled ⊆ accepted, safe-int revenue, owner hours ≥ 0, valid dates). | Only through `quote_custom_job`'s `accepted` flag; not in observation. | cash debit net / `custom_work` credit net; `losses` debit liability / cash credit liability. | `custom-job-market.ts#acceptCustomJob` (325–543), `#customJobStanding` (106–130), `#customJobFieldEffect` (133–198). | source-verified |
| `post_custom_offer` | Generated fallback (`offerId`, `rateCents`, `units`, `licenceRequired`, `licenceGranted`). | `financeToolEntries` order 58.5, `finance`, `M/A/E`. | Inline `invoke` at finance.ts registry 2705–2753. | Appends one `custom_offer:<id>:<rate>:<units>:<licence>` row; with `licenceGranted:true` also appends `custom_work_licence` for free; no cash, no cap. | None. | `programsState.applications` strings (unique key, no count cap). | `customHire` observation slice reads posted offers. | None. | `tools/registry/finance.ts#post_custom_offer`. | source-verified |
| `record_ancillary_income` | Generated fallback (`offerId`, `units`, `rateCents`, `offFarmHours`, `wageCentsPerHour`, `ownerHours`, `completed`, `daysLate`, `clientId`, `fuelCents`, `laborCents`, `wearCents`, `travelCents`, `workOrderId`, `machineId`, …). | Order 59, `finance`, `M/A/E`. | Inline `invoke` at finance.ts registry 2758–3235. | Posts ledger; writes `extendedSystems.ancillary` cap state and a custom completion marker; adjusts reputation on late/failed. | No Night caller. | `ancillary.incomeCents/capYearIndex/capDay/capPhase/recordedThisPhaseCents`, `programsState.funds[completionKey]`; invariants bound them. | `customHire` cap slice. | cash ± net, cost debits, `custom_work` credit recorded, `losses` debit liability. | `tools/registry/finance.ts#record_ancillary_income`; `#completedHarvestWorkEvidence` (196–224); `engine/ancillary-income.ts#customWorkLateLiabilityCents`. | source-verified |
| `hire_contractor` | Generated fallback (`service`, `fieldId`, `acres`, `startDay`, `bookOnly`, `rateCentsPerAcre`, `productId`, `rateLPerAcre`, …). Required alternatives service/operation, fieldId/field_id. | Order 72, `machinery`, `M/A/E`, `available: externalLaborAllowed`. | `hireContractorToolEntry` inline `invoke`. | Immediate: real harvest/spray/till/tiling effects, cash posting, completed contractor work order. Future: appends a `contractor_booking` scheduled item with locked cost and written spec; no cash now. | `settleDueContractorBookings` runs in the Night labour pass (`labor-system.ts` line 550 → `runNightDomainPasses`). | `scheduled` `contractor_booking` bounded by `FOUNDATION_BOUNDS.maxContractorTerms`; `programsState.funds[contractor_booking_deferrals:*]`; work orders. | Refusal notices with enabling tools; `get_contractor_market`. | cash/`contractor_expense` (or `structures` for tiling) postings. | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`, `#bookedCrewDaysForWeek` (113–140); `engine/coop-system.ts#settleDueContractorBookings` (1138). | source-verified |
| `cancel_contractor_booking` | Generated fallback (`bookingId`/`booking_id`). | Order 72.5, `machinery`, `M/A/E`. | Inline `invoke` → `settleBookingForfeiture`. | Removes the scheduled item; posts 25% forfeiture (cash or AP via uncovered obligation) and contractor reputation −3. | None needed. | `scheduled`, ledger, `accounts_payable` if cash short. | `CONTRACTOR_BOOKING_FORFEITED` notice. | `contractor_expense` debit / cash credit (or AP). | `engine/coop-system.ts#settleBookingForfeiture` (740), `#contractorBookingCancellationCents`. | source-verified |

## Complete trace

1. **Offer discovery.** `publishedCustomJobOffers` derives one offer per `farm`/`coop` neighbour plus any `custom_offer:` rows. The opening has three qualifying neighbours → three offers (source-verified from `catalog/data/community/neighbours.json`).
2. **Quote.** `quoteCustomJob` returns each offer with `ownerHours = round(units × hoursPerUnit)` and `buyerStanding = getBuyerStanding(state, COUNTERPARTY.contractor).score`. It never settles.
3. **Accept.** `acceptCustomJob` resolves the offer, refuses a repeat by `acceptedOfferIds`, checks the optional licence, checks `UNKNOWN_NEIGHBOUR` only when `daysLate > 0` or `completed === false`, runs `ownerHourConflict` against 12 hours, applies the per-call phase cap and its own season sum, computes liability, posts the ledger, appends the accepted id and a settled row. `completed` defaults to `true`, `daysLate` to `0`: **the caller decides the outcome**.
4. **Deliver?** Only when `completedCleanly` does it call `customJobFieldEffect`. The helper maps the service through `FIELD_SERVICE_CONTRACTOR` (now ordered: `custom_harvest → combine_harvest`, `custom_tillage → till`, `custom_spraying → spraying` — F26-01 addressed), then searches `state.fields` for `id === offer.clientId || parcelId === offer.clientId`. `clientId` is always `neighbour:<id>` (or `neighbour:<offerKey>`), while the opening field is `F-001` / parcel `home_place_40`; no field can match. The work-order branch is therefore unreachable, no `contractor_booking` is appended, `bookContractor` is discarded, and no crew capacity is reserved. Even if it bound, `contractorBookingWorkOrder` maps `combine_harvest → harvest` and `spraying → spray`, which `applyFieldOperationCompletion` (crop-operations.ts 1656–1665) does not affect.
5. **Posted-offer path.** `post_custom_offer` writes the offer row; `record_ancillary_income` requires a completed, machine-bound harvest work order (`completedHarvestWorkEvidence`) before it will settle, then applies the cumulative phase/season cap, prices caller-supplied costs, and applies late liability once.
6. **Buy capacity.** `hire_contractor` quotes the physical pool, refuses when unavailable, charges cash, applies a real field effect for harvest/spray/till/tiling, records-only for baling/hauling/trucking, and moves contractor reputation +2. Future bookings persist cost and terms and settle at Night; cancellation forfeits 25% and docks contractor standing.
7. **Observation.** `customHire` shows posted offers, contractor buyer standing and the ancillary remaining cap; it does not show neighbour offers or accepted jobs. `get_contractor_market` shows pool capacity.

## Findings

- **CH-01** (Critical) — accept pays without reachable delivery; field effect cannot bind.
- **CH-02** (Critical) — self-authored offers and split cap ledgers.
- **CH-03** (High) — liability double-charged on the accept path (Stage 5).
- **CH-04** (High) — double standing hit, bypassed published hit, reputation farming (Stage 6).
- **CH-05** (High) — immediate hire does not draw down the pool.
- **CH-06** (High) — static offer supply, unenforced deadlines.
- **CH-08** (Medium) — per-call owner hours, no scheduler/wellbeing coupling.
- **CH-09** (Medium) — divergent accept/record paths.
- **CH-10** (Medium) — licence self-grant.
- **CH-14 / F26-02** (Low) — no per-tool schema/fallback entry for quote/accept.
