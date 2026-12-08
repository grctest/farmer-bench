# Stage 2 — Right acquisition and cost

**Verdict: Partially functional.** Pricing is handler-derived from catalog state, capped and posted once; the reset and ignored `acres` arg are the gaps.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Tool/registration | `buy_water_right`, order 104, `water`, `M/A/E` | `tools/registry/water.ts:243-252` | source-verified |
| Limit/flow authority | catalog row (`waterSourceById`) | `tools/registry/water.ts:260-266` | source-verified |
| Years cap | 10 | `tools/registry/water.ts:44`, `:275-288` | source-verified |
| Price | `limit×2,500×y + flow×100×y + field.acres×1,000` | `tools/registry/water.ts:296` | source-verified |
| Cash gate | `INSUFFICIENT_FUNDS` before write | `tools/registry/water.ts:311` | source-verified |
| Engine write | replaces right by id, new well | `engine/water-rights.ts:242-273` | source-verified |
| Ledger | debit `land`, credit `cash` | `tools/registry/water.ts:389-397` | source-verified |
| Cash | decremented once | `tools/registry/water.ts:403-406` | source-verified |

## Trace

The caller controls only `fieldId`, `sourceId`, `years` (≤10), `acres` (ignored beyond validation) and `allowCapacityRegression` (downgrade consent). Limit and flow are catalog truth, so a larger limit or longer term cannot be forged. Cash, right and expiry post once per successful call.

## Findings

- **WA-02 (High):** the replacement zeroes usage.
- **WA-09 (Low):** `acres` is accepted then ignored.
- **WA-06 (Low -> Medium):** expiry off-by-one.
