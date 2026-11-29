# Stage 5 — Settlement

**Stage verdict:** Functional (economic not probed)
**Findings:** F-S2
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Theft debit | `finance/transfers-night.ts 166-190` | source-verified |
| Control/patrol postings | `farm-security.ts#paySecurity` | source-verified |
| NAV/invariants | `scoring.ts / state/invariants.ts#assertStateInvariants` | source-verified |

## Complete trace

- **Exposed:** ledger is single cash authority
- **Reachable:** theft event on a night tick
- **Executed:** loss capped at cash on hand and posted once
- **Effective:** cash falls by deterrence-adjusted amount; controls persist across year boundary
- **Observable:** status + ledger
- **Settled:** single posting per event; no duplicate
- **Repeatable:** no fixed-seed season was run

## Fix / next step

Run an authorized fixed-seed season to establish entity economics.
