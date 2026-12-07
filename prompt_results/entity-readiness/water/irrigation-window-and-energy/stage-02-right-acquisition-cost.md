# Stage 2 — Right acquisition and cost

**Verdict: Partially functional.** Handler-priced, catalog-sourced, capped, posted once; re-purchase resets usage.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Tool | `buy_water_right`, order 104, `water`, `M/A/E` | `tools/registry/water.ts:246` | source-verified |
| Source authority | catalog row | `tools/registry/water.ts:260-266` | source-verified |
| Acres | validated then ignored | `tools/registry/water.ts:267-295` | source-verified |
| Years | cap 10 | `tools/registry/water.ts:44`, `:275` | source-verified |
| Price | `limit×2,500×y + flow×100×y + field.acres×1,000` | `tools/registry/water.ts:296` | source-verified |
| Engine write | expiry `year+max(1,years)`, well capacity | `engine/water-rights.ts:222-274` | source-verified |
| Tariff stamp | catalog ¢/kWh onto right | `tools/registry/water.ts:379-388` | source-verified |
| Ledger/cash | one balanced entry; cash once | `tools/registry/water.ts:389-406` | source-verified |

## Trace

The scheduling agent cannot forge the limit, flow or a term beyond 10 years. A second purchase, however, replaces the right and zeroes usage.

## Findings

- **WI-03 (High):** same-year re-purchase resets `usedMl` to 0.
- **WI-08 (Low):** `<` expiry check gives one extra year.
