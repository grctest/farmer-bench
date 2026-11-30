# Stage 7 — Blowout, blowout repair and waterway

**Verdict: partially functional — core mechanic live, observation drift (TD-01)** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `repair_tile` (`infrastructure.ts:885`), blown-out notice with `enablingTool:'repair_tile'` (`observe-alerts.ts:947`) |
| Reachable | PASS | requires `tileBlowout === true` and cash ≥ 8% cost |
| Executed | PASS | `stormTileBlowoutProbability` seeded roll at `agronomy-field-weather.ts:139-154`; `applyTileBlowout` at `:154` |
| Effective | PASS | blowout cuts coefficient ×0.15; `repairTileBlowout:581` restores condition to ≥0.9 and clears flags |
| Observable/recoverable | FAIL (TD-01) | `get_drainage_status` hardcodes `slopePct:2` and omits outlet state; `get_drainage_risk` hardcodes `0` |
| Settled/durable | PASS | `tileBlowoutRepairCostCents:552-559` = 8% of install; one ledger posting at `infrastructure.ts:906-918` |
| Repeatable | PASS | `NO_BLOWOUT` and `INSUFFICIENT_CASH` are specific, non-destructive rejections |

`waterwayConveyanceShare:354-358` and `waterwaySedimentLossKgHa:608-626` (cap 5,000) route excess water; `waterwaySedimentLossForField:633-648` is the live field seam. **Trace:** seeded weather → probability → blowout state → throttled coefficient → alert → `repair_tile` → restored state + single debit. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional — TD-01 resolved by blowoutProbabilityForField**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
