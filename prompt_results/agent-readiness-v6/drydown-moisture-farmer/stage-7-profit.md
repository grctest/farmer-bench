# Stage 7 — Profit

**Verdict:** Not verifiable. **Evidence:** source-verified + committed-artifact. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `scoring.ts#computeNav/#scoreFarmRun` | live | source-verified |
| Reachable | no seeded moisture-season run | not re-probed |
| Executed | n/a | not re-probed |
| Effective | fuel/shrink/dockage/spoilage postings source-supported | source-verified |
| Observable | `buildObservation` | source-verified |
| Settled | ledger/lot/NAV helpers live | source-verified |
| Repeatable / economical | **Not verifiable**; reference unprofitable seeds 1–3 | committed-artifact |

## Complete trace

Technical support for dry/wet handling is source-supported. Economic result: **Not verifiable from source alone** — no fixed-seed 365-day moisture run was executed, and the committed reference (root README, **committed-artifact**) is unprofitable on seeds 1–3 and does not establish persona profitability.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`. Historical stage analysis above is retained; no runtime probe was run.
