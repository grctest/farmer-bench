# Stage 3 — Recommendation authority

`authoritativeCreditedNRecommendation` consumes the same credit, never a
separate invented value.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Authority | `authoritativeCreditedNRecommendation` wraps `cornNitrogenRecommendation` | source-verified `src/farmbench/engine/nutrient-recommendations.ts:462-482`, `:581` |
| Credit input | `soilNitrateLbNPerAcre` is netted from the MRTN band | source-verified `nutrient-recommendations.ts:629-635`, `:649-666` |
| Advice readout | `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)` → `creditedKgHa` | source-verified `src/farmbench/tools/registry/observe.ts:764-773`, `:787-796` |
| Order path | `soilTestNitrateCredit(test, clock, false)` then `nitrateCreditDecay(measuredLbAc, ageDays, halfLifeDays)` | source-verified `src/farmbench/tools/registry-work-orders.ts:1449-1464`, `:1484-1492` |
| Decay | `initial * 0.5**(days/halfLife)` | source-verified `src/farmbench/engine/nutrient-timing.ts:129` |
| Half life | 30 days during growth | source-verified `soil-test.ts:29`, `:514-517` |

## Trace

The recommendation is built from one measured nitrate source but two
freshness treatments:

- **Advice readout** (`observe.ts:767`) uses `creditedKgHa`, whose freshness is
  `1` whenever there is no standing crop (`soil-test.ts:515-517`).
- **Fertiliser order** (`registry-work-orders.ts:1449-1464`) uses
  `measuredKgHa` and *always* applies exponential decay by age.

For a test sampled months ago on a bare field, the readout shows full credit
while the order path decays it (and vice versa for the exact half-life the
two functions use, though both are 30 days). Settlement (`stage 2`) uses the
readout's stand-gated freshness. So the same measured nitrogen gets three
different effective values depending on the consumer.

## Gates

- Exposed: **pass** (`get_field_status`/advice and the N order builder are provider-visible).
- Executed: **pass** (both consumers run).
- Effective: **partial / fail** see F2 (freshness authority is split).
- No inflation by caller: **pass** (`cornNitrogenRecommendation` rejects
  non-finite/negative credits at `nutrient-recommendations.ts:606-613`).
