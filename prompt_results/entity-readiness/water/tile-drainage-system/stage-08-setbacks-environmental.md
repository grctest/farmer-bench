# Stage 8 — Setbacks and environmental gates

**Verdict: not functional on the applicable data-producer gate (TD-02)** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `fieldWaterSetbackCheck` (`water-rights.ts:1035`) consumed at order and settlement |
| Reachable | FAIL | `distanceToWellM`/`WaterM`/`HouseM` optional on `FieldState` and unseeded by scenario/facade/catalog |
| Executed | PASS | well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm |
| Effective | FAIL in practice | `breach` always false and `efficacyFactor` always 1 because every live check receives `undefined` |
| Observable/recoverable | PARTIAL | order-time path emits `setback_unknown:state_distances_required`; no tool writes the distances |
| Settled/durable | N/A | no breach can settle |
| Repeatable | N/A | inert for a normal season |

`fieldWaterBudgetView` (`water-rights.ts:1417-1477`) is correctly a read-only advisory reader, published at `tools/registry/observability.ts:566`; the prompt's 'no live caller' claim is stale (TD-04). **Trace:** order gate → settlement → `fieldWaterSetbackCheck` → `deliveryFactor` (`water-rights.ts:1198`). **Evidence class:** `source-verified` premise; prompt premise `historical`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional — WF-02/TD-02/SF-02 resolved by fieldSetbackDistancesFromFeatures**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
