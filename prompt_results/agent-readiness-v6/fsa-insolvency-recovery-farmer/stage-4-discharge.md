# Stage 4 — Discharge

## Scope

`debtDischarge` clears eligible debt once and the ledger balances.

## Verdict

**Not functional (analytic only).** `debtDischarge` caps the discharged amount at the amount owed and
never returns a negative remainder, and it is consumed by `insolvencyRecovery`. But nothing clears
`finance.debtCents`, `finance.termLoans`, or the matching liability ledger accounts; the only output is
in the read-only `get_insolvency_status` payload (and the harness manifest). The ledger invariant
`ledger term loans == finance loan balances` / `ledger cash == finance.cashCents` means a real
discharge would have to update both, and no path does.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | `get_insolvency_status.dischargedCents` / `remainingDebtCents` read-only; no discharge tool | `financeToolEntries` order 36.5 | source-verified |
| Reachable | Only after a terminal reason (same gate as Stage 1) | `get_insolvency_status` invoke | source-verified |
| Executed | **Fails.** `debtDischarge` is called only inside the pure `insolvencyRecovery` fold; no engine writer consumes its result | callers of `debtDischarge` | source-verified |
| Effective | `discharged = min(owed, recovered)`; `remaining = owed - discharged`; cannot go negative; no asset counted twice (each bucket appears once) | `debtDischarge`, `insolvencyRecovery` | source-verified |
| Observable & recoverable | Published deterministically; the agent cannot act on it to clear debt | `get_insolvency_status` | source-verified |
| Settled & durable | **Fails.** No ledger entry, no `finance.debtCents` mutation, no `termLoans` removal, no once-key | `src/farmbench/engine/fsa.ts#debtDischarge`; no callers outside `insolvencyRecovery` | source-verified |
| Repeatable & economical | Pure fold is idempotent for the same state; because no state clears, "discharged once" is only a computed number, not a persisted effect | `insolvencyRecovery` | source-verified |

## Complete trace

| Dimension | Detail | Source symbol | Class |
|---|---|---|---|
| Public tool / action & schema | `get_insolvency_status` read-only fields `dischargedCents`, `remainingDebtCents` | `src/farmbench/tools/registry/finance.ts#get_insolvency_status` | source-verified |
| Registration & availability | Order 36.5, phase `*`; post-bankruptcy callable (read-only) | `src/farmbench/tools/registry.ts` | source-verified |
| Handler | `terminalSettlementPayout` → `insolvencyRecovery` folds `debtDischarge(remainingDebtCents, recovered)` per bucket; returns `dischargedCents = debtCents - remainingDebtCents` | `src/farmbench/engine/fsa.ts#debtDischarge`, `#insolvencyRecovery` | source-verified |
| Engine mutation | None. No `postLedgerEntry`, no `finance` write, no `termLoans` change anywhere on the insolvency path | `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | source-verified |
| Scheduler / Night caller | None | — | source-verified |
| Persisted state & invariants | Finance/ledger state is unchanged. `assertLedger` requires `accountBalanceCents(ledger,'term_loan') === sum(termLoans.balanceCents)` and ledger cash == `finance.cashCents`; an unposted discharge violates nothing because it is never applied | `src/farmbench/engine/state/invariants.ts#assertLedger` | source-verified |
| Observation / alert | No alert; only the readout tool | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV settlement | No balanced discharge posting exists. The harness `terminalSettlementPosting` posting (when payout > 0) is cash/capital_gains, not a liability discharge, and is manifest-only | `src/farmbench/season/attempt.ts#terminalSettlementPosting` | source-verified |

## Status

- Evidence class: `source-verified`; no `runtime-probed` evidence.
- Outcome: discharge is a pure calculator; the "clears eligible debt once and the ledger balances"
  gate is not met.

