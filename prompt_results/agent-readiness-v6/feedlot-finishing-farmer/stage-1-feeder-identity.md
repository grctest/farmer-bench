# Stage 1 — Feeder identity

**Verdict:** Fully functional. Bought-in feeders receive a valid purchase age and engine-owned opening weight; no invalid birth year or invented heavy animal path was found.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Purchase tool / age default | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock:1505-1560` (`feedlotPurchaseAgeDays`, `WEAN_MIN_AGE_DAYS['feedlot']`) | source-verified | pass |
| Opening weight | `livestock-sales.ts#FEEDLOT_PURCHASE_WEIGHT_KG` used at :1547 | source-verified | pass |
| Species canonicalization | `livestock-sales.ts#canonicalSpeciesId:1360` maps feedlot aliases | source-verified | pass |

## Complete trace

- **Exposed:** `buy_livestock` registered once with schema admitting species/count/age; aliases normalize.
- **Reachable:** requires cash and a valid seller; no hidden state gate.
- **Executed:** handler creates a herd with derived birth date and opening weight; ledger posts the purchase.
- **Effective:** age/weight are state-derived, not caller-forged; no heavy-animal mint path found.
- **Observable/recoverable:** herd status exposes age/weight; rejections non-destructive.
- **Settled/durable:** purchase posts once; invariants bound herd ids/head.
- **Repeatable/economical:** a second batch works; this is the wave-1 fix now verified.
- No open finding in this stage.
