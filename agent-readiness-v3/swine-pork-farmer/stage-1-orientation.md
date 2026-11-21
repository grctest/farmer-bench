# Stage 1 — Orientation

## Intended behavior

The agent should be able to see its pigs, their weight/growth, market weight classes, care-due work, and processing-slot availability before acting. `lat.md/livestock.md#Herds` says `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons from `src/farmbench/engine/care.ts#careStatus`. `lat.md/events-markets#Market report rhythm` says `weightClassAdvice` covers live-animal weight classes and `cashBidCents` gives a noisy daily bid, exposed through `manage_markets`. `lat.md/tool-catalog#Field and animals` and `lat.md/tools#Observation` describe the observation surface. `lat.md/agent-readiness` notes the `readiness` and `pendingInputs` views.

## What works now

- `get_herd_status` is a registered tool (`src/farmbench/tools/registry/foundation.ts:64`) and returns real herd state: herdId, speciesId, head, healthPct, conditionScore, feed/water quality, premisesId, colostrum status, etc. Seed-1 probe returned the opening layer herd and the bought swine herd (H-002) after purchase.
- `HerdObservation` now projects `avgWeightKg` (`src/farmbench/engine/observe.ts:197`, built at `:699-701`) alongside feedReserveKg, healthPct, waterReserveL, productUnits, lactationDay, breeding and calvingDue. A seed-1 probe tracked pig `avgWeightKg` from 7 kg to 132 kg via `get_herd_status`.
- The opportunity catalog includes a generic `herd` lever ("Feed, water and sell herd products") and a `livestock_processing` lever ("a market-ready herd and a processor slot") (`src/farmbench/engine/profit-opportunities.ts:114-117, 132-135`), published through `buildObservation` (`observe.ts`), so a text-only agent gets actionable hints.
- `get_processor_queue` is a registered read-only tool (`src/farmbench/tools/registry/markets.ts:1649-1657`) backed by `manageProcessorQueue`; a seed-1 probe returned accepted entries, `dailyCapacityHead: 500`, `usedToday: 0`, `remainingToday: 500`.
- Care-due and deadline data flow through `buildObservation` per `lat.md/tools#Observation`.

## What is broken or missing now

- **SP-16 (Low, STILL OPEN): `get_market_status` does not exist.** The prompt names it at `prompts/13-swine-pork-farmer.md:24`, but a seed-1 `listTools()` check returned `get_market_status: false`, as is `get_farm_status`. Weight-class advice is actually available via `manage_markets` (`src/farmbench/tools/registry/market-rhythm.ts:24`, `weightClassAdvice` at `src/farmbench/engine/market-rhythm.ts:150-154`), and NAV via `snapshot(run)`. This is a discoverability failure, not missing functionality.
- **SP-8 (Medium, PARTIAL): the pig decision view is still incomplete.** `HerdObservation` has no `stage`, `readyForMarket`, or processor-slot fields; the `livestock_processing` lever's `tool` is `manage_livestock` rather than the actual `send_to_processing`. `cohortHealthReport` already computes `readyForMarket`, `stage`, `dailyMortalityRate` and days-to-target (`src/farmbench/engine/livestock-health.ts:228-261`) — it is simply not projected into the observation.
- **SP-19 (Low, NEW): the opening herd has zero water reserve.** A seed-1 probe that ordered feed first and watered on day 3 saw the bought herd fall from 40 to 22 head before any feed arrived; the opening pigs start at `waterReserveL: 0` and shortage mortality applies from the first night. `get_herd_status` exposes `waterQuality` but the day-1 urgency is easy to miss.

## Exact fixes

1. Register a `get_market_status` alias (or correct the prompt) pointing at `weightClassAdvice` + `cashBidCents` + `marketPrice`; add to `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`.
2. In `src/farmbench/engine/observe.ts` herd projection (`:685-724`), add `stage`, `readyForMarket`, and `processorSlots` from `cohortHealthReport` (`livestock-health.ts#cohortHealthReport`) and `manageProcessorQueue`; change the `livestock_processing` lever tool to `send_to_processing` in `profit-opportunities.ts:132-135`.
3. Surface a day-1 `water` care-due alert in `buildObservation` for herds with `waterReserveL === 0` so the opening mortality trap is explicit, or seed a small starting water reserve in `scenario.ts#buildStartingState`.
