# Stage 1 — Orientation

Audit date 2026-12-28. Evidence classes: `source-verified` (no `runtime-probed`).

## Scope

`get_herd_status`, `get_processor_queue`, `manage_markets action=weight` (plus `enable`,
`calendar`, `bid`), care-due observations, and processing-slot notices.

## Classification

**Partially functional** (source-verified). The read surfaces are registered, provider-visible and
reach the real engine readers. Two capability frictions: `manage_markets action=weight` refuses an
unweighed swine herd while `get_herd_status` reports a synthetic estimated weight; and the
"next action" payload for `manage_livestock action=sell` omits the required `head` argument.

## Evidence matrix

Evidence-matrix context — seed: none (static; proposed `--seed 1`), ruleset `realism_v1`,
livestock detail `individual`, opening `standard`, horizon 365 days.
Evidence class for every row: `source-verified`.

| Gate | Public surface + exact schema | Registration / availability | Handler | Engine read | Night caller | Persisted/invariants | Observation/alert | Ledger/NAV | Source symbols |
|---|---|---|---|---|---|---|---|---|---|
| Herd read | `get_herd_status` provider schema: `herd_id`, `detail` (enum herd/cohort/individual), `cursor` (>=0), `limit` (1..25), `dry_run` | `foundationToolEntries` maps `PLACEHOLDER_TOOLS` order 130; phase `*`; no `available`/prerequisite (visible always, returns `[]` with no herds) | `invokeE2('get_herd_status')` → `herdStatus()` | pure reads: `reserveQualityReport`, `assessBunkSpace`, `herdWelfare`, `checkLivestockSaleAllowed`, `disposalCompoundingPreview`, `herdRationStatus`, `neighbourIntroductionMultiplier` | none (read) | no mutation; `assertStateInvariants` still runs at phase boundary | whole-herd fields: health, conditionScore, feedQuality, waterQuality, reserves, cover, bunk, colostrum, minerals, withdrawal, standstill, disposal preview, processor pickup risk, alerts | none | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `#herdStatus`; `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`; `src/farmbench/engine/livestock-ration.ts#assessBunkSpace` |
| Processor queue | `get_processor_queue` provider schema: `days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`, `dry_run` | `marketsToolEntries` order 74.1; domain markets; phase `*`; `readOnly: true` | `manageProcessorQueue(state, args)` | `processorDeliverySlots` (7-day default horizon) | none (read) | `processorSlotLedgerKey` used on settlement path | accepts/queues slots, capacity, deferredHead, overflow | none | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `#manageProcessorQueue`; `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` |
| Market rhythm | `manage_markets` provider schema: 54 keys incl. `action`/`verb`, `crop`/`crop_id`, `lot_id`, `species`, `speciesId`, `weightKg`, `weight_kg`, `herd_id` | `marketRhythmToolEntries` order 114.0; domain markets; phase `M/A/E`; exposes only `enable`, `calendar`, `bid`, `weight`; default branch returns `VALIDATION_ERROR` | switch on `action`/`verb` | `enableMarketRhythm`, `marketRhythmStatus`, `MARKET_REPORTS`, `cashBidCents`, `marketCrop`, `spotQuoteForLot`, `weightClassAdvice`, `cullQuoteForHerd` | none | no mutation except `enable` (writes market rhythm flag) | weight action returns weight class, advice, cull quote, outlet list; `species` accepts cattle/hog/swine/pig | none | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` |
| Care due | `get_herd_status` | as above | `herdStatus` | `careStatus` via `livestock#Herds` publication — care ages, `neglected`, health penalty per day | Night care status settler | care ledger persisted on herd | care-due reasons and overdue alerts | none | `src/farmbench/engine/care.ts#careStatus` |
| Processing slot notice | `get_processor_queue` / `get_herd_status` `processorPickupDue` | as above | as above | `processorDeliverySlots` and pickup risk helper | Night pickup settlement (`settleDueProcessing`) | scheduled pickup rows | `processorPickupDue`, `processorPickupRisk`, `processorPickupMissProbability` | receivable booked on sale; Night collection | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`; `src/farmbench/engine/market-system.ts#settleDueProcessing` |

## Trace detail

- `get_herd_status` is registered through the "placeholder" table in
  `src/farmbench/tools/registry/foundation.ts` (order 130). Despite the name it is not marked
  `placeholder: true`, so it is provider-visible. `get_herd_status` has no prerequisite gate, and
  returns every matching herd when `herd_id` is omitted; `detail` paginates cohort/individual rows
  (limit capped at 25).
- `get_processor_queue` is a read-only markets tool (order 74.1). It delegates to
  `manageProcessorQueue`, which calls `processorDeliverySlots` over the next 7 days and reports
  accepted/queued slots, `capacityUsed`, `dailyCapacity`, `deferredHead` and `overflow`.
  This is the same authority `send_to_processing` uses for its slot check.
- `manage_markets` is the market-rhythm surface, not a generic market command. The four action
  branches are real (`enable`, `calendar`, `bid`, `weight`); `bid` is crop/lot oriented, while
  `weight` is the live-animal read that supports `swine` / `hog` / `pig`.
- `manage_markets action=weight` refuses a swine herd with no persisted `avgWeightKg`
  (`weightKg is required when no herd is selected` is only for species-only; the herd-bound path
  returns `VALIDATION_ERROR` "persisted average live weight is unavailable"). `get_herd_status`
  simultaneously reports `avgWeightKg` from `DEFAULT_CULL_WEIGHT_KG` (100 kg for swine) with
  `weightEstimated: true`. This is a real observation/advice inconsistency (see F-04).
- `manage_markets action=weight`'s `recommendation.outlets` includes a
  `manage_livestock { action: 'sell', herdId }` suggestion with no `head` argument; that call
  reaches `sellLivestock` with `head = 0` and returns `VALIDATION_ERROR` (see F-05).

## Not verified

No fixed-seed dispatcher call was made for this stage, so no claim is made that these read paths
execute end-to-end at runtime.

