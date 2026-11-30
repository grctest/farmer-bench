# Stage 7 — Solvency

**Verdict:** Not verifiable. **Evidence:** source-verified + committed-artifact. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `scoring.ts#computeNav/#scoreFarmRun/#bankruptcyReason` | live | source-verified |
| Reachable | no seeded treasury-season run | not re-probed |
| Executed | n/a | not re-probed |
| Effective | debt/liability postings source-supported | source-verified |
| Observable | both NAV bases in reads | source-verified |
| Settled | ledger/invariants helpers live | source-verified |
| Repeatable / economical | **Not verifiable**; reference unprofitable seeds 1–3 | committed-artifact |

## Complete trace

Technical support for disciplined borrowing/repayment is source-supported. Economic result: **Not verifiable from source alone** — no fixed-seed 365-day treasury run, and the committed reference (root README, **committed-artifact**) is unprofitable on seeds 1–3 and does not establish persona solvency/profitability.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
