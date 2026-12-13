# Stage 2 - Right acquisition and cost

**Stage question:** Does `buy_water_right` create the `WR-<fieldId>` right with a handler-derived price, expiry and capacity for the river source, and can a caller forge a larger limit or longer term?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (implicit free well - RS-02) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `buy_water_right` is registered once, phase M/A/E | `src/farmbench/tools/registry/water.ts` (316-512) | source-verified | confirmed |
| Price = limit×2,500×years + flow×100×years + field.acres×1,000 | `#buy_water_right` (366-370) | source-verified | confirmed |
| On 40 ac, 1 year: 80×2,500 + 420×100 + 40×1,000 = 282,000¢; on 120 ac: 362,000¢ | arithmetic | source-verified arithmetic | confirmed |
| Caller `acres` is validated but ignored; the right covers the field | `#buy_water_right` (337-344, 359-365); `water-rights.ts#acquireWaterRight` (245-253) | source-verified | confirmed (WF-01 resolved) |
| Caller cannot set limit or expiry; years are capped | `#buy_water_right` (345-358) | source-verified | confirmed |
| The purchased well record carries 315 LPM, 0.9 kWh/ML and the 11¢ tariff stamped on the right | `water-rights.ts#acquireWaterRight` (254-261); `registry/water.ts` (441-453) | source-verified | confirmed |
| A zero deliverable capacity under drought is refused up front | `registry/water.ts` (392-422) | source-verified | confirmed |
| A free implicit 25 ML / 3,000 LPM well is created on feature parcels before any purchase | `water-rights.ts#ensureFieldWater` (180-216), `#defaultRight` (142-154), `#defaultWell` (157-166) | source-verified | **RS-02** |

## Trace

`buy_water_right{fieldId, sourceId:'river_surface_right', years}` → source row → acres ignored → cost → cash check → drought availability check → `acquireWaterRight` (right 80 ML, expiry, well 315 LPM, tariff 11) → ledger (land debit, cash credit).

## Gaps

- **RS-02:** the implicit well bypasses the purchase on supported parcels.
