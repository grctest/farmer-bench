# Stage 02 — Dynamics and live callers

**Gate bottom line:** PASS (previous wiring gaps resolved)

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — Dynamics are engine functions, not directly exposed tools; their effects surface through field state and work orders.
- **Reachable** — Night agronomy runs on every managed and bare field (`agronomy.ts:976-995`).
- **Executed** — `advanceWeedSeedbank` (growth `(escaped ? 0.06 : 0.01)×days`, control −0.18, cover −0.05×days, clamped 0..1; `soil.ts:1134-1151`) is called at `agronomy.ts:979`; `decayHerbicideCarryover` (`min(0.5,0.02+OM%×0.006)`, `current×(1−daily)^days`; `soil.ts:1209-1225`) at `:991`; `resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank mix; `application-constraints.ts:1516-1548`) at `agronomy.ts:393` and `spatial-nutrients-spray-health.ts:861`.
- **Effective** — Each helper writes persisted field state (seedbank, carryover, derived resistance) that later settlement reads.
- **Observable** — Resulting values appear on `get_field_status` and in `observe-alerts.ts:1532`.
- **Settled** — `fieldMoaResistance` (`agronomy.ts:333-338`, `:393`) feeds the yield penalty at `:1164` and the spray gate.
- **Repeatable** — All three dynamics have live callers in current source; no dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Seedbank growth/control/cover formula | `soil.ts#advanceWeedSeedbank:1134-1151` | source-verified | PASS |
| Carryover daily decay formula | `soil.ts#decayHerbicideCarryover:1209-1225` | source-verified | PASS |
| Resistance increments and live callers | `application-constraints.ts:1516-1548; agronomy.ts:393; spatial-nutrients-spray-health.ts:861` | source-verified | PASS (previously fixed) |

## Findings raised in this stage

- **WF-D-05 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
