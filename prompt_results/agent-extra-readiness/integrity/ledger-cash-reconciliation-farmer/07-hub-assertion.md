# Stage 7 — Hub assertion

## Question

Does `assertStateInvariants` invoke the ledger balance check on each posting, not just on demand?

## Intended contract (docs)

`lat.md/invariants.md#Invariant hub:9-11` calls the hub "the only entry point callers use" and lists the cash equality. `lat.md/finance.md#Ledger:11` says `assertLedgerBalanced` "guards every state check". `lat.md/simulation.md#Farm state and invariants:29` says the hub runs on every tick and snapshot read.

## What works

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89` calls `assertLedger(state)` (`:123`); `assertLedger` (`:696-711`) calls `assertLedgerBalanced(state.ledger)` (`:698`) then checks cash equality (`:699`) and term-loan equality (`:706`). On a desynced state the hub throws `ledger cash must equal the finance cash balance` (`--seed 1` hub probe).
- The hub has real callers: `tick.ts:95`, `effects.ts:113`, `facade.ts:154/210/270`, `scenario.ts:460`, `scheduler/index.ts:682`, `cli/commands/verify-run.ts:28`.

## What is broken or missing for an AI agent

- **Not invoked per posting.** `assertLedgerBalanced`'s only production caller is `invariants.ts:698` (grep: definition + one call + two public re-exports). `src/farmbench/runner/dispatcher.ts#invokeToolCore:881` has no invariant call; `validateToolArgs` (`:1161`) checks schema shape only. The `get_observation` tool succeeds on a desynced state (`getObservationOk: true`).
- **Not invoked per interactive tick.** `facade.ts#endPhase:266-268` passes `validate:false` for morning/afternoon/evening, so `runTick` (with `options.validate ?? true`) skips the hub (Stage 5). Hub-timing probe: `endPhase(morning)` accepted the desync; `endPhase(night)` threw.
- **`assertLedgerBalanced` is not the cash check.** On the desynced ledger it returns `pass` (it only checks debit/credit totals and per-posting balance, `ledger.ts:204-234`); the cash equality lives in the hub wrapper (`invariants.ts:699`). `lat.md/finance.md#Ledger:11` overstates what the helper guards.
- Cadence is a performance choice documented at `facade.ts:228-230`, but it contradicts "fail fast" (`lat.md/invariants.md:5`) and "guards every state check" (`lat.md/finance.md#Ledger:11`).

## Fix

(1) Add a cheap `assertLedgerCashReconciled(state)` and call it from `invokeToolCore` after mutating tools and from `runTick` on every phase; (2) keep `assertStateInvariants` at Night close; (3) fold the cash equality into a correctly named helper and fix `lat.md/finance.md#Ledger` / `lat.md/invariants.md` to state the real cadence.

## Evidence citations

`lat.md/invariants.md#Invariant hub`, `lat.md/finance.md#Ledger`, `lat.md/simulation.md#Farm state and invariants`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89`, `#assertLedger:696-711`; `src/farmbench/engine/ledger.ts#assertLedgerBalanced:204-234`; `src/farmbench/engine/facade.ts#endPhase:266-268`; `src/farmbench/engine/tick.ts#runTick:94-96`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:881`; `--seed 1` `evidence/hub-timing-seed1.json`.
