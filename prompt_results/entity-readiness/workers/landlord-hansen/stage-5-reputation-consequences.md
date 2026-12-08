# Stage 5: Reputation consequences

**Verdict: PARTIAL.** Every landlord write lands on the same named key and later interactions read it, but three call sites write directly through `adjustReputation` with no single authority, so key drift is possible.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Correct key recorded | PASS | `landlordReputationKey` (`src/farmbench/engine/reputation.ts:173-186`) |
| Later interaction reads it | PASS | renewal (`src/farmbench/engine/lease-engine.ts:1420-1423`), decision (`:1728-1730`), negotiation (`src/farmbench/tools/registry/advanced-systems.ts:405-410`), NAV (`src/farmbench/engine/scoring.ts:451`) |
| One writer authority | FAIL | direct writers: `src/farmbench/engine/lease-engine.ts:1429`, `:1753`; `src/farmbench/engine/finance/obligations-night.ts:368-376`. Readers only: `src/farmbench/tools/registry/land-auctions.ts:650-665`; `src/farmbench/tools/registry/advanced-systems.ts:400-410` | source-verified |
| Clamped/bounded | PASS | `adjustReputation` clamps 0..100 (`src/farmbench/engine/reputation.ts:205-253`) |
| Idempotent late-rent dock | PASS | per-lease/day application key (`src/farmbench/engine/finance/obligations-night.ts:363-382`) | source-verified |

## Trace

- Public tools: lease, renegotiation and negotiation tools.
- Handler: `adjustReputation` (`src/farmbench/engine/reputation.ts:205-253`).
- Engine mutation: score, default/violation counters, last update.
- Scheduler / Night caller: renewal and rent obligations.
- Persisted state: `reputation.counterparties['landlord-hansen']`.
- Observation: `reputation` list (`src/farmbench/engine/observe-views.ts:3699-3708`).
- Ledger / NAV: standing NAV term.

## Note

See LH-04.
