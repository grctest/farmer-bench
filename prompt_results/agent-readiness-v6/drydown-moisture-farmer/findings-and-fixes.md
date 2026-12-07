# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## P31-01 (Low) — `resolveAerationHumidity` is a published helper with no production caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/harvest-moisture.ts:323` `resolveAerationHumidity`; only references are `tests/unit/engine/harvest-moisture.test.ts:195-220`. The live aeration path resolves air with `storageAirForDay(storageWeather(...))` (`src/farmbench/tools/registry/storage.ts:1232`) and passes `relativeHumidityPct` straight into `aerateGrainLot` (`drying.ts:1751`).
- Why: two humidity-resolution authorities now exist; the helper's precedence rule (caller > weather > neutral) is not the rule the live path uses, so a future caller could pick the wrong one. (V31-01 reproduced.)
- Exact fix: either call `resolveAerationHumidity` from `aerateStorage` (feeding caller/weather RH) or delete the helper and move its precedence test onto `storageAirForDay`.
- Regression scenario (positive): aeration with a caller RH and a conflicting weather RH uses the documented precedence and reports the source.
- Regression scenario (negative): with no caller RH, aeration uses the weather RH rather than a neutral 50%.

## P31-02 (Low) — Design-doc references point at missing files

- Evidence class: source-verified.
- File/symbol: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` named by the brief but absent from `lat.md/`.
- Why: the implementation map cannot be consulted.
- Exact fix: regenerate those docs or repoint the brief at surviving docs.
- Regression scenario (positive): every referenced doc resolves.
- Regression scenario (negative): a missing doc is surfaced by the doc-link check.

## Prior leads not re-derived

- **V31-04 (Low), "dryer target/hours rejected by the schema": not re-derived.** The handler reads `targetMoisturePct` and `availableHours` (`storage.ts:862`, `:876`), but the provider schema for `manage_storage` is generated from the minified `input-schema-fallbacks.json` row, which cannot be inspected under this audit's no-shell constraint. `availableHours` appears in the global `all` key set but not in `COMMON_TOOL_ARG_KEYS`, so admission depends on the per-tool row. This is a historical lead, not a confirmed current finding.

No Critical/High/Medium defect was substantiated in the traced moisture paths beyond the duplicated humidity authority above.
