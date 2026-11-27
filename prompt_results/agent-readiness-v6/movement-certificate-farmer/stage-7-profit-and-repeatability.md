# Stage 7 — Profit and repeatability (not verifiable)

Paperwork loops are mechanically live; no authorized multi-move/legal-sale 365-day run was performed.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | movement/certificate/sale tools |
| Reachable | Pass | source-verified | livestock domain |
| Executed | Pass | source-verified | handlers and gate |
| Effective | Pass | source-verified | legal sales unblocked; evasion fines priced |
| Observable | Pass | source-verified | status tools and audit report |
| Settled | Pass | source-verified | non-destructive blocks |
| Repeatable | Not verifiable | — | no fixed-seed run; committed reference seeds 1–3 unprofitable (committed-artifact) |

## Trace

The 256-row movement cap retains the earliest purchase row and its certificate (`appendHerdMovement`), so a certificate needed by a later sale is not erased by rollover. Multiple documented moves and sales are mechanically possible. No persona-specific NAV delta was measured.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Certificate survives rollover | source-verified | `livestock-movements.ts:133-155,383` |
| No counterfactual | — | no probe; `README.md:3` committed-artifact |

Finding: MV-04. No **runtime-probed** claim.
