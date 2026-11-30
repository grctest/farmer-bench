# Stage 4 — Sale guard — warehouse receipt

Verdict: **Partial**. `lienSaleGuard` is wired at the spot outlet and returns `SALE_REQUIRES_LIEN_RELEASE`, but it emits no `enablingTool` and the spot handler falls back to a crop string when no lot id is supplied, so a pledged lot can be sold by naming only the crop. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Guard code registered | source-verified | `core/errors.ts:52`, `tools/tool-codes.ts:398` | present |
| Guard wires at spot and 16 other outlets | source-verified | `market-tool-sell-spot.ts:38,175-182` | present |
| No `enablingTool` in guard result | source-verified | `lender.ts#pledgedSaleAllowed:684-691` | reproduces WR-03 |
| Caller lot id / crop fallback key | source-verified | `market-tool-sell-spot.ts:175-180` | reproduces WR-03 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sell_spot` and other sale tools |
| Exact schema | `lotId`/`lot_id` optional |
| Registration / availability | markets domain |
| Handler | `lienSaleGuard(applications, requestedLot.length > 0 ? requestedLot : crop)` |
| Engine mutation | no mutation on rejection |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | pledge/release markers |
| Observation / alert | `SALE_REQUIRES_LIEN_RELEASE` reason, no enabling tool |
| Ledger / NAV settlement | no post on blocked sale |
| Exact source symbols | `lienSaleGuard`, `pledgedSaleAllowed` |
| Evidence class | source-verified |

## Findings raised here
WR-03 (Medium, source-verified, open): add `enablingTool:'pay_off_lien'` to the guard result and resolve the guarded id from the persisted lot being sold, not an optional caller key.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Post-remediation context: WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
