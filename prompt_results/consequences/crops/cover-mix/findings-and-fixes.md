# Findings and fixes — cover mix

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (Medium) — No seed-set/volunteer clock for an unterminated cover

- Where: `src/farmbench/engine/intercropping.ts#terminateIntercrop:427`, `#intercropAlerts:510`, `#intercropFactor:494`; residue weed factor `src/farmbench/engine/soil.ts#residueFateWeedSeedbankFactor:986`.
- Consequence: leaving the mix standing across spring persists the stand and blocks planting (`src/farmbench/tools/registry-work-order-planting.ts:793`), but no code found raises `weedSeedbank` from seed set while standing; the weed factor applies only when residue fate is chosen at termination. The prompt's "late termination sets rye seed, raises weedSeedbank" is therefore only partially implemented.
- Exact fix: add a seed-set clock to standing cover (progress by GDD past flowering), increment `weedSeedbank` on termination with the cover's seed-set state, and surface an alert with `terminate_intercrop` as `enablingTool`.
- Negative regression: leave rye standing past seed set, terminate, plant follower → `weedSeedbank` higher than terminating before seed set.
- Positive regression: terminate before seed set → no seedbank increase and full service credit.

## F2 (Low) — Unterminated cover has no named history marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS:689`.
- Consequence: the stand persists but no named marker appears in history/carry-over.
- Exact fix: add a cover-specific unterminated marker or document that cover carry is represented by the stand itself.
- Negative regression: never terminate, roll over → marker or explicit stand-based notice present.
- Positive regression: terminate, roll over → no marker.

## F3 (Low) — Grazing domain gate needs a runtime negative test

- Where: `src/farmbench/engine/intercropping.ts#grazeCoverCrop:250`; `MIN_COVER_FORAGE_KG_HA = 800` (97); `FORAGE_KG_PER_HEAD_DAY = 25` (91).
- Consequence: the preconditions exist in source; no probe confirmed a graze before biomass is denied without minting N.
- Exact fix: none if the gate denies; otherwise enforce it before credit.
- Negative regression: graze at zero biomass → rejection, no N credit.
- Positive regression: graze mature forage → feed/manure returned, residual ≥800 kg/ha.
