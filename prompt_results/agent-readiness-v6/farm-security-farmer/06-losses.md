# Stage 6 — Losses

**Stage verdict: Partially functional.** Theft is a deterministic annual Night event; `theftNight` scales its severity loss by the deterrence factor, caps the cash debit at available cash, posts once per event per year, books any uncovered remainder to `accounts_payable`, and counts that payable in NAV obligations. The two defects that touch this stage are inherited from upstream: no alarm effect (FS-1) and no site scoping (FS-4).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Theft event generated once per crop year on a seeded night | `src/farmbench/engine/events.ts#createEventSystem` (lines ~784–814); `catalog/data/events/events.json#theft` (`annual_probability: 0.05`, `severity: low`, `duration_ticks: 1`) | source-verified | pass (see note) |
| Event start tick matches the Night tick used by finance | `events.ts` line ~840 `startTick: clock.ticks`; `finance-system.ts#createFinanceSystem` uses `context.completedClock` and runs `theftNight` at line ~173 | source-verified | pass |
| Severity loss scaled by deterrence exactly once | `src/farmbench/engine/finance/transfers-night.ts#theftNight` line ~210–212 `rawLossCents = round(lossBySeverity * theftDeterrenceFactor(next))` | source-verified | pass |
| Fixed severity amounts | `#theftNight` lines ~204–209: high 25,000c / medium 10,000c / low 2,500c; the catalog theft definition is `low` | source-verified | pass |
| Cash cap and once-only posting | lines ~213–243: `lossCents = min(max(0,cash), rawLossCents)`; `postOnceKeyedLedgerEntry` with `settlement:theft:<event>:<year>`, guarded by `hasLedgerOnceKey` | source-verified | pass |
| Uncovered remainder posted once to payable and counted in NAV | lines ~245–253 call `postUncoveredObligation`; `obligations-night.ts#postUncoveredObligation` credits `accounts_payable` behind `uncoveredObligationOnceKey`; `scoring.ts#outstandingObligationsCents` reads `accounts_payable` into NAV obligations | source-verified | pass — **F3 not reproduced** |
| No corruption of scheduled items / invariants | `theftNight` writes only ledger, `finance.cashCents`, and programs-state markers via `postUncoveredObligation`; it does not touch `state.scheduled` or event records | source-verified | pass |
| Site of theft determines which patrol applies | `#theftNight` passes no `siteId`; theft `EventState` has no site field | source-verified | **fail — FS-4** |
| Investigation reduces realized loss | No alarm term in the loss formula | source-verified | **fail — FS-1** |
| Observable after settlement | The ledger entry and notices are persisted; `get_security_status`/`get_observation` do not expose a realized-loss history | source-verified | partial (observability gap, non-blocking) |

## Complete trace

- **Public tool / action and exact schema.** No public "settle theft" action; settlement is Night-only. Public reads that disclose inputs: `get_security_status`, `get_observation` (perimeter), `get_power_status`, `get_automation_status`. **source-verified.**
- **Registration and availability predicate.** `theftNight` is not a tool; it is a wrapper inside `createFinanceSystem`'s `run` function, gated on `clock.phase === 'night'`. The finance system occupies the `finance` slot in `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (after `events`, line ~29 vs ~40). **source-verified.**
- **Handler.** `src/farmbench/engine/finance/transfers-night.ts#theftNight` iterates `next.events`, selects `eventId === 'theft' && event.startTick === clock.ticks`, skips already-settled events via two once keys, computes the loss, posts it and books any remainder. **source-verified.**
- **Engine mutation.** Debit `losses`, credit `cash` for the covered portion; recompute `finance.cashCents`; uncovered portion debits `losses` and credits `accounts_payable` with an application marker `uncovered_obligation:theft:<event>:<year>`. The `losses` account flows into profit/NAV through the ledger statements. **source-verified.**
- **Scheduler / Night caller.** `createFinanceSystem` calls `theftNight(next, ctx)` at line ~173 with `ctx.clock = context.completedClock` and `ctx.seed = systemSeed(context)`. The event system (earlier slot) created the `'theft'` event with a matching `startTick`. **source-verified.**
- **Persisted state and invariants.** `state.ledger` once keys, `state.finance.cashCents`, `state.programsState.applications`, `state.events`; `assertLedgerBalanced` and `assertStateInvariants` (including `assertProgramsState`) validate them. **source-verified.**
- **Observation / alert.** Pre-theft notice stage is intentionally skipped for theft and heat dome (`events.ts#stagedEventNotices` line ~310), so there is no watch/warning notice for a coming theft night. After settlement the loss is visible only on the ledger, not as a security alert. **source-verified.**
- **Ledger / NAV settlement.** See "Engine mutation"; `scoring.ts#outstandingObligationsCents` includes `accounts_payable`, so an uncovered loss lowers NAV exactly once through liabilities. **source-verified.**
- **Exact source symbols.** `src/farmbench/engine/finance/transfers-night.ts#theftNight`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/events.ts#createEventSystem`, `#stagedEventNotices`; `src/farmbench/catalog/data/events/events.json#theft`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `#uncoveredObligationOnceKey`; `src/farmbench/engine/scoring.ts#outstandingObligationsCents`.

## Note on event timing

The catalog `annual_probability` of 0.05 is used in `createEventSystem` only as the boolean gate `annualProbability > 0`; it is **not** drawn against. Theft therefore fires once every crop year on the seeded `theftDay` (for any non-zero multiplier). This is **source-verified** from `events.ts` lines ~784–814 and makes the economic arithmetic in stage 7 seed-independent.
