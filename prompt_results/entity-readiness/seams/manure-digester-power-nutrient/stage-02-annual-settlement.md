# Stage 2 — Annual settlement (`settleBiogasRevenue`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One tool `settle_biogas_revenue` (`diversification.ts:394`), calls `settleBiogasRevenue(state, state.clock)`. |
| Reachable | PASS | Requires a built digester; otherwise `PRECONDITION_FAILED` with `enablingTool: 'build_digester'` (`diversified-enterprises.ts:1004-1011`). |
| Executed | PASS | Year guard `lastSettledYearIndex === clock.yearIndex` → `ALREADY_SETTLED` (`:1012-1014`). Reads head from state (`:1015`), computes `digestateKg = max(1, head × DIGESTATE_KG_PER_HEAD_PER_SEASON=10)` and value `× DIGESTATE_VALUE_CENTS_PER_KG=2` (`:1015-1017`). |
| Effective | PASS | Posts flat `DIGESTER_ANNUAL_REVENUE_CENTS=1,000,000` to `cash`/`other_income` and digestate value to `inventory`/`other_income` (`:1018-1051`); mints `DIGESTATE-<digesterId>-<year>` lot with `productId: 'digestate'`, `unit: 'kg'` (`:1052,1065-1074`); stamps the year on the digester (`:1080-1086`). |
| Observable | PASS | Response publishes `flatRevenue: BIOGAS_REVENUE_IS_FLAT`, `feedstockHead`, `digestateKg`, `digestateValueCents` (`:1055-1062`). |
| Settled | PASS | Balanced ledger postings; cash recomputed from ledger (`:1076-1079`). |
| Repeatable | PASS by source | Second settlement in the same year is refused; a new year gets a new lot id and a fresh guard. |

**Verified-correct boundary.** The cash leg is deliberately flat (`BIOGAS_REVENUE_IS_FLAT=true`, `:291-296`); feedstock scales only the digestate coproduct. The missing feedstock→power-export link is SM-01, not a settlement defect.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **annual settlement**, the current source is partially functional: `engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG/#applyDigestate`, `engine/waste-system.ts#pollutionRiderPremiumCents`, `engine/market-system.ts#byproductSaleGate`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
