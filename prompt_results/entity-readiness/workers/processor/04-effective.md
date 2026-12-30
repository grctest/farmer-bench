# Effective — standing, spatial seam and reputation consequences

Covers the **Effective** gate and section-3 **stages 3, 4 and 5**. Evidence class:
`source-verified`; no runtime probe was performed.

## Standing and effect

`DEFAULT_REPUTATION_SCORE` is 50 and every score is clamped to 0..100 by `adjustReputation`.
`reputationBand` buckets at 85/65/35/15 into `trusted`/`good`/`neutral`/`watch`/`blacklisted`;
`reputationPriceMultiplier` maps 0..100 to 0.95..1.05 (neutral exactly 1.0);
`reputationTermsMultiplier` maps 0..100 to 0.90..1.10 (neutral exactly 1.0). `getBuyerStanding`
blends that score with any persisted delivery standing, folds regulator standing in at weight 0.25
(`REGULATOR_COMPLIANCE_WEIGHT`), and derives `blacklisted` from the band (<15) or the persisted
`blacklistedBuyers` list.

For `send_to_processing`, the persisted processor standing is consequential in three places:

- **Price.** `welfareAdjustedPayoutCents = round(welfareAdjustedBaseCents * processorStanding.priceMultiplier)`,
  and the full claim uses the same multiplier for the missed-pickup write-off.
- **Terms.** `processorSettlementLagDays = max(1, round(14 / processorStanding.termsMultiplier))`;
  the default pickup day and the booked scheduled receivable use it (neutral 14, trusted 13,
  watch 16).
- **Access.** `buyerStandingBlock` refuses a blacklisted processor with `BUYER_SUSPENDED` before
  head removal.

Processor standing is also read by `futuresMaintenanceFloorCents` (as broker standing; a lower
score raises the margin floor) and `openOptionPosition` (`standingScore`), so the score has
non-sale consequences too. It is deliberately **not** valued into NAV: only neighbour and landlord
standing are priced by `environmentalQualityBreakdown`.

## Spatial seam

`ProcessorDefinitionSchema` contains only `id`, `name` and `reputation_key`; there is no
`distance_km`, `bearing`, `sensitive_crop` or `water_body` field on a processor. Those flags live
on `neighbours.json` and drive drift complaints, water setbacks, donation distance and lease
notices. The welfare-reputation interaction is farm-level (`recordWelfareReputation(state, herdId,
welfareScore)`); it does not require a neighbour position. **Spatial: not applicable to the
processor entity; no defect.**

## Reputation key map (stage 5)

| Writer | Key written | Live caller(s) | Later reader |
|---|---|---|---|
| `recordCommunityReputation(state, neighbourId, delta, reason)` | `neighbour:<id>` | `community.ts#mirrorNeighbourReputation`, `tools/registry/community.ts#mirrorNeighbourStanding` | `get_reputation('neighbour:<id>')`, `communityReport`, NAV `standingCents` |
| `recordWelfareReputation(state, herdId, score)` | `processor` (base; no `processorId` argument) | `tools/registry/markets.ts` (`send_to_processing`) | `getBuyerStanding` / next `send_to_processing` |
| `recordProcessorStanding(state, delta, reason)` | `processor` | `tools/registry/programs.ts` ecosystem permanence clawback | `getBuyerStanding` |
| `recordSaleReputation(state, 'processor', revenue)` | `processor` | `tools/livestock/registry-livestock-sales.ts` (`sell_product`, every channel) | `getBuyerStanding` |
| `adjustReputation(state, COUNTERPARTY.processor, ...)` | `processor` | `engine/livestock.ts` pickup-miss Night; `tools/registry/animal-care.ts` rehome +2 | `getBuyerStanding` |
| `recordViolationReputation(state, kind, severe)` | `regulator` | `engine/compliance.ts`, `engine/finance/compliance-night.ts` | `get_reputation`, `regulatorStandingView`, buyer compliance factor |
| `landlordReputationKey(state, leaseId)` | lease's `landlordId` (or named lessor) | `engine/finance/obligations-night.ts`, `engine/lease-engine.ts` | `getReputationScore`, NAV `landlordStandingCents` |

A later `send_to_processing` does read the updated base `processor` score (through
`getBuyerStanding` -> `resolveProcessorReputationKey` fallback), which satisfies the "standing
moves then later sale reads it" requirement for the base key.

## Evidence matrix

| Check | Result | Anchor | Evidence class |
|---|---|---|---|
| Default and bounds | `DEFAULT_REPUTATION_SCORE = 50`; `REPUTATION_MIN_SCORE = 0`; `REPUTATION_MAX_SCORE = 100`; `clampScore`; `assertReputation` | `engine/reputation.ts`; `engine/state/invariants-community.ts#assertReputation` | source-verified |
| Banding | 85/65/35/15 thresholds | `engine/reputation.ts#reputationBand` | source-verified |
| Price multiplier | `0.95 + clamp(score)/1000`; neutral 1.0 | `engine/reputation.ts#reputationPriceMultiplier` | source-verified |
| Terms multiplier | `0.9 + clamp(score)/500`; neutral 1.0 | `engine/reputation.ts#reputationTermsMultiplier` | source-verified |
| Consequential price | payout multiplied by `processorStanding.priceMultiplier` | `tools/registry/markets.ts` (`send_to_processing`) | source-verified |
| Consequential terms | pickup lag `max(1, round(14 / termsMultiplier))` | `tools/registry/markets.ts` (`send_to_processing`) | source-verified |
| Consequential access | blacklist -> `BUYER_SUSPENDED` | `engine/buyer-standing.ts#buyerStandingBlock` | source-verified |
| Spatial flags | not present on processor; neighbour-only | `catalog/schemas.ts#ProcessorDefinitionSchema`; `catalog/data/community/neighbours.json` | source-verified |
| Key correctness | neighbour prefix, regulator key, landlordId resolution, processor base key | `engine/reputation.ts`; `engine/community.ts` | source-verified |
| Per-id key | not seeded/written; base fallback | `engine/reputation.ts#resolveProcessorReputationKey` | source-verified (PR-M1) |
| Other processor outlets | `sell_product` pickup and `processor_delivery` do not apply standing price/terms or blacklist; `sell_product` credits processor key regardless of channel | `tools/livestock/registry-livestock-sales.ts`; `tools/livestock/registry-livestock-depth.ts` | source-verified (PR-H1) |
| Volume scaling | welfare reputation gain `min(3, 1+floor((score-50)/20))` per call, independent of head count; `recordSaleReputation` +1/+2 per call | `engine/reputation.ts#recordWelfareReputation`, `#recordSaleReputation` | source-verified (PR-M3) |

## Status

- **Effective: partial.** Base `processor` standing is persisted and consequential on
  `send_to_processing`, and all four reputation writers write the documented keys. It is not
  enforced by the other two processor outlets (PR-H1), the per-id key is inert (PR-M1), and the
  standing gain is not volume-scaled (PR-M3).

