# Verification - beneficial-insects farmer

## Fixed setup

No runtime. Every claim is **source-verified** in current `src/farmbench`; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm") and horizon (365 days); no run was executed here, so no profitability claim is made.

## What was verified (source-verified)

- Single registration of `release_beneficials` (`src/farmbench/tools/registry/field-work.ts:1720-1798`) and `manage_greenhouse` (`src/farmbench/tools/registry/greenhouse.ts:40-285`), with M/A/E phases.
- Schema parity for field/release aliases: `field_id`, `beneficial_id`, `lot_id` (`src/farmbench/tools/registry-types.ts:274-351`; `src/farmbench/tools/input-schema-fallbacks.ts:1009-1011`).
- `BENEFICIAL_PROFILES` bands and active-only cap (`src/farmbench/engine/beneficials.ts:24-66`, `:152-158`).
- Release cash posting, lot consumption (quantity only), unique dated ids (`beneficials.ts:133-233`; `src/farmbench/core/ids.ts:259-263`).
- Settlement path: `fieldPestSuppression` -> `cropRelevantBeneficialSuppression` with the settled guild (`src/farmbench/engine/agronomy.ts:817-835`, `:1663-1706`); pest-specific, strongest-efficacy, non-target neutrality (`beneficials.ts:335-383`).
- Greenhouse records decay nightly and feed `greenhouseDiseaseFactor` (`src/farmbench/engine/greenhouse-climate.ts:214-227`, `:390-495`, `:497-524`, `:570-601`); Night caller `src/farmbench/engine/labor-system.ts:557`.
- Spray expiry of broad-spectrum insecticide releases, REI stamping and greenhouse counter reset (`src/farmbench/engine/crop-operations.ts:1096-1128`).
- Invariants: active cap, global unique ids, valid organism, dated window (`src/farmbench/engine/state/invariants-extra.ts:448-496`, `:1139-1147`).

## What was not verified

- Runtime behaviour of any release or spray tool (no probe authorized).
- Realized profitability of the persona on any seed (no run).
- Whether any 365-day run reaches terminal state without harness faults.

## Queries used

- grep `cropRelevantBeneficialSuppression|beneficialFieldFactor|beneficialSuppression|activePestIds` in `src/`.
- grep `fieldPestSuppression|fieldPestQuality|pestPressureComponents` in `src/farmbench/engine/agronomy.ts`.
- grep `beneficial` in `src/farmbench/engine/crop-operations.ts`, `observe.ts`, `observe-alerts.ts`, `state/invariants-extra.ts`, `scoring.ts`, `profit-opportunities.ts`.
- grep `release_beneficials|manage_greenhouse` in `src/`.
- Reads of `engine/beneficials.ts`, `engine/greenhouse-climate.ts`, `engine/pests.ts` (profile authority), `engine/agronomy.ts` (settlement call), `tools/registry/field-work.ts`, `tools/registry/greenhouse.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts`, `catalog/data/products/bee_supply.json`.

## Evidence summary

- Source-verified: all stage mechanics and all eight findings.
- Committed-artifact: `lat.md/precision-agronomy.md` beneficial section; provisional bands in `src/farmbench/catalog/provisional.ts:838-870`.
- Runtime-probed: none.
- Historical: prior M-61-1 / L-61-2 status - checked at current source; both appear addressed (see findings doc header).
