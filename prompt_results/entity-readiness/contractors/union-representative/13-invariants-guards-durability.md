# Stage 13 - Invariants, guard paths and 365-day durability

**Stage question (section 3.13):** verify `assertStateInvariants` holds after the fee posts, after `runTick` and across the year boundary; that too-early, too-late, insufficient-cash and duplicate paths fail safely; and that a fixed-seed 365-day run using the rep reaches terminal state without harness faults or money minting.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**, so the 365-day durability statement is an argument from source, not a measured run.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Settled | Invariants after the fee posts | The dispatcher runs `assertStateInvariants(nextState)` after every mutating call and rejects without committing on failure (`dispatcher.ts` :1618-1639); `assertConsultationState` is in the hub (`invariants.ts` :198; `invariants-extra.ts` :1565-1648) | source-verified |
| Settled | Invariants after `runTick` | `runTick` runs `assertSummaryInvariants` every tick and the full hub when `validate` is true (`tick.ts` :109-118); `endPhase` defaults to full validation on Night close (`facade.ts` :329-335) | source-verified |
| Settled | Year boundary | Clock wraps day 365 into `yearIndex+1` (`clock.ts#advancePhase`); consultation expiry uses absolute days (`info-state.ts` :337-345); annual caps filter on `requestedYearIndex` (`consultation.ts` :302-309). `assertConsultationState` uses `requestedYearIndex` in the cap key (`invariants-extra.ts` :1577) | source-verified |
| Reachable | Too early | No date prerequisite; advice is simply not ready until the Night of arrival (`consultation.ts` :605-611). State stays valid | source-verified |
| Reachable | Too late | Day 365: rejected with field/reason, no posting (:478-494). Day 364: accepted, charged, reply lands on the terminal Night and is never read (UR-06) | source-verified arithmetic |
| Reachable | Insufficient cash | `INSUFFICIENT_FUNDS`, state unchanged (:475-477) | source-verified |
| Reachable | Duplicate | `DUPLICATE_CONSULT`, state unchanged (:417-448) | source-verified |
| Reachable | Wrong phase | `PHASE_NOT_ALLOWED`, state unchanged (`dispatcher.ts` :1242-1262) | source-verified |
| Reachable | Third identical failing call | `LIMIT_REACHED` lock clears next phase (`dispatcher.ts` :1328-1344) | source-verified |
| Settled | No money minting | Fee posting is balanced; refund is the exact reversal; forfeiture posts no cash leg (`consultation.ts` :523-539, :1546-1576); `postLedgerEntry` rejects unbalanced entries (`ledger.ts` :175-191) | source-verified |
| Settled | No double charge across ticks/years | Dedupe on requestKey/brief, one posting per request, no recharge path (stage 10) | source-verified |
| Repeatable | 365-day terminal state | No union-specific throw path was found in one year: `requestConsultation` returns structured rejections, `advanceConsultationNight` is idempotent and bounded, and all union codes are registered. Not measured | not re-probed; source argument only |

## Complete trace

- **Public tool:** `consult_union_rep`, `manage_consultation`, `pay_payroll`.
- **Dispatcher:** `invokeToolCore` (`dispatcher.ts` :1084); invariants (:1618-1639).
- **Tick:** `runTick` (`tick.ts` :83-120) -> `createFinanceSystem` (`finance-system.ts` :130-195) -> `advanceConsultationNight` (:184).
- **Facade:** `endPhase` (`facade.ts` :297-347).
- **Persisted state/invariants:** `assertStateInvariants` (`invariants.ts`), `assertConsultationState` (`invariants-extra.ts` :1565).
- **Symbols:** `assertStateInvariants`, `assertSummaryInvariants`, `assertConsultationState`, `runTick`, `endPhase`, `advanceConsultationNight`, `requestConsultation`.

## Reality vs intent

The invariant plumbing is in place: every mutating consultation call is validated before commit, the Night tick is fully validated, and cash must equal the ledger. All documented guard paths return structured, registered codes without mutating state, and no fee-minting path was found.

Two durability gaps remain:

- **Horizon:** no guard prevents a day-364 request whose reply can never be consumed (UR-06).
- **Invariant completeness:** `assertConsultationState` does not check specialist/topic pairing, `arrival >= requested`, same-year expiry ordering, `requestKey` uniqueness or `secondOpinion` shape, so a forged or regressed record could pass the hub (UR-10). It also does not cross-check that a record with a suggestion has a confidence, or that a `deliverable` belongs to an accountant finance record.

A fixed-seed 365-day run using the rep would, on source reading, reach terminal state (the rep adds no throw path); this is explicitly not claimed as runtime-verified.

## Findings

- **UR-06 (Medium)** - too-late booking is charged but unreadable.
- **UR-10 (Low)** - consultation invariant checks are incomplete.
- **UR-11 (Low)** - retention/id edges in multi-year runs.

## Stage verdict

**Partial.** Guards and settlement are safe in source; the horizon guard and invariant coverage are incomplete, and the 365-day run is not runtime-verified.
