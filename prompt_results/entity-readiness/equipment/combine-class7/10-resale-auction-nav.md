# Stage 10: Resale, auction and NAV value

**Stage verdict: Partially functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` each registered once |
| Reachable | PASS | lien, in-use, leased, listing-state and funds gates are state-derived |
| Executed | PASS | handlers call engine quote/settlement authorities and post ledger entries |
| Effective | PASS | gross/net cash, receivables, equipment disposal gain/loss and NAV all move from engine values; buyer price labels ignored |
| Observable and recoverable | PASS | `catalogResaleAnchorCents`, `resaleValueCents`, `saleQuoteCents`, `bookValueCents`, auction `grossCents`/`noisePct`, `SALE_REQUIRES_LIEN_RELEASE`/`NEEDS_RELIST` with enabling tools |
| Settled and durable | **PARTIAL** | posting is once and caller-proof, but the opening anchor and the NAV/sale basis disagree by ~4.7M¢ (C7-OPEN-RESALE); used basis gap (C7-USED-NAV) |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Valuation authorities | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` (condition once), `#realisticResaleValueCents` (condition + hours/age via `appraisalResaleCents` + `USED_MACHINE_SALE_HAIRCUT_PCT 0.25`), `#machineSaleQuoteCents`, `#withRecomputedResale`; `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (`wear = min(.6, hours/5000)`, `aging = min(.4, age×.05)`, ×(1−haircut)) | source-verified |
| Opening value | `scenario.ts` derives `fullConditionValueCents = round(5,500,000×100/60)=9,166,667` and stamps `resaleValueCents ≈ 825,000` for condition 60 / 4,100 h / age 4 y (`machineAgeYears` 1000 h/yr) | source-verified |
| Direct sale | `src/farmbench/tools/registry/machinery.ts#sell_machine` (order 45.x): `machineSaleQuoteCents(machine, state.clock)` gross ≈825,000; `auctionSettlement` nets 3% + 15,000¢ → ≈785,250; `machineBookValueCents` (opening basis = full-condition 9,166,667) posts disposal loss once; `IGNORED_SELL_MACHINE_PRICE_KEYS` echoes caller price labels | source-verified |
| Auction | `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`: `list_machine_auction` (reserve gated on gross, no caller price), `settle_machine_auction` computes `auctionRealisedGrossCents` with `bookCents = fullConditionValueCents(machine)`, condition once, hours factor `1/(1+h/4000)`, age `1−0.04y` floored 0.4, ±10% seeded noise; `auctionSettlement` nets 3% + transport; failed reserve posts 7,500¢ once via `relistCostCents` | source-verified |
| Relist | `relist_machine_auction` requires `not_sold`, no second fee, reopens listing | source-verified |
| Lien | `src/farmbench/engine/lender.ts#lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` in both sale and settle handlers | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#rawNavSums` sums `machine.resaleValueCents`; `scoreFarmRun`/`forcedLiquidationNav` (machinery haircut 0.75) include the asset; `assertNavBreakdownReconciles` keeps parts summing to whole | source-verified |

## Entity-specific checks

- Arithmetic (source-derived, not runtime): opening combine gross ≈ 5,500,000 × (1−0.6−0.2) × 0.75 = 825,000; net sale ≈ 785,250; catalog anchor 5,500,000 → day-0 NAV write-down ≈ 4,675,000¢ (C7-OPEN-RESALE).
- Used mint (price 4,987,500; condition 58; hours 2,000; age 2 y; basis 9,500,000) → 5,510,000 × (1−0.4−0.1) × 0.75 = 2,066,250¢ NAV; ≈ 2,921,250¢ below paid price (C7-USED-NAV).
- No buyer-supplied price is honored; both outlets derive gross from engine authorities.

## Findings

- `C7-OPEN-RESALE` — **High**. See findings-and-fixes.md.
- `C7-USED-NAV` — **Medium**. See findings-and-fixes.md.

## Resolved since prior audit

- The prior "hard-coded notice / double condition factor" sale-path concern is resolved: both sale and auction route through `realisticResaleValueCents` and `auctionSettlement` with `fullConditionValueCents` as the single basis (`lat.md/machinery-labor.md#Acquisition and auctions` documents this).

Back to the [index](README.md).
