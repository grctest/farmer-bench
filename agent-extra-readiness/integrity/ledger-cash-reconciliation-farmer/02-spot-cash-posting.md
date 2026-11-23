# Stage 2 — Spot cash posting

## Question

Does a cash post move `finance.cashCents` by exactly the same amount as the ledger cash sum, and is equality checked immediately?

## Intended contract (docs)

`lat.md/finance.md#Ledger:9-11` promises every money movement is a balanced posting; `lat.md/invariants.md#Invariant hub:11` promises ledger cash equals `finance.cashCents`; `lat.md/simulation.md#Farm state and invariants:29` says `assertStateInvariants` runs "on every tick and snapshot read".

## What works

- `borrow_operating_line(100000)` → `src/farmbench/tools/registry/finance.ts#financeToolEntries:142` → `src/farmbench/engine/finance.ts#borrowOperatingLine:30` → `applyEffects` (`:47`) → `postLedgerEntry` with `cash debit` / `operating_loan credit`. `--seed 1` probe: cash `10000000 → 10100000`, ledger cash identical, `reconciled: true`, postings `1 → 2`.
- `repay_operating_line(40000)` → cash `10100000 → 10060000`, reconciled. `request_emergency_micro(250000)` → `issueTermLoan` posts borrowing cash, cash `10060000 → 10310000`, one term loan created, reconciled.
- These paths use `src/farmbench/engine/effects.ts#applyEffects:104-115`, whose `post` case (`:124-139`) sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`:136`) and then calls `assertStateInvariants(current)` (`:113`). So these postings are checked at posting time.
- `sell_spot` (`src/farmbench/tools/registry/markets.ts:160`, phase `E`) ultimately calls `sellSpotLot` with `settlementAccount='cash'` (`src/farmbench/engine/marketing-contracts.ts:798`, `src/farmbench/engine/markets.ts#sellSpotLot:386`) and mirrors cash from the ledger.

## What is broken or missing for an AI agent

- **The immediate check applies only to `applyEffects` postings.** Many handlers call `postLedgerEntry` directly and mirror cash by hand. Example: `src/farmbench/tools/registry/machinery-logistics.ts:247-280` (refuel) posts a `cash credit` then sets `cashCents = state.finance.cashCents - costCents` (`:277`); `:486-506` (fuel order) does the same (`:505`). No invariant check follows those calls, and the dispatcher (`src/farmbench/runner/dispatcher.ts#invokeToolCore:881`) has no `assertStateInvariants` call. They are correct only because the pre-post mirror already held.
- Opening inventory has no grain lots (`L-001..L-004` are diesel, ration, bedding, spare-parts), so a real `sell_spot` grain sale cannot be exercised from day 1 without first planting and harvesting; the grain-sale path was traced in source rather than probed.
- Equality after a direct-post handler is therefore an assumption, not an enforced invariant, for the rest of the day.

## Fix

Route every finance posting through `applyEffects` (or one `postAndSync` helper that recomputes `cashCents` from `accountBalanceCents` and calls a cheap cash-equality guard), and add that guard to `invokeToolCore` after any successful mutating tool so spot postings are checked uniformly.

## Evidence citations

`lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub`, `lat.md/simulation.md#Farm state and invariants`; `src/farmbench/engine/finance.ts#borrowOperatingLine:30`, `:47`; `src/farmbench/engine/effects.ts#applyEffects:104`, `:113`, `:124-139`; `src/farmbench/tools/registry/finance.ts:142-190`; `src/farmbench/tools/registry/machinery-logistics.ts:247-280`, `:486-506`; `src/farmbench/engine/markets.ts#sellSpotLot:386`; `--seed 1` fields `posting-seed1.json` steps.
