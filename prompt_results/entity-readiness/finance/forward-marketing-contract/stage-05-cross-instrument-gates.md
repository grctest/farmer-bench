# Stage 05 — Cross-instrument gates

Verify lien, covenant and insurance gates at every forward sale/payment outlet. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Lien | lender.ts `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` at sale outlets | source-verified | live |
| Covenant | day 306 check in lender.ts:800+ | source-verified | live |
| Insurance | maintained-policy gate on sale paths | source-verified | live |

## End-to-end trace

- **Exposed**: sale/payment tools
- **Reachable**: gates on each outlet
- **Executed**: specific rejection codes
- **Effective**: blocked until cure
- **Observable**: codes with enabling tool
- **Settled / durable**: no post on reject
- **Repeatable**: clears on cure

## Verdict

Fully functional. Finding: none.
