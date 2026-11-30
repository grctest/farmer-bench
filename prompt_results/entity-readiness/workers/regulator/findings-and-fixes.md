# Findings and fixes — Regulator counterparty (renewed analysis, 2026-11-30 current-source trace)

Scope: only Regulator counterparty. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 2 prior finding(s) resolved since the prior audit; 0 finding(s) remain open.

## Open findings

**No source-level findings remain open.** Evidence chain: every symbol cited in the post-remediation notes was confirmed present in current source with a live caller/gate (see `## Resolved since the prior audit` and `verification.md`); the verdict-level economic-viability limitation is the only residual caveat — no fixed-seed 365-day dispatcher run was authorized, so economic support is `source-verified` only and not runtime-proven.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| R-01 | one-hit-per-day regulator suppression was unreachable | `adjustReputation` (`reputation.ts:205-232`) now strips the `violation: ` prefix into `bareReason` (`:219-221`) and matches the bare `kind` before the same-day suppression (`:223-230`) | source-verified |
| R-02 | no regulator-specific status slice in observation | `regulatorStandingView` (`reputation.ts:434`) is published as `regulatorStanding` at `observe-views.ts:3504`; `REPUTATION_TRUSTED_MIN_SCORE` is the published threshold; `pollutionRiderPremiumCents`/`POLLUTION_RIDER_PREMIUM_RATE` (`waste-system.ts:662-669`) are the exported liability authorities | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| R-01 | — | RESOLVED in current source (see above) |
| R-02 | — | RESOLVED in current source (see above) |

Verdict: **Fully functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

