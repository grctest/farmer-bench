# Stage 12 — Profit, invariants and repeatability

**Status:** Source-consistent; not runtime-probed. **Evidence class:**
source-verified for the arithmetic and invariant wiring; no `runtime-probed`
claim.

## Fixed seed / ruleset / horizon

No dispatcher run was executed, so no seed, ruleset, opening scenario or
horizon was chosen for evidence. Any profitability statement from a future
probe must fix these explicitly; generic reference profitability and the
900¢/acre reference do not establish this entity's profitability.

## Intent

Reconcile a fixed-seed 365-day season through quote → booking → penalty or
honour → locked cost → real freight → NAV, repeat to prove pool reseeding,
standing and quote history persist; guard paths fail safely; report technical
support and economic viability separately.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Quote → locked cost arithmetic | `lockedCostCents = Math.round(ratePerAcre * acres)`; `ratePerAcre` is the quote (`contractorQuotedRateCents`); capped 2250 | source-verified |
| Expense once | immediate: one `postLedgerEntry`; future: one `postLedgerEntry` at Night, item removed + notice-id guard | source-verified |
| NAV at booking | `scoreFarmRun` → `computeNav` → `outstandingObligationsCents` adds `amountCents` for unsettled `contractor_booking` | source-verified |
| NAV at settlement | cash drops by cost; obligation released; net effect equals the locked cost (not double) | source-verified |
| No inventory change | recorded-only path leaves `state.inventory` untouched; NAV inventory unchanged | source-verified |
| Standing persists | `state.reputation.counterparties['contractor']` written by `adjustReputation`, survives tick/year | source-verified |
| Pool reseeds per year | `contractorPoolCrewDays` address includes `yearIndex`; the draw differs by year | source-verified |
| Quote history persists in state | only current bookings/quotes are derived; settled bookings leave notices and ledger postings — quote history is not a separate persisted ledger | source-verified |
| Invariant hub runs | `runTick` → `assertStateInvariants` on night; `assertScheduledItems`, `assertReputation` | source-verified |
| Guard: peak starvation | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek`; no state mutation beyond notice | source-verified |
| Guard: wrong phase | `PHASE_NOT_ALLOWED`; state unchanged | source-verified |
| Guard: 0% capacity | `contractorRate` `RangeError` / `CONTRACTOR_UNAVAILABLE` result; non-destructive | source-verified |
| Guard: CDL/axle block | real delivery path codes `REGULATORY_BLOCK` / `AXLE_FROST_LIMIT` | source-verified |
| Guard: cancellation | 25% forfeiture + −3 standing; no grain/receivable | source-verified |
| Guard: phantom delivery | recorded-only settlement no-ops field effect; no inventory change | source-verified |
| Repeatability across season | deterministic seeded draws keyed on seed/service/week/year; no wall-clock/random state | source-verified |
| Committed test contract | `tests/unit/entity-readiness/contractors-custom-trucking.test.ts` (CT-01..CT-17) and `tests/contractor-hire-recorded-only.test.ts` encode the same expectations; read, **not executed** | committed-artifact |

## Complete trace (stage 12)

- **Public tools / actions** — `hire_contractor`, `cancel_contractor_booking`,
  `get_contractor_market`, `get_machinery_status`, `get_shared_market`,
  `schedule_delivery`/`haul_load`/`settle_elevator` (separate path).
- **Schema** — stage 01; response payloads publish locked cost, quote,
  cancellation penalty and recorded-only flag.
- **Registration / availability** — stage 01 / 04.
- **Handler** — `hireContractorToolEntry`, `settleDueContractorBookings`,
  `settleBookingForfeiture`, `contractorWeekQuote`, `bookContractor`.
- **Engine mutation** — ledger, finance, scheduled, reputation, programsState
  funds markers, notices.
- **Scheduler/Night caller** — `runTick` → `createLaborSystem` →
  `settleDueContractorBookings`; real delivery through scheduler + elevator.
- **Persisted state / invariants** — `assertStateInvariants`,
  `assertScheduledItems`, `assertReputation`.
- **Observation / alert** — stage 11.
- **Ledger / NAV settlement** — stage 09.
- **Exact source symbols** — `scoreFarmRun`, `computeNav`,
  `outstandingObligationsCents`, `runTick`, `assertStateInvariants`,
  `assertScheduledItems`, `assertReputation`, `contractorPoolCrewDays`,
  `contractorWeekQuote`, `bookContractor`, `settleDueContractorBookings`.

## Technical support vs economic viability

- **Technical support:** source-complete for the recorded-only service. No
  critical or high defect found; medium/low findings are in
  `findings-and-fixes.md`.
- **Economic viability:** not established. The 900¢ base, 2250¢ ceiling and
  25% forfeiture are published constants; no fixed-seed 365-day run was
  executed, and no profit/loss result is claimed.

## Runtime status

Not re-probed. No `bun test`, full check chain, or live model provider was
run, per the prompt's instruction and the absence of operator authorization for
a public-dispatcher probe.
