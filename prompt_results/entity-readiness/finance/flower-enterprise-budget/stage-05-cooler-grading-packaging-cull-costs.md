# Stage 05 — Cooler, grading, packaging and cull costs

**Verdict: Partial — holding/quality decay and cull channel live; no flower cost posting.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Cooler nights / grading / packaging / cull posted from state | `tools/registry/storage.ts#hold_flowers` at `1028-1126`; `engine/flower-quality.ts#advanceFlowerQuality` (CA `flowers.md#Quality`); `engine/value-added-processing.ts#processValueAddedBatch`; `engine/infrastructure-assets.ts#advanceInfrastructureNight` | `hold_flowers` accepts only positive-quantity ornamental bunch lots and stamps quality; night decay downgrades lots; value-added lines exist generically. No dedicated cooler-night or packaging cost charge appears on a flower lot. | S/CA |
| Warm-held/downgraded lot reduces realised value | `market-sale-paths.ts#settledLotPriceCents` uses lot grade/quality → lower payable cash | Grade downgrade reduces cash | S |
| Cull cannot be booked as florist_a | `flower-contract.ts#FLOWER_GRADES`, `market-channels.ts` grade gate (`463-532`), `flower_cull` cull-only channel | Cull cannot enter florist_a channel by alias | S |

## Complete trace

- **Tool / schema**: `hold_flowers` (storage domain), `start_work_order`/packing lines, `sell_direct` with `flower_cull`.
- **Handler / engine mutation**: storage seam stamp, quality decay, graded sale posting.
- **Scheduler / Night caller**: `flower-quality.ts#advanceFlowerQuality` night decay; infrastructure Night handles buildings, not a flower cooler cost.
- **Persisted state / invariants**: lot `flowerQuality`, `storageQuality.handlingClass='ornamental'`.
- **Observation / alert**: `get_inventory`, `get_structure_status`.
- **Ledger / NAV**: no cooler-night/packaging/cull cost line for flowers (FBE-04).
- **Evidence class**: S/CA; no runtime probe.
