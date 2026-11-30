# Stage 7 — Profit

**Verdict:** Not verifiable. **Evidence class:** source-verified + committed-artifact. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `scoring.ts#computeNav/#scoreFarmRun` | live | source-verified |
| Reachable | no fixed-seed persona run executed | not re-probed |
| Executed | n/a | not re-probed |
| Effective | cost/loss/quality paths source-supported | source-verified |
| Observable | `buildObservation` | source-verified |
| Settled | ledger/NAV/invariants helpers live | source-verified |
| Repeatable / economical | **Not verifiable**: no 365-day probe; reference year unprofitable seeds 1–3 | committed-artifact |

## Complete trace

Technical support: cost, denitrification/volatilization losses and quality responses are wired to ledger/NAV; `assertStateInvariants` guards terminal state. Economic result: **Not verifiable from source alone**. No seed-1 MRTN-season run was executed, and the committed reference (root README, **committed-artifact**) is unprofitable on seeds 1–3 and does not establish persona profitability. The High guidance blocker (V29-04) further prevents a source-only claim that right-rate N can be expressed through the public surface.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
