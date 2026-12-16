# Stage 5 - Default memory

Verdict: **Fully functional**.

Goal: `recordDefaultReputation` remembers a default across seasons and cannot be cleared by a caller.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `recordDefaultReputation` (`src/farmbench/engine/reputation.ts:262`) | source-verified |
| Live callers | credit default (`src/farmbench/engine/credit.ts:671`); marketing-contract default settlement (`src/farmbench/engine/marketing-contracts.ts:1015,1400`) | source-verified |
| Persisted consequence | reputation score drop and `blacklistedBuyers` append (`marketing-contracts.ts:957-961`) | source-verified |
| Clear path | `appeal_contract_default` (paid, evidence-based) for listed buyers; no tool clears a band blacklist (stage 4) | source-verified |
| Caller authority | no tool accepts a score or blacklist flag; `buyer-standing.ts` header forbids it | source-visible |
| Across seasons | records persist in run state and archives; a new attempt starts from the canonical opening (same caveat as the neighbour audit) | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - one write per default event.
- Effective: pass - a default lowers the score and can blacklist the buyer.
- Observable: pass - blacklist alert + standing read.
- Settled/durable: pass within a run; cross-attempt memory is not carried by the benchmark's canonical opening (reported as a design limit, not a defect here because standing is a scoring input, not an attempt seed).
- Repeatable: pass.

No findings at this stage.
