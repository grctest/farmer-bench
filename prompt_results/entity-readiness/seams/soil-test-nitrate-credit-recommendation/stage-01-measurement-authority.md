# Stage 1 - Measurement authority

The composite result comes from state, and `soilTestNitrateCredit` weights
freshness - there is no caller-declared nitrate value.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `soil_test` (field_work, phase `*`, order 18) | source-verified `src/farmbench/tools/registry/field-work.ts:1030-1080` |
| Schema | generated + `samplingConditions` object; `fieldId`/`field_id`, `samplingMode`, `workerId`, `zoneId` | source-verified `field-work.ts:1049-1074`, `input-schema-fallbacks.json` (`soil_test`) |
| Availability | no `available`/`prerequisite` predicate; phase `*` | source-verified `field-work.ts:1036-1038`, `registry.ts:955-978` |
| Handler | `fieldWorkToolEntries` `soil_test.invoke` | source-verified `field-work.ts:1075-1360` |
| Inputs | field resolved from state; `soil: field.soil`; seed from run context | source-verified `field-work.ts:1080-1092`, `:1154-1166` |
| Caller conditions | `samplingConditions` validated, then ignored and echoed | source-verified `field-work.ts:1123-1140`, `:1342-1345` |
| Engine | `createSoilTestRecord` | source-verified `src/farmbench/engine/soil-test.ts:353-455` |
| Composite source | `measureComposite({ soil: input.soil, seed, absoluteDay, phase, uncertaintyMultiplier })` | source-verified `soil-test.ts:405-418`, `:777-890` |
| Nitrate read | `poolKgHaToPpm(input.soil.nitrateNitrogenKgHa, bulkDensityKgM3)` plus seeded lab error | source-verified `soil-test.ts:790-793`, `:853-865` |
| Turnaround | seeded 1/2/3 business days | source-verified `soil-test.ts:318-323`, `:395-400` |
| Freshness | `0.5 ** (age / 30)` only under active growth, else 1 | source-verified `soil-test.ts:484-525` (`:514-517`) |
| Invalid analytes | `null` credit, never a fabricated value | source-verified `soil-test.ts:490-505` |

## Trace

`soil_test` -> `fieldWorkToolEntries` handler (`field-work.ts:1075`) ->
`createSoilTestRecord` (`soil-test.ts:353`) -> seeded composites
(`:405-418`) -> `measureComposite` (`:777`), which reads the field's own
`nitrateNitrogenKgHa` and adds a seeded sampling plus lab error. The record
persists `composites`, `availableAt`, `bulkDensityGcm3`,
`uncertaintyMultiplier`, `warnings` and `invalidatedAnalytes` on
`field.soilTests` (`field-work.ts:1312`). `soilTestNitrateCredit`
(`soil-test.ts:484`) converts the mean ppm to kg/ha via
`soilTestPpmToKgHa` (`soil.ts:811-827`) and applies the 30-day half-life.
No public tool accepts a nitrate value; `createSoilTestRecord` has no such
parameter.

## Gates

- Exposed: **pass** - one entry, no placeholder, complete schema.
- Reachable: **pass** - real field, cash for the fee, business-day turnaround.
- Executed: **pass** - one state-bound result appended to the field.
- Effective: **pass** - freshness and composite scope are applied from state;
  sampling conditions can only widen uncertainty, never narrow it
  (`soil-test.ts:383-393`).
- Observable: **pass** - `get_field_status` lists per-test nitrate credit
  (`observe.ts:943-975`) and the tool result echoes `appliedNitrateCreditKgHa`,
  `availableAt` and `warnings`.
- Durable: **pass** - the record is ordinary persisted state, validated by
  `assertSoilTestRecord` (`soil-test.ts:653-720`).
- Repeatable: **pass** - a second test is a new record with a new id
  (`field-work.ts:1153`).
