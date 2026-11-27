# Stage 6 — Balance computation

## Question

Is `accountBalanceCents` the authoritative ledger cash sum used by the equality check?

## Intended contract (docs)

`lat.md/finance.md#Ledger:11` names `src/farmbench/engine/ledger.ts#accountBalanceCents` as the balance reader; `lat.md/invariants.md#Invariant hub:11` says the hub enforces ledger cash equal to `finance.cashCents`.

## What works

- `src/farmbench/engine/ledger.ts#accountBalanceCents:184-201` reads the `cash` account's `debitsCents - creditsCents` (asset normal direction) and is the canonical sum. It is used at `src/farmbench/engine/state/invariants.ts#assertLedger:699` for the equality check and `:706` for term loans.
- It is widely live: `validity/engine-exploits.ts:41` uses ledger cash as the exploit-bot cash oracle; `runner/scripted.ts:758-788` uses ledger account balances for scoring inputs; dozens of tool/engine handlers (e.g., `tools/registry/finance.ts:359`, `:523`, `:806`) set `finance.cashCents = accountBalanceCents(ledger, 'cash')` after posting.
- `--seed 1` orientation probe computed `authoritativeLedgerCashCents: 10000000` equal to `finance.cashCents`; the posting probe recomputed it after every post and found `reconciled: true`.

## What is broken or missing for an AI agent

- The authoritative sum is **engine-internal**: no public tool or observation field calls `accountBalanceCents` (Stage 1). The agent must trust the mirrored `finance.cashCents`.
- The helper that would expose all balances, `src/farmbench/engine/ledger.ts#trialBalanceCents:251`, has **no live caller and no public export** (grep: only its definition). The documented "trial balance ... verify a closed period" (`lat.md/finance.md#Ledger:11`) is not reachable.
- Likewise `closePeriod` (`ledger.ts:329`) has no caller. `balanceSheetCents`/`cashFlowCents` are live (`financial-report.ts:256`, `:273`), but neither is exposed as an ending-cash-balance read.

## Fix

Wire `trialBalanceCents` into a read-only `get_ledger_balances` tool and into `Observation.ledgerCashCents`; wire `closePeriod` into Night close or remove it from the docs; keep `accountBalanceCents` as the single source used by both the check and the new tool.

## Evidence citations

`lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub`; `src/farmbench/engine/ledger.ts#accountBalanceCents:184`, `#trialBalanceCents:251`, `#closePeriod:329`; `src/farmbench/engine/state/invariants.ts#assertLedger:696-711`; `src/farmbench/validity/engine-exploits.ts:41`; `src/farmbench/engine/financial-report.ts:256`, `:273`; `--seed 1` `evidence/orientation-seed1.json`, `evidence/posting-seed1.json`.
