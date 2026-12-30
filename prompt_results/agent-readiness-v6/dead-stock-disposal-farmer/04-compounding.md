# 04 — Compounding

Trace Night fines, cap, neighbour complaints, outbreak probability, cash
clamping, and ruleset behaviour.

Evidence class: **source-verified**. Runtime not re-probed.

## Night wiring

| Step | Symbol | Behaviour |
|---|---|---|
| Composer | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | calls `disposalCompoundingNight(next, ctx)` after `inspectionLotteryNight` and before `crpRentalNight` |
| Wrapper | `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` | one-liner → `advanceDisposalCompounding(state, ctx.clock, ctx.seed)` |
| Engine | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` | for each herd in `state.livestock`, `staleDisposalClock(herd, clockOrdinal)`; charge, complaint, outbreak, settlement key, notice |
| Tick | `src/farmbench/engine/tick.ts#runTick` | clock advances first, then systems run in canonical order (`finance` before `scoring`/`observation`), then `assertSummaryInvariants` and `assertStateInvariants` |
| Other Night caller | `src/farmbench/engine/scheduler/index.ts` → `runNightAutomations` (phase `night`) | **not** the compounding path; it calls `advanceWasteInspectionNight` |

## Charge, cap, complaint, outbreak, clamp

| Effect | Formula / constant | Persisted effect |
|---|---|---|
| Charge | `min(30_000, round(1_500 * 1.5^daysLate))` per stale herd per Night (`disposalCompoundCharge`) | `payOrAccrue(ledger, clock, memo, 'fines', fineCents)` → debit `fines`, credit `cash`/`accounts_payable`; `finance.cashCents = accountBalanceCents(ledger,'cash')` |
| Cash clamp | `payOrAccrue` clamps to `max(0, cash)` and carries the shortfall to `accounts_payable`; NAV counts `accounts_payable` in `outstandingObligationsCents` (`scoring.ts`) | balanced ledger, persisted payable |
| Neighbour complaint | `recordNeighbourComplaint(next, nearestNeighbour ?? neighbours[0], clock)` — no `detail` ⇒ `-12` standing, `complaints+1` | `neighbours[].standing` (clamped 0..100), mirrored reputation |
| Outbreak | `uniform(seed, 'disposal.avian', clock.day, rngPhaseCoordinate(year, phase, 'outbreak', herd.id), 0) < min(0.25, 0.03*daysLate)` if herd has no disease | stamps `disease: {pathogen:'enteric', severity:0.4, daysRemaining:14, quarantined:false}` |
| Settlement key | `disposalSettlementKey(herdId, movementId)` per death + `${key}@${clockOrdinal}` night key, stored in `extendedSystems.disposalCompoundedMovementIds` (≤512, high-water `HW-<herd>-<ordinal>`) | dedupe across Night re-runs; invariant `invariants-extra.ts` accepts only `DISP-`/`HW-…-N` keys |
| Notice | `NOTICE-DISPOSAL-<herd>-<year>-<day>`, code `DISPOSAL_COMPOUND` | `next.notices`; `noticeEnablingTool` maps to nothing for `DISPOSAL_COMPOUND` (no enabling tool hint on the notice) |

## Ruleset gate

- `RulesetId = 'realism_v1'` is the only literal in
  `src/farmbench/engine/state/advanced-systems-state.ts`.
- `advanceDisposalCompounding` has **no ruleset read**. It runs unless
  `state.extendedSystems.enableDisposalCompounding === false`, i.e. compounding
  is **default-on** in every run that does not set the opt-out flag.
- The `disposalCompoundingNight` doc comment still says "(realism-gated
  inside)" — stale comment (F9).
- `tests/unit/engine/chunk-t7-disposal.test.ts` still asserts a `standard`
  Night close is a no-op. That expectation has no correspondent in current
  source (DS-03 was already recorded as not reproducible); the dormant test is
  a committed-artifact lead, not proof of current behaviour.

## Effects on the durable record

- Each stale Night adds a `DISP-…@ordinal` key and a `HW-…-ordinal` key;
  after 512 keys the oldest are trimmed. Because the high-water key is re-added
  on every charged Night, the 512-cap does not itself resurface charges.
- The `disposalCompoundedMovementIds` list is **not** pruned when the underlying
  death is disposed; it only ever grows with each stale Night, per death.
- Cash clamp means a bankrupt farm still carries the fine as `accounts_payable`
  and NAV falls; `covenantsNight` runs after this step and sees the debt.

## Findings at this stage

- **F1 (Critical, cross-ref 03):** the care-ledger eviction makes the *same*
  disposed death stale again, so compounding restarts with no new mortality.
- **F2 (High, cross-ref 02):** `staleDisposalClock` prices the backlog from the
  newest death only; with a 1-day-old and a 10-day-old carcass the `daysLate`
  and charge reflect the newer one (under-charging) and may return null while
  `deadStockDisposalGate` says overdue.
- **F3 (High, DS-04, cross-ref 06):** the compounding path does **not** read
  `deadStockDeadlineHours(0.5)` or disposal duty charges; those are charged by
  `advanceWasteNightTick`, and the automation inspection duplicates the spill
  liability. See 06.
- **F8 (Low):** `disposalCompoundingNight` doc comment claims a ruleset gate
  that no longer exists; `DISPOSAL_COMPOUND` notice carries no `enablingTool`.

## Gate assessment

- Exposed: pass.
- Executed: pass (source shows the Night caller and the posting).
- Effective: **partial** (charge, complaint, outbreak and clamp are wired; but
  the amount can be priced off the wrong death and can repeat for disposed stock).
- Settled/durable: **partial** (`payOrAccrue` balanced, NAV includes payables,
  invariants check keys; but the underlying pairing is not durable).
