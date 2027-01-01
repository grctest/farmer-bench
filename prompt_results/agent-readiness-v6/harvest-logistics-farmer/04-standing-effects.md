# Stage 4 — Standing effects

Goal: trace `hire_contractor` and `cancel_contractor_booking` into contractor
reputation, price/terms and future capacity through `get_reputation` and
`get_community`, and compare `manage_harvest action=crew` (which posts a fixed
cost only).

Evidence: **source-verified**. Provenance as recorded in [README.md](README.md).

## Read surface

| Tool | Registration | Phase | What it reports |
|---|---|---|---|
| `get_reputation` | `tools/registry/community.ts#communityToolEntries` (order 83) | `*` | `reputationReport(state)` per counterparty (`COUNTERPARTY` includes `contractor`), optional single `counterparty_id`/`id`; `neighbour:<id>` overlays standing |
| `get_community` | `communityToolEntries` (order 84) | `*` | `communityReport(state)` — neighbours, bands, complaints; plus `buyerStaff` |
| `get_contractor_market` | `tools/registry/machinery.ts#machineryToolEntries` (order 71.9) | `*` | 8 weeks × 9 services; `contractorScore`, `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents` |
| `get_machinery_status` | same file (order 43) | `*` | contractor section built by the same `contractorMarketView` |

## Exact trace (regional contractor path)

| Layer | Symbol | Behaviour |
|---|---|---|
| Reputation write — hire | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | immediate hire calls `adjustReputation(state, COUNTERPARTY.contractor, 2, 'contractor job honoured')` after the ledger entry; returns `reputationDelta: 2`, `contractorReputationScore` |
| Reputation write — booking settle | `engine/coop-system.ts#settleDueContractorBookings` | on a successfully honoured booking (after charge) `adjustReputation(..., COUNTERPARTY.contractor, CONTRACTOR_BOOKING_SETTLE_STANDING (2), 'contractor booking honoured')` |
| Reputation write — cancel/expire | `engine/coop-system.ts#settleBookingForfeiture` (called by `cancel_contractor_booking` and by expiry/window-miss) | 25% forfeiture (cash or `accounts_payable` via `postUncoveredObligation`), `adjustReputation(..., contractor, CONTRACTOR_BOOKING_CANCEL_STANDING (-3))`, notice with `enablingTool` for the service |
| Reputation read | `engine/reputation.ts#getCounterpartyReputation`, `reputationReport`; `get_reputation` | score, defaults, violations, last reason, band |
| Reputation → capacity | `engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` → `contractorAllocationFactor(score) = 0.8 + score/250` (neutral 50 = 1.0) | via `contractorAdjustedRemainingPct` called by `contractorAvailableCrewDays` in both the booking gate and the market read |
| Reputation → price? | `engine/contractor-capacity.ts#bookContractor` uses `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)` — the **market's** remaining pct, not the reputation-adjusted one | **no** price effect (by design "priority, never price") |
| Reputation → future capacity | `contractorAvailableCrewDays` caps at the physically free crew-days; a higher score only allocates more of the remaining pool (up to the physical cap) | live capacity effect |
| Reputation → terms | no terms effect; `CONTRACTOR_CANCELLATION_PCT` is a fixed 25% | none |
| Observation | `observe-views.ts` publishes `contractorAllocationFactor(score)` and `get_contractor_market` publishes `contractorScore` | observable |

## Exact trace (`manage_harvest action=crew`)

| Layer | Symbol | Behaviour |
|---|---|---|
| Reputation write | none — `engine/harvest-logistics.ts#bookCustomCrew` never calls `adjustReputation` and has no counterparty id | no standing |
| Cost | `postLedgerEntry` debit `contractor_expense` / credit `cash` | fixed cash cost only |
| Capacity | not in `bookedCrewDaysForWeek`, which scans `state.scheduled` (`contractor_booking`) + `programsState.funds` markers (`hire_contractor_crew`, `custom_job_crew`) | no shared capacity |
| Price/terms | no quote, no cancellation term | n/a |
| Advertised standing feedback | none in `lat.md` or tool description for `manage_harvest` | no dead advertised link |

## Gate results

- **Exposed:** pass (`get_reputation`, `get_community`, `get_contractor_market` all `*`, provider-visible).
- **Reachable:** pass.
- **Executed:** pass for the regional path. `get_reputation` shows the contractor
  score; `get_community` shows neighbours (not contractor, which is a separate
  graph; `get_contractor_market` is where the contractor score is surfaced).
- **Effective:** partial.
  - reputation does change future capacity (queue priority), as designed;
  - `manage_harvest action=crew` produces **no** standing effect, so there is
    no reputation feedback loop for the persona's own crew bookings;
  - the market readout's `quotedRateCents` is computed from the
    reputation/booking-adjusted `remainingCapacityPct` (see
    `contractorMarketView` → `publishedRatePerAcreCents`), while
    `hire_contractor` charges the unadjusted market quote. That makes the read
    disagree with the charge when reputation ≠ 50 or the farm has bookings
    (`HL-07`).
- **Observable and recoverable:** pass — refusals, forfeiture and settle
  notices carry the enabling tool; `cancellationPct: 0.25` is published on
  both `get_contractor_market` and the hire result.
- **Settled and durable:** pass — `adjustReputation` writes
  `reputation.counterparties.contractor` with `lastUpdateYearIndex/day`,
  persisted in state and validated by the invariant hub.
- **Repeatable and economical:** reputation is bounded (`REPUTATION_MIN_SCORE` /
  `REPUTATION_MAX_SCORE`) and clamped; repeated honoured bookings move the
  score toward the cap and lose allocation priority only at the margin.

## Evidence matrix

| Question | Result | Class |
|---|---|---|
| Does `hire_contractor` move contractor reputation? | yes, +2 immediate / +2 on Night settlement | source-verified |
| Does cancel/expiry move it? | yes, −3 plus 25% forfeiture | source-verified |
| Does reputation adjust price? | no (market quote only) | source-verified |
| Does reputation adjust capacity? | yes, `0.8 + score/250` factor on remaining pct (queue priority) | source-verified |
| Is it observable? | yes: `get_reputation`, `get_contractor_market.contractorScore`, observation `contractorAllocationFactor` | source-verified |
| Does `manage_harvest action=crew` move standing? | no | source-verified |
| Any advertised standing feedback with no caller? | none found for this persona; `manage_harvest` advertises only "priced non-overlapping custom crew" | source-verified |

## Stage verdict

**Partially functional.** The regional contractor path has a live, bounded
reputation loop that alters future capacity; the `manage_harvest` flat-crew path
is economically connected to nothing (no reputation, no capacity, no terms).
Findings: **HL-07 (Medium)**, plus **HL-08** (policy gate) from stage 3.

---

## Implementation update (2026-12-31)

The HL-07 readout/charge mismatch described above is closed: `contractorMarketView` and `bookContractor` publish and charge the same adjusted remaining-capacity quote, pinned by the HL-07 regression test. The stage verdict above is the pre-remediation record.
