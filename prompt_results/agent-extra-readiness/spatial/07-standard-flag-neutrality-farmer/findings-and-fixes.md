# Findings and fixes

Ranked. The lens is inapplicable to the current single-mode architecture, so the findings are
about stale references, not broken physics.

## SN-01 (Medium) — Cited standard/realism symbols no longer exist

- Evidence class: source-verified.
- File/symbol: `STANDARD_SPATIAL`, `REALISM_SPATIAL`, `parseRulesetId` (cited by the audit
  prompt and by authority docs) are absent from
  `src/farmbench/engine/run-config.ts`. Current owners are
  `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (`:89`) and
  `#resolveSpatialConfig` (`:119`); the sole ruleset is `realism_v1`
  (`run-config.ts:241`). `lat.md/architecture.md:29` already states the single-mode design.
- Why: an agent or auditor following the old symbols reaches dead references and may believe a
  standard/realism toggle exists. `authority-map.ts`/capability evidence can also report the
  old symbol as unwired.
- Fix: update the prompt/authority references to `SPATIAL_DEFAULTS` and
  `resolveSpatialConfig`, and document that ruleset selection was removed. If a compatibility
  alias is desired, add a deprecated re-export rather than a second constant.
- Regression scenario:
  - Positive: `resolveSpatialConfig({})` deep-equals `SPATIAL_DEFAULTS` and
    `resolveRunConfig(cat).rulesetId === 'realism_v1'`.
  - Negative: searching for `STANDARD_SPATIAL` finds no production symbol, so a test asserting
    its neutrality cannot compile.

## SN-02 (Low) — No explicit standard flag exists to exercise hash neutrality

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/run-config.ts#RunConfigSelection`,
  `#resolveRunConfig` (`:210`).
- Why: the prompt asks whether a flag alone changes the hash. With no flag, the question is
  vacuous; the invariant is instead carried by the fixed system set and the exact-set check
  (`engine/tick.ts:127`).
- Fix: none required if single-mode is intended. If a flag is reintroduced, add a test that
  resolves implicit vs explicit and asserts identical state hash.
- Regression scenario:
  - Positive: implicit and explicit-standard runs of the same seed produce the same hash.
  - Negative: a flag that toggles `cellM` changes the hash, proving the test is sensitive.
