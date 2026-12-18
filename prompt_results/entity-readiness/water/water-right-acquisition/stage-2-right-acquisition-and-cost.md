# Stage 2 — Right acquisition and cost

**Verdict: Fully functional** · Evidence class: **source-verified** (except the bypass noted in Stage 1 / WRA-1).

The price is derived in the handler from the catalog source and field acres, cash posts once, and caller limit/term/acres overrides are refused or echoed. Re-purchase now carries the year's used megalitres — the prior WATER-B finding is resolved.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Price `limit×2,500×years + flow×100×years + acres×1,000` | `tools/registry/water.ts:368-372` | source-verified |
| Price uses field acres, not caller acres | `tools/registry/water.ts:339-345, 371` | source-verified |
| `years` bounded to 1..10 | `tools/registry/water.ts:347-360`, `MAX_WATER_RIGHT_YEARS:48` | source-verified |
| Limit/flow from catalog only | `tools/registry/water.ts:332-338, 443-451` (`sourceToEngine`) | source-verified |
| Cash & ledger post once | `tools/registry/water.ts:462-480` | source-verified |
| Caller tariff/acres echoed in `ignoredArgs` | `tools/registry/water.ts:361-367, 496` | source-verified |
| Drought-unavailable source refused | `tools/registry/water.ts:394-424` (`SOURCE_UNAVAILABLE_DROUGHT`) | source-verified |
| Capacity regression refused / warned | `tools/registry/water.ts:426-513` (`parityWellCapacityLpm`) | source-verified |
| Re-purchase preserves usage | `water-rights.ts#acquireWaterRight:330` | source-verified |

## Complete trace

- **Public tool/action + schema**: `buy_water_right`, required `fieldId|field_id` and `sourceId|source_id|source`; optional `years`, `acres`, `allowCapacityRegression`; aliases normalized via `registry-types.ts#TOOL_ARG_ALIASES` (`field_id`, `source_id`) and `normalizeToolArgKeys` at the dispatcher.
- **Registration/availability**: one entry (order 104), phase `M/A/E`, domain `water`, no placeholder/shadow; duplicate name rejected at registry construction.
- **Handler**: resolves field and catalog source; validates `acres` (≤ field acres), `years` (1..10); computes `costCents` from `source.annual_limit_ml`, `source.max_flow_lpm`, `field.acres`; checks safe integer and cash; refuses zero drought capacity; calls `acquireWaterRight` with catalog-derived capacity `Math.round(waterSourceReliableFlowLpm(source, reliability))`.
- **Engine mutation**: `acquireWaterRight` writes the right/well pair with `usedMl: Math.min(priorRight?.usedMl ?? 0, source.annualLimitMl)` and `expiresYearIndex: yearIndex + Math.max(1, years)`.
- **Scheduler/Night caller**: none; synchronous purchase. Annual usage reset happens once per crop year in `water-rights.ts#normalizeWater:196-213`.
- **Persisted state/invariants**: right/well pair; `assertWater` enforces `usedMl ≤ annualLimitMl` and positive capacity.
- **Observation/alert**: result returns `costCents`, `rightId`, `wellId`, `annualLimitMl`, `capacityLpm`, `droughtSeverity`, `availabilityFactor`, `droughtAdjustedCapacityLpm`, `ignoredArgs`/warnings.
- **Ledger/NAV settlement**: one `land`/`cash` balanced entry; cash debited exactly `costCents`.
- **Exact source symbol**: `tools/registry/water.ts#waterToolEntries` (buy branch), `water-rights.ts#acquireWaterRight`.

## Finding

No open finding in this stage. **Resolved since prior audit**: re-purchase no longer resets `usedMl` (WATER-B / WRA-02 closed), and the catalog price cannot be forged through caller keys (tariff/acres are echoed in `ignoredArgs`).
