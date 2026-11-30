# Stage 5 — Cross-instrument gates — collateral and lien

Verdict: **Functional**. Re-derived sale-outlet enumeration: 17 guarded `lienSaleGuard(` call sites across 15 files (definition excluded). No pledgeable sale outlet found without the guard.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| 17 guarded call sites / 15 files | source-verified | grep of `src/farmbench/` | LIEN-03 recount |
| Guard shared source | source-verified | `lender.ts#lienSaleGuard` | present |
| Livestock not pledgeable by resolver | source-verified | `resolveCollateralValueCents` | present |

Enumerated files: `engine/lender.ts`, `engine/market-system.ts`, `engine/perennial-blocks.ts`, and 12 registries (`crop-animal-expansion`, `diversification`, `leases`, `logistics`, `machinery-auction`, `machinery`, `manure`, `market-channels`, `markets-specialty`, `markets-tool-sell-spot`, `markets`, `structures`).

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | all sale tools |
| Exact schema | n/a |
| Registration / availability | guarded at handler entry |
| Handler | `lienSaleGuard(applications, collateralIdOrCrop)` |
| Engine mutation | none on rejection |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | pledge/release markers |
| Observation / alert | `SALE_REQUIRES_LIEN_RELEASE` code |
| Ledger / NAV settlement | no post on blocked sale |
| Exact source symbols | `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE` |
| Evidence class | source-verified |

## Findings raised here
LIEN-03 updated (informational): prior count of 16/17 is now 17/15; no new code finding.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational. Post-remediation context: LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler aliases. Current authoritative symbols: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
