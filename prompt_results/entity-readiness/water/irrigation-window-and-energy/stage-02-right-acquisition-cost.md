# Stage 2 - Right acquisition and cost

**Stage question:** Is the right priced from state and posted once, with a capped term and no caller-forged limit?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Cost formula is handler-derived | `src/farmbench/tools/registry/water.ts#buy_water_right` (366-370) | source-verified | confirmed |
| Caller acres ignored; right covers the field | `#buy_water_right` (337-365); `water-rights.ts#acquireWaterRight` (248) | source-verified | confirmed |
| Term is capped at 10 years; expiry = year + years | `#MAX_WATER_RIGHT_YEARS` (48, 345-357); `#acquireWaterRight` (252) | source-verified | confirmed |
| Cash and ledger post once | `#buy_water_right` (455-476) | source-verified | confirmed |
| Tariff is stamped onto the right for settlement | `#buy_water_right` (441-453) | source-verified | confirmed |

## Trace

`buy_water_right` → cost → cash → `acquireWaterRight` → right + well persisted with tariff → ledger.

## Gaps

- None source-verified for the scheduling loop. (Re-purchase and implicit-well issues are recorded in the water-right-acquisition audit.)
