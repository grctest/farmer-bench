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

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-S2 no fixed-seed entity margin**. Current authority/authorities: `finance/transfers-night.ts#theftNight`, `scoring.ts#computeNav (no fixed-seed margin)`. No dispatcher probe, live provider, `bun test` or full suite was run.
