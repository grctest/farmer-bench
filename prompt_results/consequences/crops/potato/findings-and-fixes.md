# Findings and fixes — potato

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — Unharvested potato writes no unharvested carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689` (pumpkin/dry bean only); the separate plow table is `PLOW_OBLIGATION_HISTORY_MARKERS:785` (potato/sugar beet).
- Consequence: a never-harvested potato year leaves a persisting stand but no unharvested marker and no successor fitness haircut; only a harvested season records the plow duty.
- Exact fix: add `potato` to the unharvested marker table (distinct from the plow marker) or document the narrower intent.
- Negative regression: plant potato, never harvest, roll over, plant a solanaceous successor → fitness `<1`.
- Positive regression: harvest, roll over → unharvested fitness `1` and plow marker present.

## F2 (Medium) — Machine-scope enforcement not runtime-verified

- Where: `src/farmbench/engine/machinery.ts#headerCoversCrop`, `#checkMachineConfigure`; crop-scoped machines in `src/farmbench/catalog/data/equipment.json`.
- Consequence: the source path exists and is bound by `plant_field`/`harvest_field`, but this audit did not probe a generic planter/digger against the potato scope.
- Exact fix: none if the scope check rejects; add a regression if it does not.
- Negative regression: bind a generic digger → rejection or priced bruise, never silent acceptance.
- Positive regression: bind `potato_harvester_2row` → accepted.

## F3 (Low) — Clamp protection cost is a flat constant

- Where: `protectClampLot` (`src/farmbench/engine/crop-quality.ts:2557`), `PROTECT_CLAMP_COST_CENTS` (`src/farmbench/tools/registry/storage.ts`).
- Status: paid-once bounded recovery; no defect found. No fix.
