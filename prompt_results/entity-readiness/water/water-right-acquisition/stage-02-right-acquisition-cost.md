# Stage 02 — Right acquisition and cost

**Gate bottom line:** PASS except for a caller-controlled acres exploit.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `buy_water_right` is registered once with aliases `sourceId/source_id/source` and `fieldId/field_id` (`water.ts:208-217`); the fallback schema admits the same aliases (`tools/input-schema-fallbacks.ts:83`) and `REQUIRED_TOOL_ARGS` has an entry (`tools/registry.ts:334`).
- **Reachable** — Cash is checked before the write (`water.ts:266-275`); years are bounded by `MAX_WATER_RIGHT_YEARS = 10` (`:36,237-249`); a drought-unavailable source is rejected before the engine write (`:276-306`).
- **Executed** — Price `annual_limit_ml*2,500*years + max_flow_lpm*100*years + acres*1,000` is computed at `:251-255` with a safe-integer guard; `acquireWaterRight` validates capacity >0 (`water-rights.ts:218-223`).
- **Effective** — A caller-supplied electricity tariff is ignored and recorded in `ignoredArgs` (`water.ts:378-381`); the catalog tariff is persisted on the right (`:334-343`) and read at settlement (`water-rights.ts:1230-1242`).
- **Observable** — Return data includes costCents, annualLimitMl, capacityLpm, parityBasisLpm, droughtSeverity, availabilityFactor and energyCostCentsPerKwh (`water.ts:364-398`).
- **Settled** — One balanced ledger posting plus a single cash decrement (`water.ts:344-362`); failed funds/validation return unchanged state.
- **Repeatable** — Buying again replaces the same id without minting a second right (`water-rights.ts:250-256`); guard paths return typed domain codes (`SOURCE_UNAVAILABLE_DROUGHT` is registered in `tools/tool-codes.ts:649`).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Formula is handler-derived | `tools/registry/water.ts:251-255` | source-verified | PASS |
| Years bounded and price safe-integer checked | `tools/registry/water.ts#MAX_WATER_RIGHT_YEARS:36; :237-265` | source-verified | PASS |
| Zero-capacity drought purchase is refused | `tools/registry/water.ts:288-306; water-rights.ts:218-223` | source-verified | PASS (prior Critical fixed) |
| Catalog tariff persists and settles once | `water.ts:334-343; water-rights.ts:1230-1242` | source-verified | PASS (prior High fixed) |
| Paid acres equal entitled acres | `water.ts:229,254,325-333 vs water-rights.ts:232` | source-verified | FAIL — WF-01 |

## Findings raised in this stage

- **WF-01 (High)** — A caller can understate acres and buy a full-field right at a discounted price See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
