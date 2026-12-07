# Stage 12 — Unsellable and failed output (`sunflower_flowers`)

## Stage question
When a stem lot is downgraded by rain/wind/heat/poor pollination, ruined in a warm cooler, or rejected by the florist, is there a defined fallback (lower-grade sale, contract fallback, diversion, hard stop) rather than a cash mint? Do invariants prevent double-sale and rejected-to-cash?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | florist, cull, `sell_direct`, disposal |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | |
| Effective | Pass | source-verified | cull −60% or paid disposal |
| Observable & recoverable | Pass | source-verified | `QUALITY_REFUSED` + enabling tool |
| Settled & durable | Pass | source-verified | losses posting |
| Repeatable & economical | Partial | source-verified | disposal cost tuning |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Florist refuses cull-only | `src/farmbench/engine/flower-enterprise.ts:324-329` | source-verified | true |
| Remainder stamped cull | `flower-enterprise.ts:371-403` | source-verified | true |
| Paid disposal mints nothing | `flower-enterprise.ts:38,470-535` | source-verified | true |
| Forced-sale disposal | `src/farmbench/tools/registry/market-channels.ts:154-190` | source-verified | true |
| Contract fallback factor | `src/farmbench/engine/timing-curves.ts:1111`; `market-sale-paths.ts:339-344` | source-verified | true |
| Cull channel | `markets.json:121-132` | committed-artifact | true |
| Pollination-failed lot handled without phantom inventory | grade downgrade via `flower-quality.ts`; sale consumes actual lot (`flower-enterprise.ts`) | source-verified | true |
| Invariants validate flower ledger | `src/farmbench/engine/state/invariants.ts:1035-1070` | source-verified | true |

## End-to-end trace
Bad hold / poor pollination → Night downgrade → florist `QUALITY_REFUSED` → cull channel or `disposeFlowerLot` → `losses` ledger → cash. Hail-destroyed stand → `CROP_FAILED` → terminate → replant.

## Source-verified specifics
- No path turns a rejected stem lot into cash; disposal is a cost, cull is a discount.
- Partial settlement culls the remainder in place, preventing a second premium sale.

## Gaps
- Disposal cost vs cull price is an economic tuning question (stage 13), not a correctness defect.
