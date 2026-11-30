# Stage 4 — Timing

**Verdict:** Partially functional. **Evidence class:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `nutrient-timing.ts#fallAnhydrousAllowed:19`, `#wetSpringRetention:32`, `#wetSpringRetentionFromHistory:88`, `#nitrateCreditDecay:126`, `#splitNitrogenEfficacy:206` | helpers exported, one entry each | source-verified |
| Reachable | work-order builder | fall/wet rules applied through recommendations | source-verified |
| Executed | `registry-work-orders.ts` fertiliser builder | no caller invokes `nitrateCreditDecay` | source-verified |
| Effective | `soil-test.ts#soilTestNitrateCredit` | nitrate credit read from persisted test | source-verified |
| Observable | `observe.ts:846-847` `limitation` | discloses provisional band | source-verified |
| Settled | queued orders revalidate at activation | source-verified |
| Repeatable | rejected orders leave state unchanged | source-verified |

## Complete trace

`fallAnhydrousAllowed` and `wetSpringRetentionFromHistory` gate recommendation math; `nitrateCreditDecay` (`nutrient-timing.ts:126`) is definition-only across the tree. `splitNitrogenEfficacy` shapes staged-N records, and `soil.ts` daily mineralization/denitrification consume persisted clock/weather. Rejected work orders are non-destructive; activation re-checks timing. Finding: **V29-01 (Medium)** — advertised nitrate-credit decay never changes a rate.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
