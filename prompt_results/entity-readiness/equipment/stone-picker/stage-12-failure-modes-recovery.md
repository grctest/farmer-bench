# Stage 12 — Failure modes and recovery

**Question:** Are the guards (mud, frost, missing/unqualified power unit, dry tank, grounded, overdue service, cold start, below ceiling, rejected quote/sale) specific, non-destructive and do invariants hold?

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
| Mud/frost field | paused `paused_weather` `scheduler/index.ts:613`; priced override | Yes |
| Missing/unqualified unit | `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE`/`NO_OPERATOR` | Yes |
| Dry tank | `fuelBurnAgainstReserve` pause `machinery.ts:1399` | Yes |
| Grounded | `MACHINE_OUT_OF_SERVICE` `registry-work-order-activation.ts:1340` | Yes |
| Laid up | `MACHINE_LAID_UP` `:1354` | Yes |
| Cold start | `coldStartRiskPct` | Yes |
| Below stone ceiling | `BELOW_STONE_CEILING` `registry-work-orders.ts:523` | Yes |
| Rejected quote/sale | early returns | Yes |

## Trace

Each refusal returns the guarded resource unchanged; dispatcher runs `assertStateInvariants`.

## Specifics and gaps

- No path observed that mints cash, duplicates the asset, or half-applies a pass. Not runtime-probed.
