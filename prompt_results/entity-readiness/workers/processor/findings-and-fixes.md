# Findings and fixes

Re-derived source-first from the current tree on **2026-12-30** for
`prompts/plan-prompt/workers-20-processor.md`. Every finding below is `source-verified` unless it
names a committed test, which is `committed-artifact`. **No runtime probe was performed.**

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint/leak),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low**
(localized schema/document/helper drift).

## Critical

None found on the `send_to_processing` path.

## High

### PR-H1 — Two other processor outlets bypass processor standing, blacklist and welfare-reputation write; `sell_product` credits the processor key for unrelated sales

- **Where**:
  - `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`sell_product`; `channel:'processor'`
    / `schedulePickup:true` branch around the `processorPickupFromSale` call; the final
    `recordSaleReputation(..., 'processor', revenueCents)`).
  - `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
    (`action === 'processor_delivery'` branch).
  - `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`manage_livestock`
    description) and `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`
    (action not listed).
- **Evidence**:
  - `sell_product` imports neither `getBuyerStanding` nor `buyerStandingBlock`; no standing
    multiplier or settlement lag from processor standing is applied; no `recordWelfareReputation`.
    Its return always runs `recordSaleReputation(..., 'processor', revenueCents)`, including for
    honey auction/spot and other non-processor channels.
  - `manageLivestockDepth` has a live `processor_delivery` branch that removes head, books a
    `receivables` item and writes the slot ledger, but never calls `getBuyerStanding`,
    `buyerStandingBlock`, `processorStanding.priceMultiplier`, `processorStanding.termsMultiplier`
    or `recordWelfareReputation`. The action is also absent from the advertised action table,
    description and generated action enum, so it is an undocumented back door.
  - `send_to_processing` (the only outlet that applies standing) demonstrates the intended gates:
    `buyerStandingBlock` before mutation, `processorStanding.priceMultiplier` on payout,
    `processorStanding.termsMultiplier` on lag, and `recordWelfareReputation` after success.
- **Impact**: a blacklisted or low-standing processor is accepted through two public outlets, and
  the farm can avoid the standing price cut and pickup-lag increase. Conversely, non-processor
  livestock-product sales and every `sell_product` call inflate the processor score, corrupting the
  standing signal and making the `send_to_processing` gate meaningless. This breaks the "every sale
  outlet enforces the same gates" requirement.
- **Fix**: introduce one engine helper (e.g. `resolveProcessorDeliveryTerms(state, processorId)`
  plus `settleProcessorDelivery`) in `src/farmbench/engine/livestock-processing.ts` that returns
  the resolved standing, block result, price multiplier, terms lag and `recordWelfareReputation`
  write; route `send_to_processing`, `sell_product` channel processor and `processor_delivery`
  through it. Change `sell_product`'s reputation write to happen only for the actual processor
  channel and use the one authority. Either add `processor_delivery` to
  `MANAGE_LIVESTOCK_ACTIONS` + description (if it is meant to exist) or remove the unreachable
  branch.
- **Regression**:
  - Positive — with `processor` standing 100, all three outlets settle a +5% payout and lag 13 days;
    with standing 10, all return `BUYER_SUSPENDED` and leave head/ledger unchanged.
  - Negative — a `sell_product` honey auction sale leaves the processor reputation score unchanged;
    a blacklisted processor cannot book a `sell_product` pickup or a `processor_delivery`.

## Medium

### PR-M1 — Catalog per-processor reputation key is never seeded or written; observation advertises it (PR-M1 remains open)

- **Where**: `src/farmbench/engine/reputation.ts#processorReputationKey`,
  `#resolveProcessorReputationKey`, `#recordWelfareReputation`,
  `src/farmbench/engine/observe-views.ts` (`processorStandingKey`),
  `src/farmbench/tools/registry/community.ts#get_reputation`.
- **Evidence**: `processorReputationKey('prairie_processing')` returns
  `'processor:prairie_processing'`, and `markets.json` declares `reputation_key:
  "processor:prairie_processing"`; neither key is in `createReputationState`'s seed list
  (`Object.values(COUNTERPARTY)` only) and no live writer passes a `processorId` to
  `recordProcessorStanding`/`recordWelfareReputation`. `resolveProcessorReputationKey` therefore
  always falls back to the base `processor`. Observation still publishes
  `processorStandingKey: 'processor:prairie_processing'`, and `get_reputation` on that id returns
  `getCounterpartyReputation` with the neutral default 50, not the persisted base score.
