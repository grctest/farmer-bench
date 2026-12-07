# Stages 1–3: identity/catalog exclusion, establishment, training and crop load

Fixed setup: seed 42 · current ruleset · opening "standard diversified farm" · horizon 365 days.
Runtime: not re-probed. **source-verified** unless labelled.

## Stage 1 — Identity, catalog exclusion and discovery

| Item | Surface/schema | Handler/engine | Source (file:line) | Evidence |
|---|---|---|---|---|
| strawberry profile | `get_perennial_profiles` (`*`, read-only) | `PERENNIAL_PROFILES.strawberry` | `perennial-blocks.ts:155-170` | source-verified |
| admission | `establish_perennial_block` | `isPerennialCropId`/`isTrainingSystem` | `perennial-blocks.ts:236-243` | source-verified |
| annual exclusion | `plant_field` | `CROP_IDS` lacks strawberry | `catalog/schemas.ts:43-61`; `registry/field-work.ts:291-299` | source-verified |
| provisional disclosure | `provisional` object in profiles | `FAST_BEARING_PERENNIAL_PROVISIONAL` | `perennial-blocks.ts:178-185`; `registry/perennial-blocks.ts:499-501` | source-verified |
| frost exposure | hardiness −1 °C | `FROST_CROP_HARDINESS_C.strawberry` | `water-rights.ts:1181,1197-1198` | source-verified |
| registry | one entry per tool name | `perennialBlockToolEntries` | `registry/perennial-blocks.ts:137-590`; `registry.ts:155` | source-verified |

Trace: profile facts are catalog-derived, not caller-supplied; strawberry is absent from the annual
catalog, so no `plant_crop`/`plant_field` path accepts it. **Gap (ST-A):** `chillHours` (400,
`perennial-blocks.ts:157`) has no engine reader (only annual-stand chill paths exist,
`agronomy.ts:1096-1166`, `phenology.ts:134,595`).

## Stage 2 — Establishment

| Item | Detail | Source (file:line) |
|---|---|---|
| handler | `establishBlock` | `perennial-blocks.ts:328-428` |
| preconditions | field/product/occupied/cash | `:335-359` |
| block | `establishedYearIndex`, `establishedDay`, `cropLoadPct=target`, `yieldHistory:[]` | `:368-387` |
| structure | `PERENNIAL-<field>`, condition 100, resale = value | `:246-248,401-408` |
| ledger | `equipment` debit / `cash` credit, once | `:388-400` |
| rollback | pure; registry returns pre-call state on failure | `registry/perennial-blocks.ts:229-234` |
| owner hours | `establish = 4` | `registry/perennial-blocks.ts:31-33,42-87` |

**Verdict: fully functional.**

## Stage 3 — Training system and crop load

| Item | Detail | Source (file:line) |
|---|---|---|
| systems/factors | 4 systems, yield 1/1.08/1.15/0.96, cost 1/1.05/1.18/0.92 | `perennial-blocks.ts:206-224` |
| cost effect | `perennialBlockValueCents` × `costFactor` | `:251-264` |
| yield effect | harvest quantity × `yieldFactor` | `:888-899` |
| thin schema | `cropLoadPct`, `fieldId`/`field_id` | `registry/perennial-blocks.ts:281-308` |
| thin validation | finite 0–100, window 90–150, once/year | `perennial-blocks.ts:491-499`; profile `:160-161` |
| overload penalty | read from persisted load | `:1287-1290` |

**Verdict: fully functional.** The training factors are effective on both cost and yield; the load
is persisted and read back for the penalty, so it cannot be bypassed by a caller label.
