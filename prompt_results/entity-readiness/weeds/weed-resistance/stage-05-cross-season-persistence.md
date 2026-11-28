# Stage 05 — Cross-season persistence

**Gate bottom line:** PASS

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — State is on `FieldState`; work orders carry mode-of-action stamps used to seed the next season.
- **Reachable** — No enabling tool is required for persistence; the Night tick is the writer.
- **Executed** — `tick.ts#runTick` invokes agronomy nightly; resistance is derived from prior-year completed work orders (`agronomy.ts:325-338`).
- **Effective** — Seedbank, carryover and resistance factors persist on field state and change next-season yield/spray decisions.
- **Observable** — `weedRiskView` exposes the current values and projection.
- **Settled** — No separate settlement for persistence itself; invariants `invariants.ts:500-502` validate carryover/resistance bounds.
- **Repeatable** — A second-season carryover/resistance consequence is reasoned from persisted stamps; no second dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Weed state survives tick and year boundary | `tick.ts#runTick; state/invariants.ts:500-502` | source-verified | PASS (structure) |
| Prior-year same-mode uses seed resistance | `agronomy.ts:325-338` | source-verified | PASS |

## Findings raised in this stage

- **WF-D-05 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
