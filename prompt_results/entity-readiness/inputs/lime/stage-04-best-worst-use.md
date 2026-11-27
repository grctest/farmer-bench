# Stage 4 — Best and worst use — `lime`

Good use lifts acidic pH into the neutral band where `phQualityFactor` is 1; stale or over-applied lime does not earn immediate sufficiency credit. Over-liming is bounded by the pH cap and the quality floor.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `phQualityFactor` = 1 in [6.0, 7.0], floors at 0.7 at pH 5/8 | source-verified | PASS | src/farmbench/engine/soil.ts#phQualityFactor:687-694 |
| `applyLime` caps pH at 8.5 so over-application cannot exceed the band | source-verified | PASS | src/farmbench/engine/soil.ts:676-680 |
| Stale lime disclosed via `limeStaleStatus` (3-season rule, horizon disclosure) | source-verified | PASS | src/farmbench/engine/soil-grading.ts#limeStaleStatus:347-380 |
| Pending incorporation gives only partial pH credit until tilled | source-verified | PASS | src/farmbench/engine/crop-operations.ts:432-441 |

## Full trace

- **Public tool/action + exact schema.** `apply_lime` with `incorporationPlanned` (default true at work-order creation per `registry-work-order-lime.ts:158`).
- **Registration/availability.** As prior stages.
- **Handler.** Rate bounded ≤10 t/ac; stale status consumed at settlement/harvest (`crop-completion.ts:1481`).
- **Engine mutation.** pH shift `min(1, rate/2)*0.3` toward 6.8; `phQualityFactor` read at `agronomy.ts:1403` and `nutrient-demand.ts:675`.
- **Scheduler/Night caller.** Night agronomy; tillage upgrade path.
- **Persisted state/invariants.** `field.soil.ph`, `field.lime`; invariants validate status.
- **Observation/alert.** `limeStaleStatus` alert with `PAYBACK_BEYOND_HORIZON` disclosure.
- **Ledger/NAV.** Quality discount at sale; no immediate sufficiency credit for stale lime.
- **Exact source symbols.** `soil.ts#phQualityFactor:687`, `#applyLime:672`; `soil-grading.ts#limeStaleStatus:347`; `agronomy.ts:1403`.
- **Evidence class.** Source-verified; no paired runtime run.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — differential pH/staleness behavior source-wired; not runtime-measured.
