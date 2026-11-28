# Stage 04 — Control decision and economics

**Gate bottom line:** PASS with provenance caveat

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — `scout_field` publishes the priced ladder (`field-work.ts:624-626`); weeding/spray work orders are registered once.
- **Reachable** — `weedToolDecision` (`application-constraints.ts:733`) selects a legal, stage-appropriate tool from state and is called at `crop-operations.ts:1289` and `spatial-nutrients-spray-health.ts:757`.
- **Executed** — `WEED_TOOL_ECONOMICS:1428-1438` hardcodes weeder 800¢/ac 0.4 h, hoe 1,400¢/ac 0.6 h, herbicide 2,800¢/ac 0.1 h; `weedPassChargeCents:1446-1451` derives the bill.
- **Effective** — The cost reaches settlement through `agronomy.ts#weedCompletionCharges:435` and the spatial spray path; advice and settlement agree on the same constants.
- **Observable** — The same ladder is published by scouting and enforced by the spray resistance gate.
- **Settled** — One charge per work order; no caller-controlled price.
- **Repeatable** — No catalog row or provenance entry backs the ladder — WF-D-04; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Tool selection is state-derived with two live callers | `application-constraints.ts#weedToolDecision:733; crop-operations.ts:1289` | source-verified | PASS |
| Published ladder charges settlement | `application-constraints.ts:1428-1451; field-work.ts:624-626` | source-verified | PASS |
| No catalog authority for prices | `application-constraints.ts:1428-1438` | source-verified | LOW — WF-D-04 |

## Findings raised in this stage

- **WF-D-04 (Low)** — weed ladder costs are engine constants, not catalog-backed. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-D-05 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