- **Impact**: per-processor identity is cosmetic; a provider that trusts the published key sees
  neutral standing and can mis-price its sale. Multi-processor standing is impossible.
- **Fix**: seed `processor:<id>` for every catalog processor in `buildStartingState` (or stop
  advertising per-id keys). Pass the resolved `processorId` into `recordWelfareReputation` and
  `recordProcessorStanding`, and make `get_reputation` resolve the requested key through
  `standingKeyForBuyer`. Remove the validated-but-unused `reputation_key` field or use it.
- **Regression**:
  - Positive — after one welfare-compliant delivery, `get_reputation('processor:prairie_processing')`
    and observation `buyerTerms.processorReputationScore` agree with the base score and move
    together.
  - Negative — an unknown processor id still resolves to the base `processor` (never creates
    `processor:undefined`), and the base key remains the neutral fallback.

### PR-M2 — Processor low-standing alert absent and advertised `enablingTool` does not show standing; queue tool omits standing

- **Where**: `src/farmbench/engine/observe-views.ts` (`buyerTerms`/`buyerStanding` `enablingTool`),
  `src/farmbench/engine/observe-alerts.ts#buildAlerts` (blacklist alert only),
  `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` (no standing in
  its result).
- **Evidence**: `enablingTool` is `get_market_standing`, whose handler returns only
  `marketSalePaths.counterpartyStanding`/`blacklistedBuyers`/`directSales`; it has no reputation
  score/band or multiplier. `buildAlerts` loops over `marketPaths.blacklistedBuyers` only; a
  score-derived `blacklisted` or `watch` band is silent until the next rejected call.
  `get_processor_queue` publishes slots/remainingHead but no standing.
- **Impact**: hidden state / material agent friction: the agent is sent to a tool that cannot
  answer why the price changed or why the next sale may be blocked.
- **Fix**: add a `processorStanding` view to `buildObservation` (score, band, `processorStandingKey`
  resolved, price/terms multipliers, next enabling tool `get_reputation`) and emit a watch/blacklist
  alert from the same resolver. Point `enablingTool` at `get_reputation`. Add the standing fields to
  `get_processor_queue`.
- **Regression**:
  - Positive — with processor standing 10, observation includes a watch/blacklisted alert and
    `enablingTool: 'get_reputation'`; `get_processor_queue` reports score/band.
  - Negative — neutral standing emits no alert and the observation bytes for an untouched farm
    stay unchanged.

### PR-M3 — Standing gain is not volume-scaled: split deliveries farm the trust band

- **Where**: `src/farmbench/engine/reputation.ts#recordWelfareReputation`,
  `#recordSaleReputation`, live call sites in
  `src/farmbench/tools/registry/markets.ts` (send) and
  `src/farmbench/tools/livestock/registry-livestock-sales.ts` (sell_product).
- **Evidence**: `recordWelfareReputation` adds `min(3, 1 + floor((welfare - 50) / 20))` per call
  regardless of `head`; `recordSaleReputation` adds 2 (revenue ≥ 50,000c) or 1 per call regardless
  of size. There is no once-per-day or volume-scaled cap. The base score starts at 50 and clamps at
  100, so 17 one-head welfare-≥90 deliveries reach the cap vs +3 for a single 60-head delivery; tiny
  repeated `sell_product` calls add +1 each.
- **Impact**: the standing that gates price and terms can be manufactured cheaply and arbitrarily
  via transaction splitting; the published economics of `0.95..1.05`/`0.90..1.10` are no longer a
  reliable record of delivery reliability.
- **Fix**: scale the delta by head/revenue (or require a minimum per-delivery head) and make it
  at most one adjustment per counterparty per day; share one helper between the welfare and sale
  paths.
- **Regression**:
  - Positive — ten one-head deliveries produce the same score outcome as one ten-head delivery;
    a score is moved at most once per day.
  - Negative — a zero-head or duplicated same-tick call is a no-op; the base 50 score is unchanged
    for an untouched run.

## Low

### PR-L1 — `recordWelfareReputation` negative branch is unreachable through its only live caller

- **Where**: `src/farmbench/engine/reputation.ts#recordWelfareReputation`;
  `src/farmbench/tools/registry/markets.ts` (`send_to_processing`);
  `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`;
  `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` (50).
