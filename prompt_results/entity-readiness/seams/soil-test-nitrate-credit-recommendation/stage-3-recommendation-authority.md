# Stage 3 — Recommendation authority

**Gate under test.** `authoritativeCreditedNRecommendation` consumes the
same credit, never a separate invented value.

**Result: Partially functional (source-verified).**

- Exposed — yes: `get_corn_mrtn_n_rate_band` is registered
  (`observe.ts:761`) and `fertilise_field` returns the credited
  recommendation for corn.
- Reachable — yes: the read accepts `field_id` and resolves the latest
  available test.
- Executed — n/a: the read is advisory; the fertiliser order echoes the
  recommendation and a `corn_underfed` warning.
- Effective — **no**: the two consumers of the same test compute the
  freshness factor with two different rules (STN-02).
- Observable — yes: `nitrateCredit`, `creditedRecommendation`,
  `creditKinds` and `adjustmentsApplied` are returned.

## Evidence matrix

| Check | Evidence class | Source |
|---|---|---|
| Advice credit uses `soilTestNitrateCredit(latest, clock, field.cropStand !== undefined)` | source-verified | `src/farmbench/tools/registry/observe.ts:839-848` |
| Advice feeds that credit into `authoritativeCreditedNRecommendation` | source-verified | `observe.ts:860-868` |
| Order builder calls `soilTestNitrateCredit(latest, clock, false)` then always decays | source-verified | `src/farmbench/tools/registry-work-orders.ts:1667-1681` |
| Order builder feeds the decayed value into the same authority | source-verified | `registry-work-orders.ts:1701-1710` |
| `nitrateCreditDecay` uses the same 30-day half-life | source-verified | `src/farmbench/engine/nutrient-timing.ts:129-144` |
| Credit subtraction is floored at zero (no inflation) | source-verified | `src/farmbench/engine/nutrient-recommendations.ts:579-670` (`cornNitrogenRecommendation`), `:463-484` (`authoritativeCreditedNRecommendation`) |
| Same authority used by both consumers | source-verified | `nutrient-recommendations.ts:463` (6 occurrences in `src/`: 2 callers + declaration + type reference) |
| Settlement uses the `cropStand !== undefined` predicate | source-verified | `src/farmbench/engine/soil-test.ts:551-556` |
| `soil_test` result read uses the same predicate | source-verified | `field-work.ts:1308-1315`; `observe.ts:1023-1028` |

## Divergence table (STN-02)

| Consumer | Freshness on bare ground | Freshness with a standing crop |
|---|---|---|
| `get_corn_mrtn_n_rate_band` (`observe.ts:839`) | `1` (no decay for any age) | `0.5 ** (age / 30)` |
| `settleSoilTestNitrateCredits` (`soil-test.ts:551`) | `1` | `0.5 ** (age / 30)` |
| `createFertilizerWorkOrder` (`registry-work-orders.ts:1667-1681`) | `0.5 ** (age / 30)` | `0.5 ** (age / 30)` |
| `soil_test` response credit (`field-work.ts:1308`) | `1` | `0.5 ** (age / 30)` |

On bare ground — the pre-plant window in which the N rate is chosen — the
advice reports an undecayed credit and the order warns with a decayed
credit from the same record.

## End-to-end trace

| Leg | Detail |
|---|---|
| Public tool | `get_corn_mrtn_n_rate_band` (`observe.ts:761`, order 18, domain `observe`); `fertilise_field` (`field-work.ts:598`, order 16) |
| Handler | `observeToolEntries` → `get_corn_mrtn_n_rate_band` invoke (`observe.ts:778`); `createFertilizerWorkOrder` (`registry-work-orders.ts:1407`) |
| Mutation | none (read-only advice). The order only adds `cornWarnings` / `creditedNRecommendation` |
| Night caller | none |
| Observation | `nitrateCredit` (`measuredKgHa`, `freshnessFactor`, `creditedKgHa`, `ageDays`, `halfLifeDays`, `lbPerAcre`, `activeGrowingConditions`), `creditedRecommendation`, `creditKinds`, `adjustmentsApplied` |
| Ledger effect | none |
| Exact source symbols | `authoritativeCreditedNRecommendation` (`nutrient-recommendations.ts:463`), `cornNitrogenRecommendation` (`:579`), `soilTestNitrateCredit` (`soil-test.ts:490`), `nitrateCreditDecay` (`nutrient-timing.ts:129`) |
| Evidence class | source-verified (all rows) |

## Notes

- `authoritativeCreditedNRecommendation` itself is a thin wrapper around
  `cornNitrogenRecommendation`; it does not inflate the credit and floors
  the recommended rate at zero. The defect is upstream: the two callers
  hand it different credit values for the same test.
- The recommended rate is advisory: `createFertilizerWorkOrder` keeps the
  caller/prescription rate and only emits a `corn_underfed` warning when the
  requested rate is below the credited rate (stage 4).

## Findings surfaced in this stage

- STN-02 (High) — one test yields two different freshness-weighted credits.
