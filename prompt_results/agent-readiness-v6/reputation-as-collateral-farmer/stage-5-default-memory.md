# Stage 5 - Default memory

`recordDefaultReputation` must remember a default across seasons and must not be clearable by a caller.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | Defaults write through credit and forward-contract settlement; appeal is provider-visible. | source-verified |
| Reachable | Pass | Loan default and contract shortfall paths call the writer. | source-verified |
| Executed | Pass | `recordDefaultReputation` subtracts 25/30 and increments `defaults` at `src/farmbench/engine/reputation.ts:266-278`. | source-verified |
| Effective | **Fail (partial)** | The appeal path is unconditionally granted (`const granted = true`, `src/farmbench/tools/registry/market-channels.ts:279`) and calls `restoreDefaultReputation`, which adds reputation back and decrements `defaults` at `src/farmbench/engine/marketing-contracts.ts:195-218`. | source-verified |
| Observable/recoverable | Pass | Default counters and last reason are visible through `get_reputation`; appeal produces `APPEAL_GRANTED`. | source-verified |
| Settled/durable | **Fail (partial)** | The default record persists until an evidence-backed appeal, but the appeal has no probabilistic or eligibility outcome beyond evidence presence. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/action: `appeal_contract_default` (`src/farmbench/tools/registry/market-channels.ts:218`).
- Registration/availability: markets domain, phase `M/A/E`.
- Handler: `restoreDefaultReputation` (`marketing-contracts.ts:195`) after `appealEvidenceSatisfied` (`market-channels.ts:245`).
- Engine mutation: `adjustReputation` plus `defaults - 1` (`marketing-contracts.ts:200-217`); blacklist removal (`market-channels.ts:306-310`).
- Scheduler/Night caller: defaults are written by `recordLoanDefaultConsequences` (`src/farmbench/engine/credit.ts:540-549`) and contract settlement (`marketing-contracts.ts:999`, `:1364`).
- Persisted state/invariants: `CounterpartyReputationState.defaults` (`src/farmbench/engine/state/types.ts:310`).
- Observation/alert: `get_reputation`; `APPEAL_GRANTED` notice (`market-channels.ts:346-357`).
- Ledger/NAV: 25,000c appeal fee posts to `marketing`/`cash`.
- Source symbol: `src/farmbench/engine/reputation.ts#recordDefaultReputation`.
- Evidence class: source-verified.

## Stage verdict

**Partially functional.** Defaults are remembered, but the documented appeal is a deterministic caller-triggered clear once evidence and fee are supplied. See REP-02. Runtime not re-probed.