- **Evidence**: `send_to_processing` rejects `welfare.score < 50` (`welfare below processor floor`)
  before `recordWelfareReputation`; the negative branch (`welfareScore < 50`) has no other caller.
- **Impact**: no live path can dock processor standing for a below-standard welfare delivery; the
  helper's documented negative consequence is dead (the admission gate has no standing consequence).
- **Fix**: either remove the unreachable branch / document that the gate is the only consequence,
  or record a negative standing event on a refused below-standard delivery through the same
  one-per-day authority.
- **Regression**:
  - Positive — a refused welfare-40 delivery produces the specified rejection and (if enabled) one
    bounded standing dock, not a second dock on retry.
  - Negative — a welfare-50 delivery produces the positive minimum gain, not a dock.

### PR-L2 — Catalog `reputation_key` is dead data; `counterpartyKind` misclassifies per-id keys

- **Where**: `src/farmbench/catalog/markets.ts#parseMarketCatalog`;
  `src/farmbench/engine/reputation.ts#processorReputationKey`;
  `src/farmbench/engine/negotiation.ts#counterpartyKind`.
- **Evidence**: the validator enforces `reputation_key === processor:${id}`, but no runtime reader
  uses it; callers re-derive it in `processorReputationKey`. `counterpartyKind` compares only
  `COUNTERPARTY.processor` and returns `unknown` for `processor:prairie_processing`.
- **Impact**: dead catalog field; a per-id processor key (when PR-M1 is fixed) loses buyer terms.
- **Fix**: consume `reputation_key` from the catalog (or drop the field), and make
  `counterpartyKind` accept the `processor:<id>` prefix.
- **Regression**:
  - Positive — `counterpartyKind('processor:prairie_processing') === 'buyer'`; the key used by
    tools equals the catalog value.
  - Negative — `counterpartyKind('processor:unknown')` stays `unknown` when no catalog match.

### PR-L3 — Second catalog processor (`county_lockup`) is unreachable

- **Where**: `src/farmbench/tools/registry/markets.ts` (`send_to_processing`:
  `catalog.markets.processors?.[0]?.id`), `src/farmbench/tools/livestock/registry-livestock-depth.ts`
  (`deliveryProcessorId`), `src/farmbench/tools/registry/observe-views.ts` (`marketRows().processors?.[0]?.id`).
- **Evidence**: all reader paths select index 0; no tool accepts a processor id.
- **Impact**: only one of two catalog processors can ever be interacted with; `county_lockup` is
  dead catalog data and per-processor capacity/preferences cannot be exercised.
- **Fix**: accept an optional `processorId` in the processor tools (validated against the catalog),
  default to index 0, and key the slot ledger and reputation on it.
- **Regression**:
  - Positive — `send_to_processing` with `processorId: 'county_lockup'` prices, slots and moves the
    matching processor key.
  - Negative — an unknown `processorId` returns `UNKNOWN_PROCESSOR` with no head removed.

## Resolved items (confirmed in current source; not re-reported as open)

- `recordProcessorStanding` has a live writer in `src/farmbench/tools/registry/programs.ts`
  (ecosystem permanence clawback) and `reputationTermsMultiplier` has live callers
  (`engine/elevator.ts`, `engine/credit.ts`, `engine/consultation.ts`,
  `engine/buyer-standing.ts`).
- `send_to_processing` books a dated `receivables` item and `settleDueProcessing` collects it on
  the agreed pickup day (`engine/market-system.ts`).
- `VALUE_ADDED_PENDING_EXPIRY_DAYS` is exposed on the observation alert path
  (`engine/observe-alerts.ts`); `FinishedGoodSaleBlockWithSpoilage` exists in
  `engine/value-added-processing.ts` (both file anchors resolve).
- `recordWelfareReputation` does move the processor score, and a later `send_to_processing` reads
  the updated base score on the normal path.


## Implementation status (2026-01-02)

All findings above were implemented and verified with targeted tests. Regression test file:
`tests/unit/entity-readiness/processor-counterparty.test.ts`.

