# Stage 3 — Recovery

Gate: `insolvencyRecovery` computes a single recovery feeding `terminalSettlementPayout`.
Verdict: **PARTIAL** (arithmetic live in harness/advisory path only — FSA-01).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `get_insolvency_status` (readOnly) publishes `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents` — advisory, and only `reason !== null` unlocks recovery fields (`finance.ts:1514`) |
| Registration / availability | Registry-visible; fields zeroed while solvent |
| Handler | `terminalSettlementPayout(state, undefined, absoluteDay)` (`finance.ts:1506`) — `liquidationDay=undefined` ⇒ `settled=true` always (14-day window bypassed on this path) |
| Engine mutation | `terminalSettlementPayout` (`scoring.ts:1435`): forced NAV → clawback/accrued deductions → `insolvencyRecovery` over asset buckets → `payout = max(0, min(liquidation.total − clawback − accrued, assets − recovered))` |
| Scheduler / Night caller | **No Night caller.** Sole executing caller: season harness `terminalSettlementPosting` (`season/attempt.ts:155`), called once per attempt at `attempt.ts:554` |
| Persisted state / invariants | Nothing persisted by the payout computation; harness attaches `{settlement, ledgerEntries, cashAfterCents}` to the attempt manifest only |
| Observation | Status payload fields above; manifest `terminalSettlement` |
| Ledger / NAV | Harness entries are *returned*, not posted: `attempt.ts:171` builds cash-debit/capital_gains-credit entries and `cashAfterCents`, but `scoreFarmRun` + `stateHash` were computed before, from pre-posting state (`attempt.ts:550,:579`) — payout never enters the scored ledger (FSA-02) |
| Exact symbols | `insolvencyRecovery` (`fsa.ts:233`), `terminalSettlementPayout` (`scoring.ts:1435`), `terminalSettlementPosting` (`season/attempt.ts:155`) |

**Reality:** the recovery maths is real and single-sourced, but an agent has no tool
that executes it — it can only read an advisory preview after bankruptcy has already
frozen play, and the harness posting is manifest decoration outside farm state.
