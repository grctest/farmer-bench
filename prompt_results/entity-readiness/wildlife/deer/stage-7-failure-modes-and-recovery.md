# Stage 7 - Failure modes and recovery

Verdict: **Fully functional** (source-verified; DR-01 is a success-path defect, not a rejection). Runtime not re-probed.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Out-of-season sighting | All-zero values for non-season species; no fake animal | Yes (zeros) | Yes | Yes, scout in season | `src/farmbench/engine/wildlife.ts#wildlifePressure` (219-227) |
| Stale observation | `stale: true`, pressure null, confidence 0 | Yes | Yes, read-only | Yes, re-scout | `wildlife.ts#observedWildlifePressureStatus` (594-632); `#freshWildlifeObservation` (535-551) |
| Four-control cap | `RECORD_CAP_EXCEEDED` | Yes | Yes | Yes, wait for expiry | `wildlife.ts` (709-712) |
| Duplicate control | `DUPLICATE_CONTROL` | Yes | Yes | Yes, different control | `wildlife.ts` (704-708) |
| Insufficient cash | `INSUFFICIENT_FUNDS` | Yes | Yes | Yes | `wildlife.ts` (720-726) |
| Habituation | Efficacy decays to 0, then a reinstall is allowed | Yes (efficacy field) | Yes | Yes, reinstall after expiry | `wildlife.ts#controlEfficacy` (274-296) |
| Below payback | `BELOW_ECONOMIC_THRESHOLD` by default | Yes | Yes | Yes, scout more or `advisoryOnly` | `wildlife.ts` (727-729); `registry/wildlife.ts` (137-141) |
| Unknown field/product | `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` | Yes | Yes | Yes | `wildlife.ts` (675-679); `registry/wildlife.ts` (50-54, 131-135) |

## Trace

Controls are gated before the ledger write; observations are capped and pruned by age; habituation is a smooth decay with eventual expiry so the cap is not permanent. The one problematic path is the all-zero scouting success (DR-01), which returns `OK` with a charge rather than a rejection.

## Findings

None beyond DR-01.

## Regression scenarios

- Positive: each rejection leaves cash, controls and observations unchanged.
- Negative: after `BELOW_ECONOMIC_THRESHOLD`, `advisoryOnly: true` installs and charges once.
