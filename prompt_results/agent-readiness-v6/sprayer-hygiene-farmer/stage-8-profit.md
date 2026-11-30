# Stage 8 — Profit

**Verdict:** Not verifiable. **Evidence:** source-verified + committed-artifact. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `scoring.ts#computeNav/#scoreFarmRun` | live | source-verified |
| Reachable | no seeded hygiene-season run | not re-probed |
| Executed | n/a | not re-probed |
| Effective | efficacy/fines/rework paths live; two High hygiene gaps open | source-verified |
| Observable | `buildObservation` | source-verified |
| Settled | ledger/invariants helpers live | source-verified |
| Repeatable / economical | **Not verifiable**; reference unprofitable seeds 1–3 | committed-artifact |

## Complete trace

Technical support for clean-equipment economics is partly wired, but H-36-1/H-36-2 mean contamination and storage economics are not fully live. Economic result: **Not verifiable from source alone** — no fixed-seed 365-day run, and the committed reference (root README, **committed-artifact**) is unprofitable on seeds 1–3 and does not establish persona profitability.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`. Historical stage analysis above is retained; no runtime probe was run.
