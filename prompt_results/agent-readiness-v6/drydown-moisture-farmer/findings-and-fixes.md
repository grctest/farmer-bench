# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## P31-01 (Low) — `resolveAerationHumidity` is a published helper with no production caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/harvest-moisture.ts:323` `resolveAerationHumidity`; only references are `tests/unit/engine/harvest-moisture.test.ts:195-220`. The live aeration path resolves air with `storageAirForDay(storageWeather(...))` (`src/farmbench/tools/registry/storage.ts:1232`) and passes `relativeHumidityPct` straight into `aerateGrainLot` (`drying.ts:1751`).
- Why: two humidity-resolution authorities now exist; the helper's precedence rule (caller > weather > neutral) is not the rule the live path uses, so a future caller could pick the wrong one. (V31-01 reproduced.)
- Exact fix: either call `resolveAerationHumidity` from `aerateStorage` (feeding caller/weather RH) or delete the helper and move its precedence test onto `storageAirForDay`.
- Regression scenario (positive): aeration with a caller RH and a conflicting weather RH uses the documented precedence and reports the source.
- Regression scenario (negative): with no caller RH, aeration uses the weather RH rather than a neutral 50%.
- Re-verified: `resolveAerationHumidity` still has no production caller - `grep` over `src` returns only the definition (`harvest-moisture.ts:323`), and tests use it at `tests/unit/engine/harvest-moisture.test.ts:7,195-220`. The live aeration path still calls `storageAirForDay(input, storageWeather(state, seed))` (`storage.ts:1232`) and passes its RH into `aerateGrainLot` (`drying.ts:1751`). (source-verified)
- Fix assessment: **Needs improvement.** The first option ("call `resolveAerationHumidity` from `aerateStorage`") would regress a deliberate design: `storageAirForDay` documents that caller temperature/humidity overrides are *ignored* so a what-if argument cannot mask heating or wet-storage risk (`storage-logistics.ts:271-310`), and it echoes them as `ignoredArgs` (`storage.ts:1258-1270`). Prefer deleting the helper (or narrowing it to weather+neutral) and moving its precedence test onto `storageAirForDay`; if caller RH must ever be honoured, that is a product decision that needs the anti-masking rationale revisited, not a silent helper swap.

## P31-02 (Low) — Design-doc references point at missing files

- Evidence class: source-verified.
- File/symbol: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` named by the brief but absent from `lat.md/`.
- Why: the implementation map cannot be consulted.
- Exact fix: regenerate those docs or repoint the brief at surviving docs.
- Regression scenario (positive): every referenced doc resolves.
- Regression scenario (negative): a missing doc is surfaced by the doc-link check.
- Re-verified: globbing `lat.md/` for `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` still returns no files. (source-verified)
- Fix assessment: **Valid as written** (regenerate or repoint); it is a docs-only fix and cannot regress code.

## Prior leads not re-derived

- **V31-04 (Low), "dryer target/hours rejected by the schema": not re-derived.** The handler reads `targetMoisturePct` and `availableHours` (`storage.ts:862`, `:876`), but the provider schema for `manage_storage` is generated from the minified `input-schema-fallbacks.json` row, which cannot be inspected under this audit's no-shell constraint. `availableHours` appears in the global `all` key set but not in `COMMON_TOOL_ARG_KEYS`, so admission depends on the per-tool row. This is a historical lead, not a confirmed current finding. Enhancement pass: still not re-derived - `fallbackArgKeysFor` unions the per-tool JSON row with shared keys (`input-schema-fallbacks.ts:973-992`), and the minified JSON line exceeds the read tool's line limit, so only a runtime/schema dump can settle it. Evidence class stays **historical**.

No Critical/High/Medium defect was substantiated in the traced moisture paths beyond the duplicated humidity authority above.

## Enhancement pass summary

- P31-01: Confirmed at `harvest-moisture.ts:323` (no production caller; tests only). Fix: needs improvement - the proposed "call it from aerateStorage" option would regress the deliberate caller-override-ignoring design of `storageAirForDay`.
- P31-02: Confirmed - the four brief-named docs are still absent from `lat.md/`.
- V31-04: Still not re-derived (needs a schema dump or runtime); kept historical.
- Counts: confirmed 2, corrected 0, invalidated 0, superseded 0, needs-runtime 1 (V31-04), new 0.