| Finding | Status | Files changed (src, in shared tree) | Evidence |
|---|---|---|---|
| PR-H1 | IMPLEMENTED | `engine/livestock-processing.ts` (shared `resolveProcessorDeliveryTerms`, `resolveCatalogProcessorId`, `catalogProcessorStandingKey`), `tools/registry/markets.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/livestock/registry-livestock-depth.ts` | `processor-counterparty.test.ts`: blacklisted send_to_processing → `BUYER_SUSPENDED`; county_lockup moves only its key; unknown id → `UNKNOWN_PROCESSOR`; `processor_delivery` refuses blacklisted processor; `processor_delivery` honours `processorId`; non-processor `sell_product` leaves processor standing at 50. `partial-delivery-blacklist.test.ts`: 9 pass (`sell_product` refuses blacklisted processor). |
| PR-M1 | IMPLEMENTED | `engine/scenario.ts` (seeds `processor:<id>`), `tools/registry/community.ts` (`get_reputation` buyer-standing fields by resolved key), `tools/registry/markets.ts` (passes `processorId` to `recordWelfareReputation`) | `processor-counterparty.test.ts`: every catalog processor key seeded at 50 and `get_reputation('processor:prairie_processing')` → `OK` score 50; unknown processor key not created. |
| PR-M2 | IMPLEMENTED | `engine/observe-views.ts` (`processorStanding` with `nextEnablingTool: 'get_reputation'`, `blacklistCause`), `engine/observe-alerts.ts` (watch-band alert), `tools/livestock/registry-livestock-depth.ts` (`get_processor_queue` standing block) | `processor-counterparty.test.ts`: watch-band (score < 30) raises `contract:watch:processor:prairie_processing`; neutral emits none; `get_processor_queue` reports score 50 + `nextEnablingTool: 'get_reputation'`; sales slice `processorStanding.nextEnablingTool === 'get_reputation'`. |
| PR-M3 | IMPLEMENTED | `engine/reputation.ts` (`WELFARE_REPUTATION_HEAD_BASIS = 10`, `MAX_WELFARE_REPUTATION_GAIN_PER_DAY = 3`, `welfareGainUnits` persisted) | `processor-counterparty.test.ts`: ten 1-head deliveries == one 10-head delivery; zero-head and same-day retry are no-ops. |
| PR-L1 | IMPLEMENTED | `engine/reputation.ts` (negative branch once/day), `tools/registry/markets.ts` (`DELIVERY_REJECTED` welfare refusal calls `recordWelfareReputation`) | `processor-counterparty.test.ts`: welfare-40 docks once and retry is a no-op; welfare-50 gains (not a dock). |
| PR-L2 | IMPLEMENTED | `engine/negotiation.ts` (`counterpartyKind` accepts catalog `processor:<id>`), `engine/livestock-processing.ts` (`catalogProcessorStandingKey` consumes `reputation_key`) | `processor-counterparty.test.ts`: `counterpartyKind('processor:prairie_processing') === 'buyer'`; `processor:unknown` stays `unknown`. |
| PR-L3 | IMPLEMENTED | `tools/registry/markets.ts`, `tools/livestock/registry-livestock-depth.ts` (optional `processorId`, validated against catalog) | `processor-counterparty.test.ts`: `send_to_processing` + `processor_delivery` with `processorId: 'county_lockup'` price/slot/move the county key; unknown id → `UNKNOWN_PROCESSOR` with no head removed. |

### Commands run (2026-01-02)

- `bun test tests/unit/entity-readiness/processor-counterparty.test.ts` → **18 pass, 0 fail** (38 expects).
- `bun test tests/unit/partial-delivery-blacklist.test.ts --timeout 30000` → **9 pass, 0 fail** (the default 5000 ms timeout is too tight for this file on the shared box; no logic failure).
- `bun prompt_results/entity-readiness/workers/processor/probe-processor.ts` → seeded keys `[processor, processor:prairie_processing, processor:county_lockup]`; county delivery → `OK`, `processor:county_lockup`, score 52; unknown → `UNKNOWN_PROCESSOR`; blacklisted prairie → `BUYER_SUSPENDED` while county stays `OK`.
- Ad-hoc probe: `manage_livestock action=processor_delivery` → blacklisted `BUYER_SUSPENDED`; county `OK`; observation at score 8 emits `contract:band_blacklist:processor:prairie_processing` with `processing.processorStanding.{score:8, band:'blacklisted', nextEnablingTool:'get_reputation'}`.

No finding remains open. No guards, thresholds or tests were weakened.
