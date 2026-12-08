# Stage 3: Recovery

`insolvencyRecovery` computes one recovery amount feeding `terminalSettlementPayout`.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_insolvency_status` (observe only). Terminal payout is harness-side. |
| Schema | no args; output `payoutCents`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`. |
| Registration/availability | `finance.ts:1502`. |
| Handler | `terminalSettlementPayout` (`src/farmbench/engine/scoring.ts:1430`) calls `insolvencyRecovery` (defined `src/farmbench/engine/fsa.ts:259`; call site `scoring.ts:1447`). |
| Engine mutation | **None applied to state.** `terminalSettlementPosting` builds ledger entries in the attempt manifest only (`src/farmbench/season/attempt.ts:155-187`). |
| Scheduler/Night caller | Not a Night step; season attempt at `attempt.ts:554`. |
| Persisted state/invariants | `terminalSettlement` persisted in the attempt manifest (`attempt.ts:148,572`); no farm-state field. |
| Observation/alert | Tool output `payoutCents` = `settlement.settled ? settlement.payoutCents : 0`. |
| Ledger/NAV | Ledger entries are computed (`cash` debit / `capital_gains` credit) but never posted. |
| Source symbol | `src/farmbench/engine/fsa.ts#insolvencyRecovery` (259); `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (1430). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: observe-only; there is no mutating recovery tool.
2. Registration: single readout.
3. Availability: always.
4. Handler: recovery runs inside `terminalSettlementPayout`; the readout calls it in a `try/catch` that swallows errors (`finance.ts:1511-1520`).
5. Engine mutation: `terminalSettlementPosting` returns `{settlement, ledgerEntries, cashAfterCents}`; `ledgerEntries` are never passed to `postLedgerEntry` and `cashAfterCents` is never written back. Grep for `terminalSettlement` finds only `attempt.ts` (definition + manifest) and `finance.ts` (readout).
6. Night: no Night caller.
7. Invariants: no terminal flag is persisted on `FarmState`.
8. Observation: readout can silently report zeros if settlement throws.
9. Ledger/NAV: payout `= max(0, min(gross, assets - creditorSettled))` where `creditorSettled = insolvency.recoveredCents` (`scoring.ts:1468-1475`).
10. Evidence: source-verified.

## Findings

See FSA-02 (High, settlement not posted), FSA-04 (Low, swallowed readout error) in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

Partially functional: recovery is computed once and is state-derived, but it is not settled into cash/ledger and is not durable on the farm state. Technical support is partial.
