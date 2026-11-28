# Verification — Canning processing line

## Method

Source-first re-audit of the current checkout on 2026-11-28. Design intent read from `lat.md/` non-test Markdown (notably `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`) plus root `README.md` and `CHANGELOG.md`. No `plans/`, `deferred/`, `bun test`, full check chain or live model provider. Direct reads of current source were used to form findings before consulting the dated predecessor pack.

## Persona / evidence basis

Seed `3` (recorded for documentation only), `standard` ruleset, canonical opening scenario, 365-day horizon. **No dispatcher probe was authorized**, so every claim below is `source-verified` or `historical`; there are no `runtime-probed` claims. `committed-artifact` applies to the dated predecessor pack and `lat.md` text, which do not prove today's runtime.

## Files and symbols read (current source)

- `src/farmbench/engine/value-added-processing.ts` — `PROCESSING_LINES` (44-185), `finishedGoodPriceCentsPerKg` (195-203), `MAX_PROCESSING_LINES` (277), `MAX_PROCESSING_BATCHES` (280), `SHELF_LIFE_SPOILAGE_SHARE` (283), `finishedGoodSaleGate` (417-451), `buildProcessingLine` (502-575), `processValueAddedBatch` (578-808), `advanceProcessingNight` (818-890).
- `src/farmbench/tools/registry/value-added-processing.ts` — three tool entries (18-133), including status `profiles` and register-price revenue estimate.
- `src/farmbench/tools/registry/market-channels.ts` (price/gate/spoilage/ignored-args, 384-698), `tools/registry/markets.ts` (`sellFinishedGoodLot`, 115-180; finished-good branch, 660-699), `engine/market-system.ts:1129` lien-by-lot-id.
- `src/farmbench/engine/postharvest.ts` — `POSTHARVEST_LINES` (36-95), `POSTHARVEST_PROCESSING_WINDOW_DAYS` (136), `processHarvestLot` (397).
- `src/farmbench/engine/observe-alerts.ts:1419-1445`, `engine/observe.ts:2755`, `engine/labor-system.ts:691`, `engine/scoring.ts#computeNav`, `engine/tick.ts#runTick`, `engine/state/invariants.ts#assertStateInvariants`, `tools/registry.ts#availableToolsForState` (714-730).
- `lat.md/crop-operations.md:72-77` (value-added design), `lat.md/precision-agronomy.md` (comparison only).

## Caller / authority searches (source-verified)

| Symbol | Production callers found |
|---|---|
| `buildProcessingLine` | `registry/value-added-processing.ts:34` |
| `processValueAddedBatch` | `registry/value-added-processing.ts:54` |
| `advanceProcessingNight` | `engine/labor-system.ts:691` |
| `finishedGoodPriceCentsPerKg` | `registry/value-added-processing.ts:109`, `market-channels.ts:384`, `markets.ts:125,669` |
| `finishedGoodSaleGate` | `market-channels.ts:675`, `markets.ts:171`, `market-system.ts:1180` |
| `valueAddedObservation` | `engine/observe.ts:2755` |

Duplicate tool names are rejected at `TOOL_REGISTRY` construction (`registry.ts:637-642`); `providerVisibleTools()` filters placeholders; `exportToolSchemas()` mirrors the generated schemas. No duplicate registration or shadow entry was found for this line.

## Exact profile check (source-verified)

3,200,000¢ / 240 kg/day / 0.9 yield / 365 days / 1,200¢/kg / `preserved` grade — all match the prompt's published profile exactly. Input family: produce + 9 crop aliases. `MAX_PROCESSING_LINES = 6` bounds records.

## Source-derived arithmetic / impossibilities

1. Capital 3,200,000¢ is debited once per build (`ALREADY_INSTALLED` precedes the post), so a repeat build cannot mint a second NAV structure.
2. Output kilograms are `max(1, round(consumedKg × 0.9))`; caller quantity/price keys are ignored by the tool handler.
3. Output value = consumed raw lot value + posted labour/energy cost; the register price never enters NAV at booking time.
4. Shelf life: 365-day life vs 365-day horizon: a day-d batch expires on absolute day producedYear*365 + d + 365 > producedYear*365 + 365, so in-season spoilage is impossible (VF4).
5. Register revenue in status = 1,200¢/kg × quantity — an estimate only (VF1).

## What could not be verified

No runtime dispatcher probe, no fixed-seed 365-day replay, no `bun test` and no live provider were run. Therefore: realised sale price, whether capital payback is achievable, invariant survival across a real tick/year boundary, and second-season replay are **not** `runtime-probed`. Economic viability is reported separately and is explicitly **not demonstrated**.

## Evidence-class inventory

- `source-verified`: all profile, gate, handler, ledger, NAV and observation claims above (direct current-source reads).
- `committed-artifact`: dated predecessor `findings-and-fixes.md` and `lat.md` design text — context only.
- `runtime-probed`: none.
- `historical`: CF1–CF5 predecessor claims (all resolved in current source; see `findings-and-fixes.md`).

No file outside this folder was modified by this re-audit.
