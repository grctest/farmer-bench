# Stage 2 — Right acquisition and cost

**Verdict: Partially functional.** The purchase is handler-priced, catalog-sourced, posted once and not forgeable, but a re-purchase resets usage and expiry is off by one year.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Tool | `buy_water_right` (order 104, domain `water`, phase `M/A/E`), args `fieldId|field_id`, `sourceId|source_id|source`, optional `years`, `acres`, `allowCapacityRegression` | `tools/registry/water.ts:246` | source-verified |
| Source authority | `waterSourceById` from the catalog; unknown → `UNKNOWN_SOURCE` | `tools/registry/water.ts:260-266` | source-verified |
| Acres | caller `acres` validated 0..field.acres, then **ignored** (echoed in `ignoredArgs`); right and price use `field.acres` | `tools/registry/water.ts:267-295` | source-verified |
| Years | `max(1, floor(years))`, capped at `MAX_WATER_RIGHT_YEARS = 10` | `tools/registry/water.ts:44`, `:275-288` | source-verified |
| Price | `limit×2,500×years + flow×100×years + field.acres×1,000`, handler-derived | `tools/registry/water.ts:296` | source-verified |
| Cash gate | `INSUFFICIENT_FUNDS` before any write | `tools/registry/water.ts:311` | source-verified |
| Drought gate | `SOURCE_UNAVAILABLE_DROUGHT` when deliverable capacity is 0 | `tools/registry/water.ts:321-351` | source-verified |
| Engine write | id `WR-/WELL-<fieldId>`, `expiresYearIndex = year + max(1,years)`, well 0.65 eff, condition 100 | `engine/water-rights.ts:222-274` | source-verified |
| Tariff stamp | catalog `energy_cost_cents_per_kwh` written onto the right | `tools/registry/water.ts:379-388` | source-verified |
| Ledger | one balanced entry: debit `land`, credit `cash` | `tools/registry/water.ts:389-397` | source-verified |
| Cash | `finance.cashCents − costCents` once | `tools/registry/water.ts:403-406` | source-verified |

## Trace

Caller cannot forge a larger limit or a longer term: the limit and flow come from the catalog row, years is bounded to 10, and acres is ignored. Capacity is `round(reliableFlowLpm)` = 138 for the domestic well, with an optional regression guard (`allowCapacityRegression`). Cash and the right post exactly once per successful call.

## Findings

- **DW-02 (High):** a second purchase in the same year replaces the right with `usedMl: 0`, refreshing the allocation.
- **DW-06 (Low):** `expiresYearIndex` is compared with `<`, so a right lasts `years + 1` crop years.
- **WF-01 re-verified:** caller-understated acres no longer buys a full-field right at a smaller price because `acres` is ignored and the right always covers `field.acres` (the price also uses `field.acres`). The prompt's "still OPEN" caveat does not reproduce in current source; it is recorded as resolved.
