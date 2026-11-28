# Stage 2 — Right acquisition and cost

Verifies `WR-<fieldId>` right, acreage gate and once-only posting.

| Claim | Evidence | Class |
|---|---|---|
| Id family | `engine/water-rights.ts#permitId:85` = `WR-${fieldId}`; well id is `WELL-${fieldId}` (`:90`) | source-verified |
| Expiry | `acquireWaterRight:236`: `year + max(1, years)` | source-verified |
| Handler-derived price | `tools/registry/water.ts:251-255`: `annual_limit_ml×2500×years + max_flow_lpm×100×years + acres×1000` | source-verified |
| Acreage gate | acres from field, `acres > field.acres` rejected (`water.ts:229-236`) | source-verified |
| No forged limit/term | limit/flow from catalog, `years` capped by `MAX_WATER_RIGHT_YEARS` | source-verified |
| Cash/right once | `INSUFFICIENT_FUNDS` before post; right/well upsert by id; tariff stamped (`:334-337`) | source-verified |

**Trace:** `buy_water_right` → catalog → price → cash ledger → `water.rights[]`/`wells[]` → status. Rejections non-destructive.
**Verdict:** PASS with RS-03 (tariff lock noted in stage 5).
