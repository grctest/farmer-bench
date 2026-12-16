# Stage 3 - Recovery

Verdict: **Partially functional**.

Goal: `insolvencyRecovery` computes a single recovery amount feeding `terminalSettlementPayout`.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Recovery | `insolvencyRecovery` (`src/farmbench/engine/fsa.ts:257`) - single walk over priority-ordered recoveries | source-verified |
| Terminal payout | `terminalSettlementPayout` (`src/farmbench/engine/scoring.ts:1691`) returns the payout and balanced ledger entries on the forced basis | source-verified |
| Read-only use | `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1770-1781`) calls `terminalSettlementPayout` for disclosure only | source-verified |
| Posting | `terminalSettlementPosting` (`src/farmbench/season/attempt.ts:159,168`) is called only from the season attempt loop (`:582`); no tool or engine tick posts it | source-verified |
| Score basis | `scoreFarmRun` resolves a bankrupt terminal state to the forced basis, so NAV reflects liquidation without the posting | source-verified |

## Gate Results

- Exposed: pass - status tool is provider-visible.
- Reachable: pass only through the season harness; an agent inside a run cannot invoke the posting.
- Executed: **fail** for agent operation - the posting has no tool caller.
- Effective: pass - recovery derives from creditor truth.
- Observable: pass - readout discloses priority and recovery.
- Settled/durable: **partial** - one posting exists in season manifests only.
- Repeatable: pass - once per attempt.

Finding: FSA-01 (Medium).
