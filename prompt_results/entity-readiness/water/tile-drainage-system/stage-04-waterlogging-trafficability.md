# Stage 4 — Waterlogging and trafficability

**Verdict: fully functional** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `drainedWaterloggingFactor` (`tile-drainage.ts:286`), `drainageTrafficabilityGain:361` |
| Reachable | PASS | `agronomy.ts:1232` uses the factor in `physicalQuality`; `agronomy.ts:936` uses the reopen gate |
| Executed | PASS | WFPS onset 0.55 / full 0.8; relief share = effective/design coefficient |
| Effective | PASS | drained fields score at least as well as undrained; persisted `trafficabilityGain` capped at 0.25 (`tile-drainage.ts:366-371`) |
| Observable/recoverable | PASS | `RangeError` for WFPS outside 0..1; invalid WFPS band rejected |
| Settled/durable | PASS | gain persisted by `automation.ts#advanceDrainageNight:225-231` |
| Repeatable | PASS | pure and deterministic |

An undrained control (tileInstalled false) yields relief 0 via `contractorTileWaterloggingRelief:247-261`. **Trace:** installed grid → effective coefficient → waterlogging factor → crop quality + trafficability → field-work gate. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
