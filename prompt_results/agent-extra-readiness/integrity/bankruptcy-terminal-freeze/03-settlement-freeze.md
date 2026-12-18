# Stage 3 — Settlement freeze: do settlement calls stop mutating cash and ledger in the bankrupt state?

Status: **PARTIAL**

## The contract

- `lat.md/finance.md#Obligations, tax, and bankruptcy`: the bankruptcy gate is shared by snapshots, dispatcher and scoring.
- `lat.md/runner-internals.md#Guards, limits, and validation`: terminated runs keep `reflect` and `get_*` reads; mutations are blocked.
- `lat.md/scoring.md#NAV and outcomes`: `terminalSettlementPosting` posts only on the forced-liquidation basis; "holding attempts post nothing".

## What works

### Tool-driven settlement is blocked

Every tool call (single, batch, or direct) reaches `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1084`). Once
`bankruptcyReason(session.run.state)` is non-null, `isTerminatedCallBlocked` (`src/farmbench/runner/invoke-guards.ts:17-24`)
rejects every non-`reflect`, non-read-only tool with `BANKRUPT` (`dispatcher.ts:1285-1295`). `sell_spot`, `pay_*`,
`borrow_*`, `file_*`, `end_phase` and `end_day` are all mutations and are blocked. The rejection does not touch farm state;
`rejectedToolEnvelope` only charges a session round (`dispatcher.ts:762-773`).

### The engine clock is frozen

`endPhase` (`src/farmbench/engine/facade.ts:297-347`) calls `isBankrupt(run.state)` before `runTick` and returns the run
unchanged when true (336-338). Because the Night finance composer runs only inside a tick, no later Night can settle.
`advanceSleepDays` (`src/farmbench/runner/phase-advance.ts:287-319`) also checks bankruptcy at the top of each morning, and
`runDispatcherNoopYears` (`src/farmbench/runner/dispatcher-scripted.ts:88-98`) breaks on it.

## What is broken or partial

### BT-03 (Medium) — the freeze is at tick boundaries, not within the declaring Night

`runTick` (`src/farmbench/engine/tick.ts:83-120`) advances the clock and then runs every system in order without
re-checking bankruptcy between systems or between the passes of the finance composer. The finance composer
(`src/farmbench/engine/finance-system.ts:130-195`) runs `interestAccrualNight` at line 182, and that pass calls
`serviceDueTermLoans` (`src/farmbench/engine/finance/lending-night.ts:63-103, 89`). `serviceDueTermLoans` can set
`finance.defaultedLoanId` (`src/farmbench/engine/finance.ts:682-698`), at which point `bankruptcyReason` already returns
`loan_default`. The remaining passes at `finance-system.ts:183-192` still run and can still post: for example
`inventoryCarryChargeNight` (`finance-system.ts:62-99`, called at 188) posts a cash/storage ledger entry under active
supply shocks, and property-tax/upkeep/interest/settlement passes run after the default too. `covenantsNight`
(`finance-system.ts:192`) then finalizes the insolvency counters on the post-default state.

Chain: `endPhase` (pre-tick check only, `facade.ts:336`) → `runTick` (`tick.ts:98-104`) → `finance` system
(`finance-system.ts:182`) → `interestAccrualNight` → `serviceDueTermLoans` → sets `defaultedLoanId`
(`finance.ts:682-698`) → later passes `finance-system.ts:183-192` continue posting.

Impact: the terminal NAV and cash are those of a state that kept settling for the rest of the Night after bankruptcy
became true. It is bounded to one Night (the next tick is frozen), but it contradicts the documented "bankruptcy freezes
settlement" guarantee and makes the terminal mark depend on pass ordering rather than on the state at bankruptcy.

**Fix:** re-check `bankruptcyReason` between finance passes (or in `runTick` between systems), returning the current
state unchanged once a reason is present. For example, wrap the composer body:

```ts
// src/farmbench/engine/finance-system.ts
for (const pass of nightPasses) {
  next = pass(next, ctx);
  if (bankruptcyReason(next) !== null) break;
}
```

A less invasive variant: move `serviceDueTermLoans` after the final cash-posting passes, or finalize
`defaultedLoanId` only in `covenantsNight`. Any variant must keep the Night hash review in mind (a golden review is
required when posting order changes).

### BT-04 (Medium) — the terminal settlement posting is advisory-only

`terminalSettlementPosting` (`src/farmbench/season/attempt.ts:192-229`) computes `terminalSettlementPayout`, builds
balanced `ledgerEntries` and `cashAfterCents`, and the attempt stores the whole object on the manifest
(`attempt.ts:636-639, 654`). Nothing applies those entries: a repo-wide search for `ledgerEntries`/`cashAfterCents`
outside the type definition finds only the definition itself and UI fields with the same name. The run's persisted
state and score are written without the payout (`attempt.ts:739-769`), so the "posting" never settles anything.

The same function also never receives a `liquidationDay`: `TerminalSettlementConfig` is always empty at the live call
(`attempt.ts:636-639`), and `get_insolvency_status` passes `undefined` explicitly
(`src/farmbench/tools/registry/finance.ts:1789-1793`). Therefore `terminalSettlementPayout`
(`src/farmbench/engine/scoring.ts:1702-1758`) always takes the `liquidationDay === undefined` branch
(`settled = true`, 1714-1715), and the `LIQUIDATION_WINDOW_CLOSED` branch is unreachable in production (only
`terminalLiquidationBeatsHolding`, `scoring.ts:1768-1784`, exercises the window logic).

Chain: `executeAttemptInner` (`attempt.ts:636`) → `terminalSettlementPosting` (`attempt.ts:197`) →
`terminalSettlementPayout` (`scoring.ts:1702`) → result stored at `attempt.ts:654`; no writer of
`terminalSettlement.ledgerEntries`.

Impact: the manifest advertises a settlement that did not happen. An operator or replay consumer reading
`terminalSettlement.cashAfterCents` sees cash that the run never had, while `navCents` is the forced mark. This is an
advisory-only record by the prompt's definition.

**Fix:** either (a) apply the posting before scoring and persist the resulting state (then score the settled state and
document the ordering), or (b) rename the field to `terminalSettlementAssessment`, drop `ledgerEntries`/`cashAfterCents`,
and mark it advisory in the manifest schema. Also thread a real `liquidationDay` from the forced-window logic if the
window gate is meant to be live.
