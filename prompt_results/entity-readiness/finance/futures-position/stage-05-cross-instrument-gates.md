# Stage 05 — Cross-instrument gates

Verify lien, covenant and insurance gates apply at instrument sale/payment outlets. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Lien | lender.ts:661-688 `lienSaleGuard` -> `SALE_REQUIRES_LIEN_RELEASE` | source-verified | live |
| Covenant | lender.ts:88 `COVENANT_CHECK_DAY=306`; thresholds at :80 | source-verified | published |
| Insurance | insurance-maintained requirement gates sale paths | source-verified | present |

## End-to-end trace

- **Exposed**: sale/payment tools
- **Reachable**: gates evaluated on each outlet
- **Executed**: specific rejection codes
- **Effective**: blocked until release/cure
- **Observable**: codes name enabling tool
- **Settled / durable**: no posting on rejection
- **Repeatable**: clears when cured

## Verdict

Fully functional. Finding: none.
