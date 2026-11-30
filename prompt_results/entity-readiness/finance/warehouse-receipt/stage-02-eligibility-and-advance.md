# Stage 2 — Eligibility and advance — warehouse receipt

Verdict: **Not supported**. `eligibleCollateralFromState` admits all inventory value as "grain with receipts" and `collateralAdvanceCents` applies the published rate to that total; the receipt condition is not checked. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Advance rate single-sourced | source-verified | `lender.ts#ADVANCE_RATE_PCT:38`, `collateralAdvanceCents:196` | present |
| Eligibility ignores receipt condition | source-verified | `eligibleCollateralFromState:162` | reproduces WR-01 |
| Resolver accepts any lot with value | source-verified | `resolveCollateralValueCents:572-590` | reproduces WR-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status` (borrowing base) |
| Exact schema | read-only |
| Registration / availability | finance domain |
| Handler | `eligibleCollateralCents` sums categories, `collateralAdvanceCents` applies rate |
| Engine mutation | none |
| Scheduler/Night caller | lender draws check base |
| Persisted state / invariants | inventory ledger balance |
| Observation / alert | borrowingBaseCents readout |
| Ledger / NAV settlement | draw posts cash/debt |
| Exact source symbols | `eligibleCollateralFromState`, `collateralAdvanceCents` |
| Evidence class | source-verified |

## Findings raised here
WR-01 and WR-02 (both source-verified/open).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Post-remediation context: WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
