# Stage 05 — Cross-season persistence

**Gate bottom line:** PASS.

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — No separate tool; persistence is via `field.weedSeedbank`/`herbicideCarryover` and completed work orders.
- **Reachable** — `fieldMoaResistance` seeds current-year resistance from prior-year completed sprays (`agronomy.ts:305-339`).
- **Executed** — `projectResistanceTrajectory` computes the prior-year factor (`:333-337`); `fieldMoaResistance` then applies current sprays via `resistanceFactorAfterSpray` (`:391-398`).
- **Effective** — The peak factor penalizes yield (`:1164`) and blocks sprays at 0.9 (`field-work-resistance.ts:23,203-214`).
- **Observable** — `WEED_RESISTANCE_LIMIT`/`WEED_RESISTANCE_BUILDING` alerts are published (`observability.ts:396-408`).
- **Settled** — Resistance is derived from persisted work orders, not caller labels.
- **Repeatable** — A second season replays from stored completion years; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Prior-year work orders seed resistance | `agronomy.ts:308-339` | source-verified | PASS (WFD-01) |
| Same-mode constants match the prompt | `application-constraints.ts:1516-1547` | source-verified | PASS |
| Resistance reaches settlement | `agronomy.ts:1164; field-work-resistance.ts:203-214` | source-verified | PASS |

## Findings raised in this stage

- **WFD-01 (Medium)** — `projectResistanceTrajectory` is no longer advisory-only: it seeds settled resistance See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-05 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
