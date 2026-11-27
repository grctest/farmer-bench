# Stage 07 — Failure modes and recovery

**Gate bottom line:** PASS.

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — Work-order activation and label checks are the refusing surfaces.
- **Reachable** — Activation checks tool, crop, seedbank stage and cash/capacity (`registry-work-order-activation.ts:846-899`).
- **Executed** — `weedToolDecision` emits `HOE_NON_ROW_CROP` and `WEED_TOO_LARGE_FOR_MECHANICAL` (`:745-761`); both are registered in `tool-codes.ts:261,484`.
- **Effective** — Herbicide passes face `checkApplicationLabel` (`application-constraints.ts`) and spray gate `ENABLING_TOOL_REQUIRED`/`RESISTANCE_LIMIT` (`field-work-resistance.ts:122-214`).
- **Observable** — Rejections carry reasons and enabling tools; clean field directs the agent to `scout_field` (`:874-882`).
- **Settled** — Rejected activations return unchanged state; ledger dedupe prevents a second charge (`agronomy.ts:420-425`).
- **Repeatable** — Settlement fallback still applies damage for a disallowed pass that bypasses activation (`crop-operations.ts:1300-1316`), but no live bypass path was found.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Typed rejection codes are live | `registry-work-order-activation.ts:846-899` | source-verified | PASS |
| No destructive write on rejection | `registry-work-order-activation.ts:859-868` | source-verified | PASS |
| Duplicate charge guarded by memo | `agronomy.ts:420-425` | source-verified | PASS |

## Findings raised in this stage

- **WFD-05 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
