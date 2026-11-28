# Stage 11 — Profit, invariants and repeatability

Reconcile a 365-day year and a second year; report technical support and economics separately. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Tick boundary | runTick calls Night systems including automation.ts:385 | source-verified | live |
| Invariants | state/invariants.ts `assertStateInvariants` | source-verified | enforced |
| Persistence | asset state and notices survive tick/year boundary | source-verified | by construction |
| Economics | no fixed-seed dispatcher run performed | not re-probed | unestablished |

## End-to-end trace

- **Exposed**: n/a
- **Reachable**: n/a
- **Executed**: source path traced only
- **Effective**: no runtime confirmation
- **Observable**: observation fields present
- **Settled / durable**: source-verified only
- **Repeatable**: **not verifiable** without authorized fixed-seed run; technical support partial, economics unestablished

## Verdict

Not verifiable at runtime; technical support partial. Finding: open findings above.
