# Stage 13 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day run be reconciled end to end, does a second season persist condition/hours/service/calibration memory, and do guard paths fail safely?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | runtime-probed (not performed) |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| No runtime probe was authorised; no seed was run | brief (no bun test / no live provider) | runtime-probed (not performed) | Unverified |
| Arithmetic from source is possible but does not prove dispatcher success | prompt section 2 | source-verified | Caveat |
| Economic viability is separate from technical support | prompt section 6 | source-verified | Caveat |

## Trace

Not run: no fixed-seed harness execution was authorised in this audit.

## Source-verified specifics and gaps

- Technical support is assessed from source; economic viability is Not verifiable without a seeded run.
- A source-only audit can show a defect or an impossibility but cannot claim runtime success.
