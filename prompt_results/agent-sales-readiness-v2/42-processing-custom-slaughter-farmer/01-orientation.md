# Stage 1 — Orientation

**Question:** do observation and livestock reads expose processor slots, queue depth and dressed-value terms before the agent commits an animal?

**Short answer:** partly. Processor *standing* is observable, the next pickup's weather risk is observable, and a slot plan is readable through `get_processor_queue`. Processor *slots*, *queue depth* and *dressed-value terms* are not in the main observation, and there is no pre-sale processor payout/grade quote at all.

## What an agent can see at the opening

| Read | Where | What it publishes |
|---|---|---|
| `get_observation` → `sales.buyerTerms` | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`observe-views.ts:2015-2035`) | `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding`, `enablingTool: 'get_market_standing'` |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts` (`foundation.ts:331-371`) | `processorPickupRisk` (`low`/`medium`/`high`) for the next scheduled `processing` item of that species, from scheduled state + seeded weather; `pickupMisses` (`foundation.ts:589`) |
| `get_processor_queue` | `src/farmbench/tools/registry/markets.ts:2083-2095` → `manageProcessorQueue` (`registry-livestock-depth.ts:98-138`) | A hypothetical 7-day slot plan over every herd, plus `dailyCapacityHead`, `usedToday`, `remainingToday` |
| `manage_livestock action=processor_queue` | `registry-livestock.ts:300` | Same function as `get_processor_queue` |
| `get_cull_quote` | `src/farmbench/tools/registry/quotes.ts:424-482` | Live cull price per head; `enablingTool: 'cull_livestock'` |
| `get_calf_quote` | `quotes.ts:484+` | Calf grade and per-head quote |
| `get_auction_quote` | `quotes.ts:532+` | Pre-listing auction estimate |

The herd detail projection (`src/farmbench/engine/observe-views.ts#herdDetailView`, `observe-views.ts:4042-4079`) carries health, feed, welfare band, withdrawal, housing capacity and similar fields, but nothing about processor readiness, dressed value or expected carcass grade.

## What is missing

1. **No processor slots/queue in the main observation.** `buildObservation` never mentions the processor except through the buyer-terms slice above. The `Observation` type has no processor-slot or delivery-queue field. An agent must know to call `get_processor_queue` (or the hidden `manage_livestock action=processor_queue`).
2. **No dressed-value terms before the sale.** The only place the agent sees dressing share, carcass grade, grade multiplier or payout basis is the *result* of `send_to_processing` (`markets.ts:1954-2015`). `get_cull_quote` is a cull-price read that names `cull_livestock` as its enabling tool, not the processor. There is no processor quote tool anywhere in `src/farmbench/tools`.
3. **`pickupMisses` on the herd is a read with no writer.** `foundation.ts:589` publishes it, `src/farmbench/engine/state/herd-state.ts:185` declares it and `invariants-sensing-marketing-water.ts:555-559` validates it, but the Night pickup pass only keeps a local counter (`livestock.ts:684,721,776-783`). The field is therefore always `null`.
4. **The pickup lifecycle guide points elsewhere.** `src/farmbench/tools/livestock/lifecycle-verbs.ts:75-84` maps the `pickup` verb to `sell_product` with `scheduledItemKind: 'processing'`; `send_to_processing` is not named.

## Evidence basis

- **source-verified:** observation projections, herd detail, lifecycle verb table, quote tools.
- **runtime-probed:** in a `--seed 1` dispatcher session, `get_processor_queue` returned `accepted: [H-001 60 head @ day 1]`, `dailyCapacity: 60`, `capacityUsed: 60`, `usedToday: 0`, `remainingToday: 60`.

## Verdict

**Partially exposed.** The agent can discover buyer standing and pickup weather risk, but slots, actual queue depth and dressed-value terms are either only behind a read tool it must already know about, or disclosed only after the animal is gone.
