# Stage 7: NAV comparability

Earlier audits found different standard hashes with identical NAV; can equal NAV still hide
hash drift?

| Gate | Status |
| --- | --- |
| Exposed | Yes (`scoreFarmRun`) |
| Reachable | Yes |
| Executed | Every score |
| Effective | Yes |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: engine function.
- Registration/availability: `scoreFarmRun` (`engine/scoring.ts:1028`).
- Handler: NAV is computed from state components; the state hash is a separate canonical hash
  of the whole state (`core/canonical.ts`). Nothing in scoring compares hashes.
- Engine mutation: none.
- Scheduler/Night caller: scoring is a reporting pass (`tick.ts:48-49`) and is called by
  season/runner drivers (`season/attempt.ts:550`, `runner/lifecycle-drivers.ts:1620`).
- Persisted state/invariants: score breakdown persisted by `run-store.ts:436`.
- Observation/alert: result records carry both NAV bases (`runner/results.ts:147`).
- Ledger/NAV: `scoreFarmRun`.
- Source symbol: `scoring.ts:1028`.
- Evidence class: source-verified.

Equal NAV can indeed hide hash drift: NAV is a many-to-one function of state, so two states
with the same priced components but different unpriced state hash differently. This is a
property of the design, not a standard-flag bug. It is why comparability relies on hashes and
the exact system set, not NAV alone.
