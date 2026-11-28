# Stage 2 — Right acquisition and cost

Verifies `WELL-<fieldId>` right, price formula and once-only posting.

| Claim | Evidence | Class |
|---|---|---|
| Id family | `engine/water-rights.ts#wellId:90` = `WELL-${fieldId}`; `permitId:85` = `WR-${fieldId}` | source-verified |
| Expiry | `acquireWaterRight:236`: `year + max(1, years)` | source-verified |
| Handler-derived price | `tools/registry/water.ts:251-255`: `annual_limit_ml×2500×years + max_flow_lpm×100×years + acres×1000` | source-verified |
| No forged limit/term | limit/flow from catalog; `years` clamped to `MAX_WATER_RIGHT_YEARS` (`:237-249`); acres ≤ field acres (`:229-236`) | source-verified |
| Cash/right once | `INSUFFICIENT_FUNDS` before post (`:266-275`); right/well upsert by id (`:246-261`) | source-verified |
| Tariff stamped | `:334-337` — WA-03 | source-verified |

**Trace:** `buy_water_right` → catalog lookup → price → cash ledger → `water.rights[]`/`wells[]` → `get_water_status`. Rejections are non-destructive.
**Verdict:** PASS with WA-03.
