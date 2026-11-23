# Stage 1 — Orientation

Before committing a honey lot the agent needs to see honey grade, buyer standing, channel capacity and sale terms before it acts. **Partly works.** `buildObservation` publishes a colony-level apiary slice containing the buyer standing *band*, and a dedicated `get_apiary_quality` tool adds grade, standing score and chain-of-custody state. Neither surface exposes grade-to-price terms, the capacity ceiling, or the premium, so a native tool-caller can see *which* band it is in but not what that band will do to a sale.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, mapping at `:749-763`) emits an `apiary` slice only when colonies exist (`:507-508,1249`), with `colonyId`, `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`, `feedEtaTicks`, `withdrawalActive`, `buyerStanding` band, `placement` and `inBloom` (`ApiaryObservation` at `:212-225`). It is exposed through the observe tool group (`src/farmbench/tools/registry/observe.ts#observeToolEntries`). [[lat.md/tools#Observations]]
- `apiaryAlerts(state)` is merged into the observation alert set (`observe.ts:959`), giving actionable hive-health messages (mite load, queenless, feed ETA, health) from `src/farmbench/engine/bees.ts#apiaryAlerts:513-579`. [[lat.md/livestock#Apiary]]
- A public read tool exists for apiary quality: `get_apiary_quality` is registered via `foundationToolEntries` (`src/farmbench/tools/registry/foundation.ts:93-100,604-616`, included in `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:185`) and returns honey grade, moisture, purity, standing score/band, extraction labour and chain audit (`:381-424,574-580`). It is not flagged `placeholder`, so it is provider-visible (`registry.ts:531,541-545`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- Its fallback schema exposes `colonyId` (`src/farmbench/tools/input-schema-fallbacks.json` → `tools.get_apiary_quality`), so an agent can scope the read to one colony. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No grade in observation.** `ApiaryObservation` (`observe.ts:212-225`) has no `honeyGrade`, no `honeyGradeMultiplier` and no lot grade, even though grade is stored on both the colony and the lot by `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:206,265`). The grade is observable only through `get_apiary_quality`, a separate tool the agent must know to call.
- **No capacity or sale terms.** Neither `buildObservation` nor `get_apiary_quality` exposes `channelCapacityLb`, `saleableLb`, catalog `base_price`, or the band price multiplier. The capacity numbers live as a local expression inside the sale handler (`registry-livestock-sales.ts:480-486`: preferred 2000 / reliable 500 / watch 100 lb). An agent cannot size a lot before selling; it learns the cap only by triggering `BUYER_CHANNEL_CAP` (`:499-511`). [[lat.md/marketing-channels#Direct channels]]
- **The premium is invisible by construction.** `get_apiary_quality` reconstructs standing as `{ score: prior.score, band: prior.band }` when persisted state exists (`foundation.ts:395-405`), so the computed `premiumPct` is not even returned; see [stage 4](stage-4-premium-field.md).
- **No enabling-tool alerts for the sale.** The ~30 alert sources folded into `buildObservation` (`observe.ts:930-970`) include `apiaryAlerts`, but `apiaryAlerts` (`bees.ts:513-579`) emits nothing about sellable honey, standing tier, expiry of a graded lot, or a capacity-bound sale. The agent has no `get_sale_terms` hint pointing at `sell_product`. [[lat.md/agent-readiness#V3 scenario sweep (current implemented state)]] (opportunity slice does not rotate to all domains)

## How to fix

1. Add `honeyGrade`, `honeyGradeMultiplier`, `channelCapacityLb` and `saleableLb` to `ApiaryObservation` (`observe.ts:212-225,749-763`), sourced from the same buyer-band helper the sale uses rather than a second literal.
2. Reuse a single `buyerTerms(state)` helper in `get_apiary_quality` (`foundation.ts:381-424`) and the sale handler (`registry-livestock-sales.ts:466-486`) so the displayed cap, premium and price multiplier match settlement; include `premiumPct` in the read payload.
3. Add an `apiarySaleAlerts()` source to `buildObservation` with `enablingTool: 'sell_product'` that fires when graded inventory exists and either exceeds the band cap or sits in a `watch`/`suspended` band.

## Evidence

Source-verified callers across `src/` and `tests/`: `observe.ts:212-225,507-508,749-763,930-970,1249`; `bees.ts#apiaryAlerts:513-579`; `foundation.ts:93-100,381-424,574-580,604-616`; `registry.ts:185,531,541-545`; `registry-apiary-harvest.ts:160-181,206-209,257-266`; `registry-livestock-sales.ts:466-511`; `input-schema-fallbacks.json tools.get_apiary_quality`. The single fixed-seed `--seed 1` scripted-driver probe aborted before producing an observation (`Canonical JSON does not allow values of type undefined`), so no live observation snapshot could be captured; probe limitation recorded as F-10.
