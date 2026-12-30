# Observable and recoverable — disclosure, alerts, failure modes

Covers the **Observable and recoverable** gate and section-3 **stages 6 and 7**. Evidence class:
`source-verified`; no runtime probe was performed.

## Observation surface

| Read path | What it discloses for `processor` | Anchor | Evidence class |
|---|---|---|---|
| `buildObservation` -> `reputation` | Every seeded counterparty, including `processor`: `score`, `band`, `defaults`, `violations`, `lastReason`, last update date | `engine/observe.ts#buildObservation`; `engine/observe-views.ts` (`reputation` block) | source-verified |
| `buildObservation` -> `sales.buyerTerms` | `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding`, `enablingTool: 'get_market_standing'` | `engine/observe-views.ts#buildSalesObservationSlices` | source-verified |
| `sales.buyerStanding.counterparties` | One row per counterparty with `score`, `band`, `priceMultiplier`, `termsMultiplier`, `reputationScore`, `deliveryStanding`, `blacklisted`, `blacklistCause`, `enablingTool: 'get_market_standing'` | `engine/observe-views.ts#buildSalesObservationSlices` | source-verified |
| `get_reputation` | Full reputation graph (base `processor` included) or one id (`band`, `score`, counters); `neighbour:<id>` returns community view | `tools/registry/community.ts#get_reputation` | source-verified |
| `get_standing` | Cash/debt standing plus `reputation: reputationReport(state)` | `tools/registry/observe.ts#get_standing` | source-verified |
| `get_herd_status` | `processorPickupDue`, `processorPickupRisk`, `processorPickupMissProbability`, `processorPickupWeatherSeverity`, `processorPickupForcedMiss` | `tools/registry/foundation.ts` | source-verified |
| `get_processor_queue` | Slot plan, `dailyCapacityHead`, `usedToday`, `remainingToday`; **no** standing score/key | `tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` | source-verified |
| `get_market_standing` | `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales`; **no** reputation score/band | `tools/registry/market-channels.ts#get_market_standing` | source-verified |

### Observation gaps

1. **Misdirected enabling tool.** Both observation slices say `enablingTool: 'get_market_standing'`,
   but that tool does not return the reputation score/band that the observation is advertising.
   The agent has to guess `get_reputation` / `get_standing` instead. PR-M2.
2. **No low-standing alert.** `observe-alerts.ts#buildAlerts` emits an alert only for buyers in
   `marketSalePaths.blacklistedBuyers`. A score-band `blacklisted` or `watch` processor (score
   derived, not list) produces no alert; the agent only learns at the next rejected sale. PR-M2.
3. **Advertised key mismatch.** `processorStandingKey` is `processor:prairie_processing`; a call to
   `get_reputation('processor:prairie_processing')` returns the neutral fallback 50, not the
   persisted base score. The real standing is only under `processor` or in `reputationReport`. PR-M1.

## Failure modes and recovery (stage 7)

| Scenario | Behaviour in current source | Recovery / enabling tool | Assessment |
|---|---|---|---|
| Missing processor key in state | `getCounterpartyReputation` returns `defaultCounterpartyReputation` (50); `getBuyerStanding` derives 1.0/1.0; no crash | none needed | **Specific / non-destructive / safe** (`engine/reputation.ts#getCounterpartyReputation`) |
| Out-of-range persisted score | `adjustReputation` clamps 0..100; `assertReputation` throws on a persisted score <0 or >100 | fix state | **Non-destructive, guarded** (`engine/reputation.ts#clampScore`; `invariants-community.ts#assertReputation`) |
| Caller-forged band / score / price | No processor tool reads a caller score, band or price; `validateToolArgs` rejects undeclared keys | remove key | **Fail-closed** (`runner/tool-validation.ts#validateToolArgs`) |
| Blocked sale on low standing (band) | `buyerStandingBlock` returns `BUYER_SUSPENDED` before head removal; `enablingTool: 'get_market_standing'` | no direct appeal for a band blacklist; `appeal_contract_default` only accepts `blacklistedBuyers` entries. Indirect recovery via unblocked outlet or rehome is not documented | **Specific and non-destructive, but recovery path is weak/misleading** (PR-M2) |
| Blocked sale on `blacklistedBuyers` list | Same code with `enablingTool: 'appeal_contract_default'`; appeal requires recorded default evidence and a seeded draw | `appeal_contract_default` | **Recoverable** (`tools/registry/market-channels.ts`) |
| Missed pickup (weather/outage) | Night reschedules +3 days, reduces the receivable, emits `PROCESSOR_PICKUP_MISSED`, writes off the shortfall once, docks `processor` standing (`-min(6, misses*3)`) | wait for rescheduled pickup; next delivery | **Specific and recoverable** (`engine/livestock.ts` pickup-miss block; `engine/market-system.ts#settleDueProcessing`) |
| Unsatisfied welfare / weight / capacity | `DELIVERY_REJECTED` / `NO_DELIVERY_SLOT` with reasons/welfareScore/head; no head removed | `manage_livestock action: feed`, or wait for capacity | **Recoverable** (`engine/livestock-processing.ts#processorDeliveryAcceptance`) |
| Missed lease notice | Not applicable to processor; belongs to the landlord entity | — | out of scope |
| Structural/spatial setback | Not applicable to processor (no spatial record) | — | out of scope |

## Failures that are *not* specific/recoverable

- `sell_product` with `channel: processor` does not check `buyerStandingBlock`; a blacklisted
  processor is accepted, violating the "blocked sale on low standing" expectation at that outlet.
  PR-H1.
- `manage_livestock action: processor_delivery` is an undocumented branch that also ignores the
  block and standing. PR-H1.

## Status

- **Observable and recoverable: partial.** The standing and multipliers are visible in observation
  and `get_reputation`/`get_standing`, and the pick-up/settlement failures are specific and
  recoverable. The advertised enabling tool is misdirected, low-standing produces no alert, and one
  sale outlet accepts a blacklisted processor. Findings **PR-M1**, **PR-M2**, **PR-H1**.

