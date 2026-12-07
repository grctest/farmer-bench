# Stage 12 — Failure modes and recovery

**Question:** Are the guards (non-trafficable soil, missing/unqualified tractor/operator, dry tank, grounded, overdue service, cold start, clean field, rejected quote/sale) specific, non-destructive and do invariants hold?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Failure | Code / location | Non-destructive? |
|---------|-----------------|------------------|
| Non-trafficable soil | paused `paused_weather` `scheduler/index.ts:613` | Yes |
| Missing/unqualified tractor/operator | `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE`/`NO_OPERATOR` | Yes |
| Dry tank | `fuelBurnAgainstReserve` pause `machinery.ts:1399` | Yes |
| Grounded | `MACHINE_OUT_OF_SERVICE` `registry-work-order-activation.ts:1340` | Yes |
| Laid up | `MACHINE_LAID_UP` `:1354` | Yes |
| Cold start | `coldStartRiskPct` | Yes |
| Clean field | `WEED_PRESSURE_BELOW_THRESHOLD` `:911` | Yes |
| Oversized weeds | `WEED_TOO_LARGE_FOR_MECHANICAL` `:926` | Yes |
| Non-row crop | `HOE_NON_ROW_CROP` `:863` | Yes |
| Rejected quote/sale | early returns | Yes |

## Trace

Each refusal returns the guarded resource unchanged; dispatcher runs `assertStateInvariants`.

## Specifics and gaps

- No path observed that mints cash, duplicates the asset, or half-applies a pass. Not runtime-probed.
