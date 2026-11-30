# Stage 2 — Install

**Stage verdict:** Partial (duplicate not rejected)
**Findings:** F-S1
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Install writes one record | `farm-security.ts#installSecurityControl 196-258` | source-verified |
| Unique id via notice helper | `farm-security.ts 214` | source-verified |

## Complete trace

- **Exposed:** `install_security_control` tool
- **Reachable:** site validation + cash + cap checks
- **Executed:** posts one cost via `paySecurity` and appends a control id
- **Effective:** control contributes coverage in `theftDeterrenceFactor`
- **Observable:** returns id and cost; status shows controls
- **Settled:** one ledger posting
- **Repeatable:** duplicate install is not refused (F-S1)

## Fix / next step

Reject existing `(siteId, controlId)` pairs with a specific code before posting cash.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-S1 duplicate install still not refused**. Current authority/authorities: `farm-security.ts#installSecurityControl (uniqueNoticeId; duplicate still accepted)`, `tools/registry/farm-security.ts`. No dispatcher probe, live provider, `bun test` or full suite was run.
