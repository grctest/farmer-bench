# Stage 5: Reputation consequences

**Verdict: PASS.** Welfare and clawback consequences write the processor key and later interactions read the updated score; the per-id variant is unused.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Right key for welfare | PASS | `COUNTERPARTY.processor` (`src/farmbench/engine/reputation.ts:312-318`, `:404-417`) |
| Right key for clawback | PASS | `recordProcessorStanding` from programs (`src/farmbench/tools/registry/programs.ts:1258-1283`) |
| Later interaction reads it | PASS | buyer standing (`src/farmbench/engine/buyer-standing.ts:38-54`, `:100-145`) |
| Per-processor key used | FAIL | `processor:<id>` is read but never written (`src/farmbench/engine/reputation.ts:320-345`) | source-verified |
| Idempotent regulator marks | PASS | `adjustReputation` one-hit-per-violation (`src/farmbench/engine/reputation.ts:218-233`) |

## Trace

- Public tools: `send_to_processing`, `cancel_program_enrollment` (clawback), `get_reputation`.
- Handler: `recordProcessorStanding` (`src/farmbench/engine/reputation.ts:312-318`).
- Engine mutation: bounded score delta.
- Persisted state: base processor record.
- Observation: reputation list and buyer terms.
- Ledger / NAV: downstream payout/terms.

## Note

See PR-01 and PR-04.
