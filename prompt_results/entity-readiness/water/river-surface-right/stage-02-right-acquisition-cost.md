# Stage 2 — Right acquisition and cost

**Verdict: Partially functional.** Handler-derived price, catalog authority and one-shot posting hold; re-purchase resets usage and expiry is off by one year.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Tool | `buy_water_right`, order 104, `water`, `M/A/E` | `tools/registry/water.ts:246` | source-verified |
| Source authority | catalog row only; unknown → `UNKNOWN_SOURCE` | `tools/registry/water.ts:260-266` | source-verified |
| Acres | validated then ignored; right/price use `field.acres` | `tools/registry/water.ts:267-295` | source-verified |
| Years | `max(1,floor)`, cap 10 | `tools/registry/water.ts:44`, `:275` | source-verified |
| Price | `80×2,500×y + 420×100×y + acres×1,000` = 282,000¢ at y=1, 40 ac | `tools/registry/water.ts:296` | source-verified |
| Cash gate | `INSUFFICIENT_FUNDS` | `tools/registry/water.ts:311` | source-verified |
| Drought gate | `SOURCE_UNAVAILABLE_DROUGHT` at availability 0 | `tools/registry/water.ts:321-351` | source-verified |
| Engine write | `WR-<fieldId>`, expiry `year+max(1,years)`, well 315 LPM | `engine/water-rights.ts:222-274` | source-verified |
| Tariff stamp | 11¢/kWh written onto the right | `tools/registry/water.ts:379-388` | source-verified |
| Ledger/cash | debit `land`, credit `cash`, cash once | `tools/registry/water.ts:389-406` | source-verified |

## Trace

The caller cannot forge a larger limit (catalog), a longer term (>10), or a different acreage (ignored). Capacity is `round(315)` with a regression guard. Cash and expiry post once per successful call.

## Findings

- **RS-03 (High):** a same-year re-purchase replaces the right with `usedMl: 0`.
- **RS-08 (Low):** `expiresYearIndex` compared with `<` gives `years + 1` validity.
- WF-01 re-verified resolved: understated `acres` is ignored, so it cannot buy a full-field right more cheaply.
