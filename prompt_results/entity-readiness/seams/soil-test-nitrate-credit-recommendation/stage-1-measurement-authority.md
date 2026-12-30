# Stage 1 — Measurement authority

**Gate under test.** The composite result comes from state and
`soilTestNitrateCredit` weights freshness, not a caller-declared nitrate
value.

**Result: Partially functional (source-verified).**

- Exposed — partial: the test request is provider-visible with a closed
  schema and no nitrate field, but the documented result-read filter
  (`get_soil_report` `fieldId`/`field_id`) is dropped by the generated read
  schema (STN-06).
- Reachable — yes: an opening field (`F-001`), cash and a seeded 1–3
  business-day turnaround exist.
- Executed — yes: one state-bound `SoilTestRecord` is written per request
  with composite analytes measured from `field.soil`.
- Effective — yes: `soilTestNitrateCredit` converts the mean composite
  nitrate to kg/ha and applies the 30-day half-life under active growth.
- Observable — yes: `get_soil_report` and `get_corn_mrtn_n_rate_band` both
  publish the credit.
- Settled and durable — yes: the record persists on `field.soilTests` and
  is settled by the Night pass (stage 2).
- Repeatable and economical — n/a for this stage (covered in stage 2/4).

## Evidence matrix

| Check | Evidence class | Source |
|---|---|---|
| `soil_test` schema is closed and has no nitrate input | source-verified | `src/farmbench/tools/registry/field-work.ts:1072-1110` (`schemaWithExtraArgs` + handler) |
| Composite analytes are measured from `field.soil` pools, not caller args | source-verified | `src/farmbench/engine/soil-test.ts:355` (`createSoilTestRecord`), `:783` (`measureComposite`) |
| ppm → kg/ha uses sample depth and bulk density | source-verified | `src/farmbench/engine/soil.ts:831` (`soilTestPpmToKgHa`) |
| Sampling conditions are derived from state; caller copy is only echoed | source-verified | `src/farmbench/tools/registry/field-work-advisory.ts:297` (`soilTestSamplingConditions`); `field-work.ts:1190` |
| Invalidated nitrate fails closed (`null` credit) | source-verified | `src/farmbench/engine/soil-test.ts:490` (`soilTestNitrateCredit`) |
| Freshness = `0.5 ** (ageDays / 30)` under active growth | source-verified | `src/farmbench/engine/soil-test.ts:29`, `:517-522` |
| Turnaround is seeded 1/2/3 business days and skips weekends | source-verified | `soil-test.ts:320` (`soilTestTurnaroundDays`), `:328` (`addSoilTestBusinessDays`) |
| `get_soil_report` publishes per-test `nitrateCredit` | source-verified | `src/farmbench/tools/registry/observe.ts:1023`, `:1112-1134` |
| `get_soil_report` read schema drops `fieldId`/`field_id` | source-verified | `observe.ts:976-982` description; `src/farmbench/tools/registry.ts:331-390` (`readToolArgKeys`) |
| Only writer of `field.soilTests` is the `soil_test` handler | source-verified | `src/farmbench/tools/registry/field-work.ts:1353` |
| Night settlement of the credit (next stage) | source-verified | `src/farmbench/engine/soil-test.ts:533`; `src/farmbench/engine/finance-system.ts:187` |

## End-to-end trace

| Leg | Detail |
|---|---|
| Public tool | `soil_test` (`src/farmbench/tools/registry/field-work.ts:1072`, order 18, domain `field_work`, phase `*`) |
| Handler | `fieldWorkToolEntries` → `soil_test` `invoke` (`field-work.ts:1106`) |
| Mutation | `createSoilTestRecord` (`soil-test.ts:355`) appends a `SoilTestRecord` to `field.soilTests`; `measureComposite` (`soil-test.ts:783`) reads `soil.{phosphorusKgHa,potassiumKgHa,nitrateNitrogenKgHa,ammoniumNitrogenKgHa,organicMatterPct,ph}` and applies seeded log-normal error |
| Night caller | `finance-system.ts:187` → `settleStripTrialsNight` (`strip-trials.ts:329`) → `settleSoilTestNitrateCredits` (`soil-test.ts:533`) |
| Observation | `get_soil_report` (`observe.ts:976`, order 20) per-test `nitrateCredit`; `get_corn_mrtn_n_rate_band` (`observe.ts:761`, order 18) `nitrateCredit`; `get_field_status` (indirect) |
| Ledger effect | `professional_fees` debit / `cash` credit for `compositeCount × 1500¢` (`field-work.ts:1283`); `finance.cashCents` is also decremented by hand (`field-work.ts:1325`) |
| Exact source symbols | `soilTestNitrateCredit` (`soil-test.ts:490`), `createSoilTestRecord` (`:355`), `soilTestCompositeCount` (`:229`), `soilTestTurnaroundDays` (`:320`), `addSoilTestBusinessDays` (`:328`), `assessSoilTestSamplingConditions` (`:260`), `soilTestSamplingConditions` (`field-work-advisory.ts:297`) |
| Evidence class | source-verified (all rows) |

## Gate notes

- A `zoneId`-scoped request still measures the whole-field soil pool,
  sizes composites from `field.acres` (`field-work.ts:1195`) and produces a
  field-wide credit; `zoneId` is persisted only for observability
  (`soil-test.ts:171` comment; no consumer in `soilTestNitrateCredit`).
  This is STN-05 below.
- Reading a single field's report is documented in the handler (it reads
  `fieldId`/`field_id`) but the generated schema removes the key because the
  description never mentions a field (STN-06).
- No runtime probe was performed; the readout is inferred from source and
  the committed `readToolArgKeys` filter.

## Findings surfaced in this stage

- STN-05 (Medium) — zone-scoped test measures and credits the whole field.
- STN-06 (Medium) — `get_soil_report` schema drops `fieldId`/`field_id`.
- STN-04 (Medium) — `soil_test` updates `finance.cashCents` directly.
