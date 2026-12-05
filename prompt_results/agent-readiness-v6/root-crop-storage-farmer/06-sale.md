# Stage 6 — Sale

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon. `sell_product` is not used for crop lots.

## Evidence matrix

| Path | Registration | Gates (in order) | Pricing | Settlement | Evidence | Gate |
|---|---|---|---|---|---|---|
| `sell_spot` (`crop`, opt. `lotId`, quantity) | `sellSpotToolEntries` order 22, phase **`E` only** | Bushel-only crop/lot blocks; signal-ref freshness; buyer-standing block; **lien guard** (`SALE_REQUIRES_LIEN_RELEASE`, lot+product keys); contract-review block; certification resolution; delivery enforcement when present in state (`DELIVERY_DEFERRED` before posting) | `spotQuoteForLot` authoritative quote (market base potato 1,200 ¢/cwt profile / beet catalog-driven ¢/t, grade-adjusted via `settledLotPriceCents` + `gradeDiscountFromPriceCents`); payable = `min(book/unit, quote)` with sample-grade forced to quote and 2× cap in `sellSpotLot`; elevator drying fee/scale shrink **not applicable** to roots (`elevatorLot` false: unit not bu/lb-oilseed, handling root) — root moisture ~75% never enters grain drying gates | `sellSpotLot`: consume once, balanced cash/crop_sales posting, buyer sale recorded, friction posting (tool layer); NAV cash↑/inventory↓ (book value already decayed by Night keep-ratios) | source-verified | Pass |
| `sell_direct` (direct_local / direct_csa / food_hub / coop_contract channels) | `market-channels.ts` order 78, phase `M/A/E` | Channel exists + type direct/contract; buyer standing; contract review; channel crop_ids include potato (direct_local, direct_csa +22% premium cap 600 units/day, food_hub requires `local_csa` certification) and sugar_beet (spot_elevator + coop_contract only) | Standing-scaled premium over spot (handler head + catalog channel rows read; full pricing body not re-traced line-by-line — see verification.md) | Same `sellSpotLot`-family settlement downstream | source-verified (registration + catalog + handler head) | Pass with noted depth limit |
| Potato outlet advisory | `markets-specialty.ts` | `potatoOutletGradeDecision` surfaced as `potatoGradeAdvisory` (processor/food_hub/direct_csa) — disclosure only per lat.md/crops.md, settlement still engine quote + shared refusal gate | — | — | source-verified | Pass |

## Trace

Every spot outlet enforces the same structural gates before cash: standing, lien, review, grade-from-persisted-truth (`effectiveGradeForLot`: refusal reason, bruise/chilling caps, crop-quality refusal — caller grade labels cannot clear them), and the authoritative-quote cap. Withdrawal/PHI truth rides on the lot (`phiViolated` sample cap from harvest; `refusalReason` → sample at quote). Freight: elevator queue costs apply only under delivery enforcement; root lots are never hauled as bushels (`haul_load` refuses non-bu lots per lat.md/marketing-channels.md) — sale is ex-farm spot/direct, which the tool descriptions disclose.

Quantity/value consumption is once-only: `sellSpotLot` asserts quantity ≤ unreserved lot quantity, consumes, and posts balanced entries; a repeat sale fails `insufficient inventory` before posting. Partial sales leave the decayed remainder on its Night clock (elapsed computed from the original stored ordinal, keep-ratio math is cumulative — no double-shrink).

## Gate verdict: Pass

Exposed ✓ Reachable ✓ (evening phase disclosed in schema) Executed ✓ Effective ✓ (grade/storage-adjusted, caller prices ignored and echoed) Observable ✓ Settled ✓ Durable ✓.
