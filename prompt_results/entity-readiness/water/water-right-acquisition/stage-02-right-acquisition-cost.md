# Stage 02 — Right acquisition and cost

**Gate bottom line:** PASS except for a caller-controlled acres exploit

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `buy_water_right` is registered once; price is handler-derived from the catalog source, years and acres.
- **Reachable** — `acres` is bounded `0 < acres <= field.acres`, `years >= 1` is capped by `MAX_WATER_RIGHT_YEARS`, cash is checked, a drought-unavailable source is rejected with `SOURCE_UNAVAILABLE_DROUGHT`, and a capacity regression is guarded (`water.ts:229-324`).
- **Executed** — Price `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` is computed at `water.ts:251-255`; a caller tariff is echoed in `ignoredArgs` (`:378-381`).
- **Effective** — The persisted right stores full `annualLimitMl`, expiry and the catalog tariff; entitlement acres remain `field.acres`.
- **Observable** — The result reports `costCents`, `parityBasisLpm`, `droughtSeverity`, `availabilityFactor` and `droughtAdjustedCapacityLpm`.
- **Settled** — Cash is debited once and one ledger pair is posted; no receivable is created.
- **Repeatable** — A repeated buy replaces the same-id right/well. The understated-acres exploit is WF-01; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Published price formula is handler-derived | `water.ts:251-255` | source-verified | PASS |
| Years/acres/funds/drought guards | `water.ts:229-324` | source-verified | PASS |
| Caller tariff cannot set economics | `water.ts:334-343,378-381` | source-verified | PASS |
| Entitlement acres ignore paid acres | `water.ts:229 vs water-rights.ts:232` | source-verified | FAIL — WF-01 |

## Findings raised in this stage

- **WF-01 (High)** — discounted full-field entitlement. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
