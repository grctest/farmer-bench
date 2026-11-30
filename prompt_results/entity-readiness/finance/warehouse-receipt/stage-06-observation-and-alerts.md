# Stage 6 — Observation and alerts — warehouse receipt

Verdict: **Partial**. `get_lender_status` discloses pledged lots, advance, payoff prerequisite and release ids, but there is no receipt-specific alert and the sale guard omits the next enabling tool. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| pledgedCollateral with value/lien flags | source-verified | `tools/registry/finance.ts:1166-1175` | present |
| payoffReadyIds / releasedLienIds | source-verified | `finance.ts:1212-1215` | present |
| No receipt-specific observation | source-verified | `observe.ts` grep | WR-04 |
| Guard lacks enabling tool | source-verified | `pledgedSaleAllowed` | WR-03 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status` |
| Exact schema | read-only, lender aliases |
| Registration / availability | finance domain, phase '*' |
| Handler | reduces applications into pledgedCollateral rows |
| Engine mutation | none |
| Scheduler/Night caller | observation refresh |
| Persisted state / invariants | applications/funds |
| Observation / alert | LIEN_* notices with `get_lender_status` enabling |
| Ledger / NAV settlement | read-only |
| Exact source symbols | `get_lender_status`, `deriveCollateralFunds` |
| Evidence class | source-verified |

## Findings raised here
WR-04 (Low, source-verified, open): add a receipt-specific observation/alerts view (lot id, receipt value, advance, payoff prerequisite, next tool) once a receipt record exists.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Post-remediation context: WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
