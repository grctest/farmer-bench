# Stage 7 — Profit

**Verdict:** Not verifiable. **Evidence:** source-verified + committed-artifact. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `scoring.ts#computeNav/#scoreFarmRun` | live | source-verified |
| Reachable | no seeded coordination-season run | not re-probed |
| Executed | n/a | not re-probed |
| Effective | cost/yield paths live; starvation/straw effects missing (V33-01/03) | source-verified |
| Observable | `buildObservation` | source-verified |
| Settled | ledger/scheduler helpers live | source-verified |
| Repeatable / economical | **Not verifiable**; reference unprofitable seeds 1–3 | committed-artifact |

## Complete trace

Technical support exists for crew booking and cost settlement, but two advertised coordination effects (starvation throughput, straw fate) do not reach production. Economic result: **Not verifiable from source alone** — no fixed-seed 365-day run, and the committed reference (root README, **committed-artifact**) is unprofitable on seeds 1–3 and does not establish persona profitability.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Historical stage analysis above is retained; no runtime probe was run.
