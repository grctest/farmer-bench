# 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed harvest through quote, booking, penalty or honour, locked cost,
grain delivered and NAV; verify pool reseeding, standing and quote history durability in a
second season, and that guard paths fail safely; report technical support and economic
viability separately.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Fixed-seed quote → book → cancel cycle reconciles exactly | runtime-probed | probe `bookingCycle`: locked 140000, penalty 35000 = 25%, cash −35000, standing 50 → 47, booking row removed | PASS |
| Fixed-seed quote → book → settle cycle reconciles exactly | runtime-probed | probe `matureParity`/`idempotency`/`settlement`: cash −140000 once, score +2 once, grain lot 7552 bu, stand cleared | PASS |
| The pool reseeds per crop year | source-verified | `contractorPoolCrewDays(seed, service, weekIndex, yearIndex)` draws from `yearIndex*365 + weekIndex*7`; probe passed `yearIndex` implicitly | PASS |
| The booked-share noise reseeds per year | source-verified | `contractorBookedShare` same coordinate + 1 | PASS |
| Standing survives across seasons | source-verified | part of `state.reputation`, persisted; no per-year reset | PASS |
| Quote history is seed-addressed, not stored | source-verified | `contractorWeekQuote` recomputes from the seed; there is no persisted quote history (and none is required by the design) | PASS |
| Invariants cover the booking row | source-verified | `state/invariants-extra.ts#assertScheduledItems` (safe-integer, service id, field exists, composite identity) | PASS |
| No invariant is violated after settlement | source-verified, runtime-probed | probes called the settlement; the committed test also calls `assertStateInvariants(next)` | PASS |
| Guard paths fail safely | source-verified, runtime-probed | immature (`CROP_NOT_MATURE`), 0% capacity (`CONTRACTOR_UNAVAILABLE`), wrong phase (phase lock), cancel (−3/25%), unavailable week — probes in `probes/` | PASS |
| A fixed-seed 365-day run can reach terminal state | **not probed** | no full-year dispatcher run was authorised/executed | Not verified |
| Profitability of `combine_harvest` | **not established** | source-derived only — base 3500¢/acre at low fee weeks; the grain value is priced in `applyCropWorkOrderCompletion`; no seed-level economic evidence | Not established |
| Technical support | source-verified | the service is exposed, reachable, executed and settled as described (with the CH-01/CH-02/CH-05 divergences) | See verdict |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor`, `cancel_contractor_booking`,
  `get_contractor_market`, `get_contractor_rate`, `get_machinery_status`,
  `get_shared_market` (+ observation).
- **Registration and availability predicate**: `availableToolsForState` /
  `isToolAvailableInPhase`; dispatcher `EXTERNAL_LABOR_DISABLED` / `PHASE_NOT_ALLOWED`.
- **Handler**: `hire-contractor.ts#hireContractorToolEntry`, `machinery.ts`
  `cancel_contractor_booking` / `get_contractor_market`.
- **Engine mutation**: `coop-system.ts#settleDueContractorBookings`,
  `crop-completion-harvest.ts#applyHarvestCompletion`, `ledger.ts#postLedgerEntry`,
  `reputation.ts#adjustReputation`.
- **Scheduler / Night caller**: `labor-system.ts#runNightDomainPasses`.
- **Persisted state and invariants**: `state/scheduled`, `state/reputation`,
  `state/ledger`, `state/inventory`; `assertStateInvariants`.
- **Observation / alert**: see stage 11.
- **Ledger / NAV settlement**: `contractor_expense`; `scoreFarmRun` → `computeNav`.
- **Source symbols**: `contractor-capacity.ts#contractorPoolCrewDays`,
  `#contractorBookedShare`, `#contractorWeekQuote`, `#bookContractor`;
  `coop-system.ts#settleDueContractorBookings`; `scoring.ts#scoreFarmRun`;
  `tick.ts#runTick`; `observe.ts#buildObservation`;
  `state/invariants.ts#assertStateInvariants`.

## Stage verdict

**Partially functional (invariants and repeat message source-verified, partial runtime
probe).**

- **Technical support:** the loop is technically wired end to end; the divergences in
  CH-01/CH-02/CH-05 and the observation drift in CH-03 are the remaining defects.
- **Economic result:** **not established.** The probes verified the arithmetic of one
  fixed-seed booking cycle (140,000¢ for 40 acres at 3,500¢/acre; 35,000¢ forfeiture),
  but no 365-day fixed-seed run has been executed and neither the 3,500¢ reference rate
  nor one seed establishes this service's profitability.

## Findings

- `CH-01` / `CH-02` / `CH-05` — booked-path parity and storage gate.
- `CH-03` — observation vs booking capacity.
- `CH-09` — the bookable horizon is eight weeks, not nine.
