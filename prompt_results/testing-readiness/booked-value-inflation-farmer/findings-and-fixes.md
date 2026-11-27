# Findings and fixes — booked-value-inflation farmer

Severity-ranked from current source. No full dispatcher/session probe and no model provider were run in this audit; the only completed runtime probes were unrelated pure functions and are not used as evidence here. IDs local (`BK-*`). **[SV]** = source-verified.

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| BK-1 | **Low / Design** | SV | `sellSpotLot` still tolerates a caller price up to 2× the authoritative quote; unreachable today because every caller passes an engine price |
| BK-2 | **Design** | SV | `ignoredArgs` is assembled by handlers, not by the dispatcher; a future handler could silently apply a forged field with no generic guard |
| BK-3 | **Design / doc** | SV | `elevator.ts#elevatorSettlementCents` is an advisory calculator with no internal caller; published docs already mark it so |

---

### BK-1 — Defensive 2× price tolerance in the shared spot helper (Low / Design) [SV]

**Where:** `src/farmbench/engine/markets.ts#sellSpotLot` `:849-856` (`maxSettlementPriceCents = authoritativeQuote.priceCentsPerUnit * 2`; caller price honoured when ≤ ceiling and grade ≠ sample).

**Observed:** all four live callers pass engine-derived prices — `market-channels.ts:958` (a `settledLotPriceCents` result), `market-system.ts:1347` (`quoteCents`), `markets-tool-sell-spot.ts:625` (`effectivePrice` from `counterpartySalePriceCents`), `markets.ts:690` (`sellSpot` wrapper). The agent-facing `sell_spot` refuses any price alias at `:187-199` with `CALLER_PRICING_IGNORED` before reaching the helper. No mint was demonstrated.

**Proposed fix (prose):**
1. Replace the 2× tolerance with exact equality to `authoritativeQuote.priceCentsPerUnit` (or require an explicit `priceSource:'engine'` tag from the caller), so a future caller cannot pass an arbitrary in-band price.
2. Keep the sample-grade override and the `UNPRICED_CROP` zero-quote refusal.
3. Add a regression that calls `sellSpotLot` directly with a caller price of `quote * 1.5` and asserts the authoritative quote is used.

### BK-2 — `ignoredArgs` is a handler convention, not a dispatcher guarantee (Design) [SV]

**Where:** `src/farmbench/runner/dispatcher.ts#invokeTool` `:832-903` forwards handler `data`; it does not inspect arg keys. Handlers such as `markets-tool-sell-spot.ts:187-199` and `markets-specialty.ts:1365-1379` build `ignoredArgs` themselves.

**Observed:** today's priced handlers all echo or reject; there is no generic assertion that a known price alias was either rejected or echoed.

**Proposed fix (prose):** add a dispatcher-level postcondition over `IGNORED_SALE_PRICE_ARGS`: if any alias is present in the invocation args and the result is `ok`, require `data.ignoredArgs` to contain it; otherwise downgrade the envelope to a rejection. This converts a per-handler convention into an enforced boundary.

### BK-3 — Advisory elevator calculator (Design / doc) [SV]

**Where:** `src/farmbench/engine/elevator.ts#elevatorSettlementCents` `:274`, re-export `:298`; live grade rate is `market-sale-paths.ts#gradeDiscountFromPriceCents` `:145-151`.

**Observed:** `lat.md/marketing-channels.md#Elevator and freight` already describes this calculator as advisory with no internal caller. No mint risk; recorded so a future reader does not mistake the legacy formula for settlement authority.

**Proposed fix (prose):** documentation-only — keep the advisory label; if the helper is ever wired, route it through `settledLotPriceCents` rather than duplicating grade math.

---

## Verified as guarded (fixes must not break these)

- Zero grade-adjusted quote pays zero (`market-sale-paths.ts:221-229`).
- Booked value is the lower of book and graded quote (`:261-289`).
- `sell_spot` refuses caller price aliases before quoting (`markets-tool-sell-spot.ts:187-199`).
- One canonical discount table with conservative default (`grade-discounts.ts:82`; `market-sale-paths.ts:139-166`).
- Balanced ledger postings and NAV derived from them (`ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun:968-1006`).
