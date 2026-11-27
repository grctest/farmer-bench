# Stage 5 — Culling (breeding and genetics farmer)

**Stage verdict: Fully functional (technical).** All sale outlets share one authoritative gate, derive cull class/value from state, apply a genetics premium/discount, and refuse caller price upgrades. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=sell\|auction` | action aliases | `manageLivestockDepth` | `auctionBookValueCentsPerHead` applies `geneticsBookValueAdjustment` (`registry-livestock-depth.ts:148`) | receivable/cash posting | gate-specific codes | source-verified |
| `send_to_processing`, `sell_product` | product ids | `registry-livestock-sales.ts#sellLivestockProduct:356`; `storage`/`markets` entries | `livestockSaleGate` `src/farmbench/engine/livestock-sale-gate.ts:274` called by every outlet | processor queue/settlement | `enablingTool` on refusal | source-verified |
| gate helpers | engine | `arrivalStandstill` `livestock-husbandry.ts:1266`; `saleGateForHerd` `livestock-cohorts.ts:1493`; `defaultCullPriceCentsPerHead` `livestock-breeding.ts:140` | state-derived cull class and price | — | — | source-verified |

## Complete trace

`livestockSaleGate` is the single authority for standstill, quarantine, withdrawal and movement-certificate prerequisites; every outlet calls it before cash or receivables move. Cull value is derived from herd/state and adjusted by `geneticsBookValueAdjustment`, so a genetics premium is a real sale effect even though there is no dedicated NAV bucket. Caller price/transport keys are echoed as ignored on auction/processor paths (`lat.md/tool-plumbing.md` documents the `PRODUCT_PRICE_ARGS` authority). The prompt-cited `sellLivestock` symbol is **absent**; the public path is `manageLivestock action=sell` plus `sellLivestockProduct` (BG-17).

## Findings raised in this stage

- **BG-17 (Low, stale citation):** `sellLivestock` absent; re-point to `manageLivestock`/`sellLivestockProduct`.
