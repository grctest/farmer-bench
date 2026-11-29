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
