# Stage 5: Crop-share and flex settlement — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — settlement economics are state-derived and a single sale consumes delivered bushels; scheduled IDs can be reused.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 50/50 share math | `cropShareSettlementCents` `leases.ts:34-48` → `cropShareSettlement` `lease-engine.ts:425-447` → `cropShareFiftyFiftyCents` `parcel-transfers.ts:167` | source-verified | pass |
| Flex trigger/bonus math | `leaseStructureSettlement` `lease-engine.ts:470-534`, `flexLeaseRentWithTriggerCents` `parcel-transfers.ts:140`, floor at agreed rent `lease-engine.ts:1064-1068` | source-verified | pass |
| Caller economics ignored | `ignoredArgs` list `registry/leases.ts:1215-1227`; price from `cropShareLotPriceCents` `:1346`, share hardcoded 0.5 `:1362` | source-verified | pass |
| Single sale posting | `sellSpotLot` `lease-engine.ts:1117-1128` consumes delivered bushels once | source-verified | pass |
| Scheduled id reuse | `CS-${year}-${day}-${scheduled.length+1}` `registry/leases.ts:1228`; Night removes item `lease-engine.ts:1173-1175` | source-verified | gap (F2) |
| Flex amountCents label | scheduled `amountCents: agreement.annualRentCents` `registry/leases.ts:1276` vs recomputed `landlordCents` `lease-engine.ts:1050-1068` | source-verified | gap (F3) |

## Complete trace
- **Tools**: `settle_crop_share` (leases, M/A/E) with declared closed schema `registry/leases.ts:1153-1188`.
- **Night caller**: `settleDueCropShare` `lending-night.ts:128` in `settlementSweepsNight` `:105`.
- **Ledger/NAV**: flex rent debit/cash credit; crop-share landlord rent debit/cash credit after sale credits `crop_sales`.
