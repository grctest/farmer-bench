# 02 — Source table: does `PUBLISHED_ADVICE_SOURCES` carry real accuracy, bias and lag?

**Requirement:** the published source table must carry real accuracy, bias and lag values that drive a live signal.

## What works (source-verified + runtime-probed)

`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` is a closed 8-row table. Seed 1 publishes it unchanged through both `get_advice` and `get_observation.info.adviceSources`:

| id | kind | accuracy | bias | costCents | lagDays | ownerHours | sellsRecommendation |
|---|---|---|---|---|---|---|---|
| `neighbour_coffee` | neighbour | 0.55 | 0.08 | 0 | 1 | 0.25 | false |
| `extension_bulletin` | extension | 0.78 | 0.02 | 0 | 3 | 0.25 | false |
| `crop_consultant` | agronomist | 0.86 | 0.12 | 15000 | 1 | 1 | true |
| `herd_veterinarian` | veterinarian | 0.9 | 0.04 | 25000 | 1 | 1.5 | false |
| `farm_lender` | lender | 0.72 | 0.15 | 0 | 2 | 0.5 | false |
| `equipment_dealer` | dealer | 0.65 | 0.2 | 0 | 0 | 0.25 | true |
| `market_analyst` | analyst | 0.6 | 0.1 | 50000 | 1 | 0.25 | false |
| `paid_weather_service` | weather_service | 0.82 | 0.01 | 2000 | 0 | 0 | false |

Evidence: `probes/probe-orientation.seed1.out` (`GET_ADVICE_GUIDE.sources`); `probes/probe-rumour-and-delivery.seed1.out` (`AFTER_BUY_OBSERVATION.adviceSourceSample`).

The rows are not decorative:

- `adviceSource(sourceId)` resolves the row and throws on unknown ids; `get_advice` catches it and returns `NOT_FOUND` with the available id list (`probes/probe-orientation.seed1.out` `UNKNOWN_SOURCE`).
- `source.accuracy`, `source.bias`, `source.sellsRecommendation` feed `adviceObservation` (spread = `1 - accuracy`, value pulled by `bias`).
- `source.lagDays` feeds `advisedLagDays` and `makePendingAdviceRequest` → `dueAt`; on seed 1 the analyst `lagDays: 1` gave `dueAt: {yearIndex: 0, day: 2}` from a day-1 request (`probes/probe-orientation.seed1.out` `GET_ADVICE_PRICE_READ`).
- `source.ownerHours` and `source.costCents` are charged in `get_advice` (subject to subscription waivers), and `adviceOwnerHoursToday` guards the 16-hour operator cap.
- `adviceBiasScore` and `adviceQualityMultiplier` are live callers through `observe.ts#buildObservation` (`biasScore`, `qualityMultiplier`) and `info-advice.ts` (`fidelityMultiplier`). `adviceConflictDiscount` is a live callee of `adviceQualityMultiplier`.

## What is broken or missing

### `rumourTruthRate` is a dead deprecated alias (Info)

`lat.md/information-programs.md` still says `rumourTruthRate` "sets truth frequency". In the current tree:

- `src/farmbench/engine/info-network.ts#rumourTruthRate` is `@deprecated` and points at `clampRumourDraw`.
- It has **zero live callers** outside its own declaration and the public barrel/manifest (`api-manifest.json`).

The live truth-rate authority is `RUMOUR_RELIABILITY` / `rumourReliability`. Fix in `findings-and-fixes.md` F5 (documentation/alias cleanup).

## Live-caller chain

`PUBLISHED_ADVICE_SOURCES` → `adviceSource` → `adviceObservation` / `get_advice` / `adviceQualityMultiplier` → `get_observation.info.adviceSources` (when `infoNetwork` exists) and `quote.ts` (equipment recommendation fidelity). `adviceBiasScore` → `adviceQualityMultiplier` and `observe.ts`. `adviceConflictDiscount` → `adviceQualityMultiplier`. `adviceQualityMultiplier` → `get_advice` (fidelity multiplier) and `observe.ts`.

## Verdict for this stage

**Works.** The table carries real accuracy, bias, cost, lag and conflict values, and every field has a live consumer.
