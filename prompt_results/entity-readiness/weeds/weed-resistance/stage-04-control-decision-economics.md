# Stage 04 — Control decision and economics

**Gate bottom line:** PASS with provenance caveat.

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — `weed` work orders are activated with typed codes (`registry-work-order-activation.ts:846-899`); `scout_field` publishes the ladder (`field-work.ts:583-590`).
- **Reachable** — Activation refuses a non-row-crop hoe (`HOE_NON_ROW_CROP`), oversized mechanical pass (`WEED_TOO_LARGE_FOR_MECHANICAL`) and clean field (`WEED_PRESSURE_BELOW_THRESHOLD` with `enablingTool: scout_field`).
- **Executed** — `weedToolDecision` returns allowed/efficacy/detail (`application-constraints.ts:733-788`); settlement resolves the tool from the configured attachment (`agronomy.ts:429-435`).
- **Effective** — `weedPassChargeCents` bills `WEED_TOOL_ECONOMICS` (800/1,400/2,800¢ per acre) once with memo dedupe (`application-constraints.ts:1428-1451; agronomy.ts:420-436`).
- **Observable** — `weedLadderCostOrdering` and labour hours are published by scouting (`field-work.ts:583-590`).
- **Settled** — `settleAgronomyCharges` posts weed charges to `crop_protection`/`cash` once (`agronomy-charges.ts:64-87`).
- **Repeatable** — Costs are engine constants rather than catalog rows — WFD-04; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Tool ladder values match the prompt | `application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` | source-verified | PASS |
| Activation rejection codes are live | `registry-work-order-activation.ts:846-899` | source-verified | PASS |
| Charges are state-derived and deduped | `agronomy.ts:420-436; agronomy-charges.ts:64-87` | source-verified | PASS |
| No catalog authority for prices | `application-constraints.ts:1428` | source-verified | FAIL — WFD-04 |

## Findings raised in this stage

- **WFD-04 (Low)** — Weed-ladder costs are engine constants, not catalog-backed rows See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-05 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
