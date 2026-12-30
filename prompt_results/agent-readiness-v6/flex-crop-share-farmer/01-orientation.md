# 01 — Orientation

**Question:** can the agent see leases, terms, installments, notice/renewal days, scheduled share settlements, auction windows and renegotiation requests before the deadlines?

**Evidence class:** source-verified only. Runtime not probed.

## Tools inspected

| Tool | Domain / action | Phase | Registration & availability | Provider schema | Evidence |
|---|---|---|---|---|---|
| `get_lease_status` | leases / get_lease_status | `*` | `leasesToolEntries` (order 29.6); no `available`/`prerequisite`; admitted | generated fallback, read-narrowed (`lease_id`, `leaseId`, `action`, …); optional `leaseId` | source-verified |
| `get_land_auctions` | leases / get_land_auctions | `*` | `landAuctionsToolEntries` (order 106); admitted | generated fallback, read-narrowed | source-verified |
| `get_observation` | observe / get | `*` | `observeToolEntries`; admitted | `observe` domain read schema | source-verified |
| `get_upcoming_obligations` | finance / get_obligations | `*` | `financeToolEntries`; admitted, `readOnly:true` | hand-written closed schema (`horizonDays` etc.) | source-verified |

All four are phase `*`, have no active-domain prerequisite and are not placeholders, so they are reachable on day 1 from the opening state.

## Trace

### `get_lease_status` — `src/farmbench/tools/registry/leases.ts#leasesToolEntries`

- **Handler:** filters `state.leases.agreements` by optional `leaseId`/`lease_id`; `UNKNOWN_LEASE` if an id was requested and missing. For each agreement returns `...agreement`, `structure ?? 'fixed'`, `noticeFiledDay` (from `programsState.applications` `lease_notice:<id>:…`), `noticeFiledYearIndex`, the `leaseNoticeStatus(...)` projection (`noticeRequiredDay`, `noticeRecurrenceDay`, `noticeRecurrenceYearIndex`, `noticeMissed`), `upcomingRent`, and `settlements: pendingLeaseSettlements(state, leaseId)`.
- **Engine mutation:** none — pure read.
- **Scheduler/Night caller:** none.
- **Persisted state read:** `state.leases.agreements` (`LeaseAgreement` fields: `annualRentCents`, `installments`, `noticeDay`, `renewalDay`, `structure`, `parcelId`, `landlordId`, `basis`, `animalUnitMonths`, `rateCentsPerAum`, `pastureFieldId`, `noticeYearIndex`, `renewalYearIndex`), `state.programsState.applications`, `state.scheduled` (for `settlements`), `state.inventory`, `state.market` (for quotes).
- **Observation/alert:** `pendingLeaseSettlements` publishes the Night quote (`quotedLandlordCents`, null when blocked) without posting.
- **Ledger/NAV:** none.
- **Gap:** `upcomingRent[i].unpaid` is `(structure not flex/crop_share) && day >= state.clock.day`. A past, unpaid installment reports `unpaid:false`, so the readout hides the missed installment (see FL-1). It also does not list `get_upcoming_obligations`-style overdue rent.

### `get_land_auctions` — `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`

- **Handler:** merges catalog `landAuctions.auctions` with persisted `state.landAuctions.lots` (owner state), and returns `renegotiations: state.landAuctions?.renegotiations ?? []`, `lastAuctionYearIndex` / `lastAuctionDay`.
- **Engine mutation:** none.
- **Night caller:** `closeExpiredLandAuctions` in `src/farmbench/engine/financial-lifecycle.ts` closes expired lots after the fact.
- **Persisted state read:** `landAuctions.lots`, `landAuctions.renegotiations`, `state.market` (via `commodityCycleIndex`), `state.neighbours` (for quotes).
- **Gap:** the renegotiation list is visible here rather than on `get_lease_status`; the pending request's `decisionDueYearIndex`/`decisionDueDay` are surfaced. An emitted notice for a missed notice deadline is only on `Observation` (below).

### `get_observation`

- **Handler:** `src/farmbench/engine/observe.ts#buildObservation`, which composes `observe-views.ts` and `observe-alerts.ts`.
- **Lease-relevant slices:** `alerts` / named deadlines from `observe-alerts.ts`: `lease:<id>:notice` (day `lease.noticeDay`, enabling `give_lease_notice`), `lease:<id>:renewal` (day `lease.renewalDay`, enabling `get_lease_status`), plus `lease_rent:<item.id>` (from `upcomingObligationItems(state, 60)` for `item.kind === 'lease_rent'`). `cashFlow` is built from `upcomingObligationItems(state, 14)`.
- **Caveat:** `lease:<id>:notice` fires for every active lease and uses the current `yearIndex` even when `noticeYearIndex` is the next year; a stale notice status is not filtered here (the readout in `get_lease_status` is the only term-scoped one).
- **Ledger/NAV:** none (read projection).

### `get_upcoming_obligations`

- **Handler:** `src/farmbench/tools/registry/finance.ts` → `upcomingObligationItems(state, requestedHorizon)` (`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`), read-only.
- **Lease payables:** for each active fixed/grazing agreement it evaluates day 1 and day 215 for the current and next crop year, with `pastUnpaid` derived from ledger once keys; scheduled `crop_share_settlement` items are also included via `PAYABLE_SCHEDULED_KINDS`.
- **Known misstatement:** for `crop_share_settlement` rows the amount is `item.amountCents` — the gross crop-share revenue or flex base rent — not the landlord share/trigger amount (FL-5). The same number reaches `Observation.cashFlow`.
- **Ledger/NAV:** none; this is the payable wall used by `project_cash_flow` and the finance alert.

## Evidence matrix

| Required property | Observed | Source symbol | Class |
|---|---|---|---|
| Structures visible | `structure`, `basis`, `animalUnitMonths`, `rateCentsPerAum` returned | `leases.ts#leasesToolEntries` | source-verified |
| Annual rent + installments visible | `annualRentCents`, `installments` returned; `upcomingRent` derives from `LEASE_INSTALLMENT_DAYS` | as above / `lease-engine.ts#LEASE_INSTALLMENT_DAYS` | source-verified |
| Notice/renewal days visible | `noticeDay`, `renewalDay`, `noticeRequiredDay`, `noticeRecurrenceDay`, `noticeMissed` | `leases.ts#leaseNoticeStatus` | source-verified |
| Scheduled shares visible | `settlements` from `pendingLeaseSettlements`, incl. `quotedLandlordCents` | `lease-engine.ts#pendingLeaseSettlements` | source-verified |
| Auction windows visible | catalog `opens_day`/`closes_day` + persisted lots | `land-auctions.ts#landAuctionsToolEntries` | source-verified |
| Renegotiation requests visible | `renegotiations` on `get_land_auctions` with decision deadline | `land-auctions.ts#landAuctionsToolEntries` | source-verified |
| Missed installment visible | **No** — `unpaid` flips to false once the day passes (FL-1) | `leases.ts#leasesToolEntries` | source-verified |
| Payable wall correct for shares | **No** — gross/base shown instead of landlord share (FL-5) | `obligations-night.ts#upcomingObligationItems` | source-verified |

## Stage result

- **Exposed:** yes for all four reads.
- **Reachable:** yes from the opening state in every phase.
- **Executed:** read-only, no mutation.
- **Effective:** yes with the two caveats above (FL-1 hidden missed installment, FL-5 payable misstatement).
- **Observable/recoverable:** mostly yes; the `lease` deadline alerts and payable wall are present.
- **Settled/durable:** n/a.
- **Outcome: partially functional** (orientation exists; two disclosure defects).

