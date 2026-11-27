# Stage 7 — Nightly decay and shelf life

Verdict: **Not functional** for flowers. Generic postharvest and value-added Night passes age known lots, but there is no flower batch shelf life, no temperature-driven decay and no decay-to-price flow for bunches.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower shelf-life argument |
| Reachable | Fail | No flower batch |
| Executed | Fail | No flower Night caller |
| Effective | Fail | No grade slide |
| Observable and recoverable | Fail | No stale-batch notice |
| Settled and durable | Fail | No decayed price |
| Repeatable and economical | Fail | No second-night progression |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Value-added Night is live | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:732` | One shelf-life haircut for expired known lots | source-verified |
| Postharvest Night is live | `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | Ages graded lots past dated life | source-verified |
| Retention bound is live | `src/farmbench/engine/postharvest.ts#pruneProcessedDays:235` | Caps processed-mass day keys | source-verified |
| Stored quality is live | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:935` | Grain/forage only | source-verified |
| Design intent requires shelf life | `lat.md/crop-operations.md:56-58` | Value-added lots decay generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower shelf-life action.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower batch handler.
4. **Engine mutation.** No flower decay stamp.
5. **Scheduler / Night caller.** `advanceProcessingNight:732` runs for known lines only.
6. **Persisted state + invariants.** No flower batch age.
7. **Observation / alert.** No stale notice.
8. **Ledger / NAV settlement.** No decay-to-price write-down.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FGRD-07 (High). Fix: add a flower batch shelf-life band to `advanceProcessingNight:732` sourced from persisted cool/pack state and route the decayed grade into `settledLotPriceCents:123`. See `findings-and-fixes.md`.
